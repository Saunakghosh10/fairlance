# Change needed in Sayan's FastAPI PDF service (`fairlance_invoice_api.py`)

The web app builds PDFs itself for now (`src/lib/pdf/build.ts`). To switch to the FastAPI service, set
`PDF_SERVICE_URL` (no code change). For that to work, the service needs two changes.

## 1. Accept `doc_type`

```
POST {PDF_SERVICE_URL}/generate
Authorization: Bearer <Supabase access token of the signed-in user>
Content-Type: application/json

{ "project_id": "<uuid>", "doc_type": "invoice" | "quotation" }

200 -> { "url": "https://<project>.supabase.co/storage/v1/object/public/invoices/<user_id>/<project_id>/<doc_type>-<ts>.pdf" }
```

- `invoice`: Total, Received, Balance due, UPI ID. Write the URL to `projects.invoice_url`.
- `quotation`: Total quoted, "valid for 15 days", advance terms. Write the URL to `projects.quotation_url`.
- Keep the `fairlance.in/{slug}` stamp on both.

## 2. Check the JWT; never trust a user_id from the body

```python
import jwt  # PyJWT
from fastapi import Header, HTTPException

def current_user_id(authorization: str = Header(...)) -> str:
    token = authorization.removeprefix("Bearer ").strip()
    try:
        claims = jwt.decode(token, SUPABASE_JWT_SECRET, algorithms=["HS256"], audience="authenticated")
    except jwt.PyJWTError:
        raise HTTPException(401, "invalid token")
    return claims["sub"]
```

(If the project uses the new asymmetric JWT signing keys, verify against the JWKS at
`https://<project>.supabase.co/auth/v1/.well-known/jwks.json` instead of the shared secret.)

Then load the project **with that user's id** (`where id = :project_id and user_id = :sub`) and return 404 if
nothing comes back, so a user can't bill someone else's project. Use the service_role key only inside the service.

## Before deploying it

**Rotate the Supabase service_role key** (Sayan's plan says so). Put the new key only in the FastAPI host's
secrets, never in this app, never in a `NEXT_PUBLIC_` variable, never in git.
