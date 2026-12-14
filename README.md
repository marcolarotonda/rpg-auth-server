# rpg-auth-server

[![CI](https://github.com/marcolarotonda/rpg-auth-server/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/marcolarotonda/rpg-auth-server/actions/workflows/ci.yml)

Authentication and accounts of the [RPG Platform](https://github.com/marcolarotonda/rpg-platform): sign-up with email verification,
login, password reset, JWT access tokens (RS256) and refresh tokens in an HTTP-only cookie.
It is the only service that issues tokens: the other services download its public key at
startup and verify the tokens on their own.

Fastify, Drizzle ORM, PostgreSQL (database `authentication`), Resend for the emails.
Port `3000`, routes under `/auth/v1` (`login`, `refresh`, `signup`, `verify-email`,
`resend-verification`, `forgot-password`, `reset-password`, `logout`, `me`, `public-key`).
API documentation (Swagger UI) at `/docs`.

Account roles (`user`, `admin`, `youtube-stream-control`) are created by the migrations and
travel inside the token.

## Running it

The whole platform runs from [rpg-platform](https://github.com/marcolarotonda/rpg-platform): `dev/start.sh` clones this project, starts
it in Docker with the others and creates the JWT keys, the database and the demo users. See
[dev/README.md](https://github.com/marcolarotonda/rpg-platform/blob/main/dev/README.md).

## Commands

| Command                                               |                                                                                         |
| ----------------------------------------------------- | --------------------------------------------------------------------------------------- |
| `npm run dev`                                         | server in watch mode (needs the variables of [`.env.example`](.env.example))            |
| `npm run db:init`                                     | development and demo: JWT keys if missing, migrations, demo users with `SEED_DEMO=true` |
| `npm run db:generate`                                 | new migration in `drizzle/` from the models in `src/db/schema.ts`                       |
| `npm run test:run`                                    | unit and integration tests (integration: PostgreSQL in a container, needs Docker)       |
| `npm run lint`, `npm run format`, `npm run typecheck` |                                                                                         |
| `npm run build`                                       | compiles to `dist/`                                                                     |

The server applies the pending migrations at startup. Rules for changing the schema:
[Changing the database schema](https://github.com/marcolarotonda/rpg-platform/blob/main/dev/README.md#changing-the-database-schema).

## Image

The CI publishes `ghcr.io/marcolarotonda/rpg-auth-server` on every push to `main` (tags
`latest` and `sha-<commit>`). Deploy: [prod/README.md](https://github.com/marcolarotonda/rpg-platform/blob/main/prod/README.md).
