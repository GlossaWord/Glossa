# @glossa/backend

NestJS + TypeScript + Prisma + PostgreSQL API for Glossa (MVP scope).

## Run locally

From the monorepo root:

```
pnpm install
cd packages/backend
cp .env.example .env        # fill in secrets (including POSTGRES_PASSWORD); never commit .env
docker compose up -d        # PostgreSQL 16 on :5432
pnpm prisma:generate
pnpm prisma:migrate         # first run creates the schema
pnpm start:dev              # http://localhost:3001
```

- Swagger UI: http://localhost:3001/api/docs
- Health check: GET http://localhost:3001/api/health

## Status

Scaffold only: app bootstrap, Swagger, Prisma schema (9 tables), Docker Postgres.
Not yet: seed (Day 2), Auth, Lessons, Quiz, Vocabulary, Practice, Settings, Support, unit tests.
