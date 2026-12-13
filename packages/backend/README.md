# @glossa/backend

NestJS + TypeScript + Prisma + PostgreSQL API for Glossa (MVP scope).

## Run locally

From the monorepo root:

```
pnpm install
cd packages/backend
cp .env.example .env        # set POSTGRES_PASSWORD and the matching (URL-encoded) password in DATABASE_URL; never commit .env
docker compose up -d        # PostgreSQL 16 on :5432
pnpm prisma:generate
pnpm prisma:migrate         # first run creates the schema
pnpm start:dev              # http://localhost:3001
```

> Note: PostgreSQL applies `POSTGRES_PASSWORD` only when initializing an empty `pgdata` volume. If rotating the password on an existing volume, first ensure `POSTGRES_PASSWORD` is nonempty in `.env` (this only satisfies `docker compose` interpolation and does not change the existing database role), then open `psql` (`docker compose exec postgres psql -U glossa -d glossa`) and run `\password glossa` at the prompt (which handles shell and SQL special characters safely), update `DATABASE_URL` and `POSTGRES_PASSWORD` in `.env`, restart the backend (`pnpm start:dev`) so it reloads `.env`, and verify login over the backend's password-authenticated connection path works with the new password while the old one is rejected.

### Production configuration

- `JWT_SECRET` is required when `NODE_ENV=production`; the API does not start without it. Use a long random secret generated for that environment.
- `CORS_ORIGIN` is blank by default, which allows only same-origin browser requests. If the web build uses a `VITE_API_URL` on another origin, set `CORS_ORIGIN` to that web origin.
- `TRUST_PROXY_HOPS` must equal the number of trusted reverse proxies in front of the API. With the default 0 behind a proxy, all users share one rate-limit bucket. With a single proxy (`TRUST_PROXY_HOPS=1`), the proxy must overwrite `X-Forwarded-For` with the address it received the connection from (nginx: `proxy_set_header X-Forwarded-For $remote_addr;`). With multiple trusted proxies (`TRUST_PROXY_HOPS>1`), the outermost trusted proxy must sanitize/overwrite `X-Forwarded-For`, and inner proxies must preserve that sanitized chain and append their peer address (nginx: `proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;`). In all cases, the API port must be reachable only through the trusted proxy chain, or clients can spoof the header and bypass the rate limits.
- Swagger is served only outside production.

- Swagger UI: http://localhost:3001/api/docs
- Health check: GET http://localhost:3001/api/health

## Status

Scaffold only: app bootstrap, Swagger, Prisma schema (9 tables), Docker Postgres.
Not yet: seed (Day 2), Auth, Lessons, Quiz, Vocabulary, Practice, Settings, Support, unit tests.
