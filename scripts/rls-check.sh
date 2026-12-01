#!/usr/bin/env bash
# Repeatable RLS check, no Docker needed.
# Starts a throwaway local Postgres, adds Supabase stand-ins (auth.uid() from
# request.jwt.claims, anon/authenticated roles, storage), applies every file in
# supabase/migrations (schema + gear_catalog seed), then runs scripts/rls-check.sql
# as user A, user B and anon. Prints PASS/FAIL per line; exits 1 on any FAIL.
# Never touches a real database. Needs initdb/pg_ctl/psql (brew install postgresql).
set -euo pipefail
cd "$(dirname "$0")/.."
DIR=$(mktemp -d); PORT=${RLS_PORT:-54399}
initdb -D "$DIR" -U postgres --auth=trust >/dev/null
pg_ctl -D "$DIR" -o "-p $PORT -k $DIR -c listen_addresses=''" -l "$DIR/log" start -w >/dev/null
trap 'pg_ctl -D "$DIR" stop -m fast >/dev/null; rm -rf "$DIR"' EXIT
export PGOPTIONS="-c client_min_messages=warning"
PSQL="psql -h $DIR -p $PORT -U postgres -d postgres -q -X -v ON_ERROR_STOP=1"
$PSQL -f scripts/supabase-stubs.sql
for f in supabase/migrations/*.sql; do $PSQL -f "$f"; done
OUT=$($PSQL -At -f scripts/rls-check.sql)
echo "$OUT"
PASS=$(grep -c '^PASS' <<<"$OUT" || true); FAIL=$(grep -c '^FAIL' <<<"$OUT" || true)
echo "---"; echo "$PASS passed, $FAIL failed"
[ "$FAIL" -eq 0 ] && [ "$PASS" -gt 0 ]
