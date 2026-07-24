# Backend — AI Analytics Dashboard Builder Pro (Track B)

Express + JWT + SQLite (better-sqlite3). This is a real, runnable local API —
not deployed anywhere by default. See `../docs/DEPLOYMENT_GUIDE.md` to put it
online behind your domain.

## Local setup

```bash
cd backend
npm install
cp .env.example .env
# edit .env — at minimum set JWT_SECRET to a real random value:
#   openssl rand -base64 48
npm run dev
```

Server starts on `http://localhost:4000` (or your `PORT`). SQLite file is
created automatically at `./data/app.db` on first run.

## Quick manual test (once running)

```bash
# Register the first user — becomes 'creator' automatically
curl -X POST http://localhost:4000/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{"email":"you@example.com","password":"a-strong-password"}'
# -> { "token": "...", "user": { "id": "...", "role": "creator" } }

# Use the returned token for authenticated calls
curl http://localhost:4000/api/datasets \
  -H "Authorization: Bearer <token>"
```

## API reference

| Method | Path                  | Auth          | Purpose                              |
|--------|-----------------------|---------------|---------------------------------------|
| POST   | `/api/auth/register`  | none          | Create account (first user = creator) |
| POST   | `/api/auth/login`     | none          | Get a JWT                             |
| GET    | `/api/auth/me`        | Bearer token  | Verify token / fetch current user     |
| GET    | `/api/datasets`       | Bearer token  | List your datasets                    |
| POST   | `/api/datasets`       | creator only  | Save a processed dataset              |
| GET    | `/api/datasets/:id`   | owner only    | Fetch a full dataset                  |
| DELETE | `/api/datasets/:id`   | creator only  | Delete a dataset                      |
| POST   | `/api/share`          | creator only  | Create a share link (password/expiry) |
| GET    | `/api/share/:id`      | none/password | Consume a share link (view-only)      |
| DELETE | `/api/share/:id`      | creator only  | Revoke a share link                   |

## What's real vs. what's a documented next step

- **Real and working** (by code review; see project memory for why this
  couldn't be executed in the build sandbox): registration/login/JWT issuance,
  role-based middleware, SQLite persistence with foreign keys + cascade
  deletes, share-link creation with optional password + expiry.
- **Documented but not implemented — needs your credentials to wire up**:
  Google OAuth login and OTP/SMS login (see the comment block at the bottom
  of `routes/auth.js` for exactly what's needed and where it plugs in).
- **Not built**: rate limiting, email verification, refresh-token rotation,
  audit logging. Fine for a personal/small-team deployment; add before this
  handles sensitive data at scale.

## IMPORTANT — before this touches real user data

1. Set a strong, unique `JWT_SECRET` (never the placeholder in `.env.example`).
2. Put this behind HTTPS (any of the deploy targets in the deployment guide
   give you this for free).
3. `rows_json` currently stores raw dataset rows directly in SQLite for
   simplicity — fine for demos/small teams. At real scale, move row storage
   to object storage (S3-compatible) and keep only metadata + a pointer here.
