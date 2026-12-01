#!/usr/bin/env bash
# Applies supabase/migrations to a throwaway local Postgres (no Docker needed)
# and runs the RLS checks in scripts/test-rls.sql.
set -euo pipefail
cd "$(dirname "$0")/.."
DIR=$(mktemp -d); PORT=54399
initdb -D "$DIR" -U postgres >/dev/null
pg_ctl -D "$DIR" -o "-p $PORT -k $DIR" -l "$DIR/log" start >/dev/null
trap 'pg_ctl -D "$DIR" stop >/dev/null; rm -rf "$DIR"' EXIT
PSQL="psql -h $DIR -p $PORT -U postgres -d postgres -q -X"
$PSQL -v ON_ERROR_STOP=1 -f scripts/supabase-stubs.sql
for f in supabase/migrations/*.sql; do echo "apply $f"; $PSQL -v ON_ERROR_STOP=1 -f "$f"; done
$PSQL -f scripts/test-rls.sql
