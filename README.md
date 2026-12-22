# Interview Questions Catalog: Backend

Express + TypeScript API for the interview questions catalog.

**Live site:** [questions-i-got-asked.dev](https://questions-i-got-asked.dev/?utm_source=github&utm_medium=referral&utm_campaign=job-search-2026&utm_content=readme-be)
**API documentation:** [api.questions-i-got-asked.dev/api/docs](https://api.questions-i-got-asked.dev/api/docs/)

## Prerequisites

- Node.js 22 (`engines` in `package.json`; CI and the host use the same major version, so production runs what the tests run)
- npm
- Docker with the Compose plugin (for the local database)

## Setup

Create your `.env` **before** installing: `npm install` generates the Prisma
client, which needs `DATABASE_URL`.

```bash
cp .env.example .env
npm install
```

Edit `.env` if you need different ports or credentials.

## Environment variables

| Variable            | Default                 | Description                                                    |
| ------------------- | ----------------------- | -------------------------------------------------------------- |
| `PORT`              | `3000`                  | Port the server uses                                           |
| `NODE_ENV`          | `development`           | Runtime environment                                            |
| `POSTGRES_USER`     | none                    | Database user created by Docker                                |
| `POSTGRES_PASSWORD` | none                    | Database password created by Docker                            |
| `POSTGRES_DB`       | none                    | Database name created by Docker                                |
| `DATABASE_URL`      | none                    | Connection string used by Prisma (required)                    |
| `API_KEY`           | none                    | Secret for write requests (required)                           |
| `CORS_ORIGINS`      | `http://localhost:5173` | Comma-separated origins allowed to call the API from a browser |

`.env.example` has working local values for all of them. Keep `DATABASE_URL`
consistent with the `POSTGRES_*` values and port 5432.

## Database

PostgreSQL runs locally in Docker (Compose).

> Port 5432 must be free. Stop any other local Postgres first.

```bash
npm run db:up      # start Postgres and wait until it is healthy
npm run db:down    # stop and remove the container (data is kept)
```

Data is stored in the `pgdata` Docker volume and survives `db:down`. To delete
it as well: `docker compose down -v`. Changed the `POSTGRES_*` values? Delete
the volume the same way so Postgres re-initialises.

Prisma generates its client into `src/generated/prisma` on `npm install`
(`postinstall`). Regenerate it manually with `npm run db:generate`.

### Data model and migrations

The schema lives in `prisma/schema.prisma`:

- `Question`: title, Markdown answer, `Difficulty` (`EASY` | `MEDIUM` | `HARD`)
  and timestamps. The API speaks lowercase (`easy` | `medium` | `hard`) in
  requests and responses; the conversion happens at the API boundary, so the
  database enum never changes. Responses also carry `lead` (the first
  paragraph of the answer) and `body` (the rest) next to the full `answer`, plus
  `preview`: the plain text of the lead for list cards (no Markdown, fenced
  code blocks dropped, whitespace collapsed, about 200 characters at most)
- `Tag`: unique `name` and unique `slug`
- `QuestionTag`: explicit join table between questions and tags. Its primary
  key is `(questionId, tagId)`, it has an index on `tagId` for tag filtering,
  and both foreign keys use `ON DELETE CASCADE`, so deleting a question or a
  tag never leaves orphan rows.

Migrations are SQL files in `prisma/migrations/` and are committed to git.

```bash
npm run db:migrate   # create and apply a migration after editing the schema
npm run db:studio    # browse the data in Prisma Studio
```

`db:migrate` is for development. Production uses `prisma migrate deploy`, which
only applies existing migrations.

### Dummy data for development

`npm run db:seed` loads 8 placeholder questions (titles start with `[DUMMY]`,
tags follow the lowercase, hyphenated convention) so the frontend has something
to show. It goes through the real API, so the dev server must be running:

```bash
npm run db:up
npm run dev          # in one terminal
npm run db:seed      # in another
```

It is safe to run twice: questions whose title already exists are skipped. It
only talks to `http://localhost:$PORT` and refuses to run with
`NODE_ENV=production`. To remove the dummy data, delete the questions whose
title starts with `[DUMMY]` (Prisma Studio: `npm run db:studio`).

### The real questions

The real questions live in `content/questions/`, one Markdown file per question
and language (`<slug>.en.md`). A file starts with a header, then the answer
(the first paragraph is the lead, shown on the card; references go in a
`## References` list at the end):

```markdown
---
slug: what-is-a-closure
language: en
title: What is a closure?
difficulty: medium
tags: [javascript, closure, scope]
verified: 2026-12-02
---

A closure is a function bundled with the variables of the scope where it was
created. ...
```

`npm run content:load` reads those files, checks them with the same schema the
API uses, compares them with the questions the API already has (the title
identifies a question) and shows a plan: what it would create, update or leave.
It writes nothing until you add `--apply`:

```bash
npm run content:load                      # plan for the local API
npm run content:load -- --apply           # create and update the questions
npm run content:load -- --url https://<api-host> --apply
```

In production `<api-host>` is `api.questions-i-got-asked.dev`: the `*.onrender.com`
address answers 403 once the origin lock is on (see "Origin lock").

For a remote API the key comes from `LOAD_API_KEY`, typed so that it stays out
of files and shell history, and the address must use `https`:

```bash
read -s LOAD_API_KEY; export LOAD_API_KEY   # paste the key, press Enter
npm run content:load -- --url https://<api-host>          # plan
npm run content:load -- --url https://<api-host> --apply  # write
unset LOAD_API_KEY
```

Editing a file and running it again updates that question. The API limits
writes per minute, so a long load waits for the time the API asks for and then
continues. The files are also checked by the test suite (`npm test`), so a
broken file fails the pull request that adds it. Spanish and Portuguese files
(`<slug>.es.md`, `<slug>.pt.md`) are planned in INT-58; `--lang` chooses which
language to load.

## Tests

`npm test` runs the whole suite (unit tests with mocks and integration tests
with Supertest). The integration tests need Postgres, so run `npm run db:up`
first. They use their own database, `interview_catalog_test`, on the same
container: it is created and migrated automatically, emptied before every
test, and never touches your development data. Set `TEST_DATABASE_URL` in your
shell to use a different server; its database name must end in `_test`.

## CI

GitHub Actions (`.github/workflows/ci.yml`) runs on every push to `main` and on
every pull request: lint, typecheck, build and `npm test`. The tests run against
a throwaway Postgres 16 service container (with a healthcheck) that exists only
for that run, so no real data is ever touched. The test setup creates and
migrates the `interview_catalog_test` database itself, so the workflow has no
separate migration step. A failing test fails the workflow.

## Scripts

| Command               | What it does                               |
| --------------------- | ------------------------------------------ |
| `npm run dev`         | Start with auto-reload                     |
| `npm run build`       | Compile TypeScript to `dist/`              |
| `npm start`           | Run the compiled build (run `build` first) |
| `npm run typecheck`   | Type-check without emitting files          |
| `npm test`            | Run unit and integration tests             |
| `npm run lint`        | Lint with ESLint                           |
| `npm run format`      | Format with Prettier                       |
| `npm run db:up`       | Start local Postgres (Docker)              |
| `npm run db:down`     | Stop local Postgres                        |
| `npm run db:generate` | Regenerate the Prisma client               |
| `npm run db:migrate`  | Create and apply a Prisma migration        |
| `npm run db:studio`   | Open Prisma Studio                         |
| `npm run db:seed`     | Load dummy questions (dev server running)  |
| `npm run db:check`    | Check the database user and TLS (INT-52)   |

## Verify it works

```bash
npm run db:up
npm run dev
curl -i localhost:3000/api/health
```

`GET /api/health` returns `200` when the API and the database are reachable and
`503` when the database is down. `GET /api/health/live` returns `200` whenever the
process is running and **never touches the database**: use it for any check that
runs often (the host's health check, an uptime monitor). A database that is queried
every few minutes never goes to sleep, and the free Neon plan ran out of compute
hours that way (INT-80, see `docs/production-security.md`).

### Response format

Every response uses one envelope. See `docs/CONVENTIONS.md` for details.

```json
{ "success": true, "message": "Service is healthy", "data": {} }
```

```json
{
  "success": false,
  "message": "Route GET /api/nope not found",
  "error": { "code": "NOT_FOUND" }
}
```

Unknown routes return `404`, malformed JSON returns `400` and unexpected errors
return `500`. In `NODE_ENV=production` a `500` never includes a stack trace;
in development the stack is in `error.details`. Each request is logged as
`METHOD /path status duration`.

### Write requests need the API key

POST / PATCH / DELETE routes require the `API_KEY` from your `.env`, sent in the
`x-api-key` header. A missing or wrong key returns `401`, and a wrong key is
never repeated in the response or in the logs; GET routes are public.
Generate a key with `openssl rand -hex 32`. In production the API refuses to
start with a key of fewer than 32 characters, one that contains an example
phrase (`some-api-key`, `changeme`...) or one repeated character; the error
names the variable and never prints the value.

### Rotating the API key

Where the key is used: the host's secret settings (Render), the Postman
environment (as a secret variable), and the shell when you run
`npm run content:load` against production (`LOAD_API_KEY`, typed with `read -s`).
The development key in your `.env` is a different key. The key must never be in
the frontend: everything in the site bundle is public.

To change it without an outage:

1. Generate the new key: `openssl rand -hex 32`.
2. In the host's settings set `API_KEY_PREVIOUS` to the **current** key and
   `API_KEY` to the **new** one, then deploy. Both keys work now.
3. Switch every user of the key to the new one (Postman, your shell).
4. Check the new key with a write, for example with the loader in plan mode and a
   test question created and deleted.
5. Remove `API_KEY_PREVIOUS` from the host and deploy again. The old key stops
   working; check that a write with it answers `401`.

If the key **leaked**, do not keep the old one: set only the new `API_KEY` (no
`API_KEY_PREVIOUS`), deploy, and then update the places that use it. Writes with
the old key fail from that deploy on.

## API documentation

The API is documented with OpenAPI, generated from the same Zod schemas that
validate requests, so it cannot drift from the code.

- Interactive docs (Swagger UI): `http://localhost:3000/api/docs`
- Raw document (import it into Postman): `http://localhost:3000/api/openapi.json`

Every endpoint, with its parameters, bodies, responses and errors, is listed
only in the OpenAPI document (there is no table here that could go out of date).
Reads are public; the writes (`POST`, `PATCH`, `DELETE`) need the `x-api-key`
header.

In Swagger UI, click **Authorize** and paste your `API_KEY` to try the write
endpoints. The document is built in `src/openapi/openapi.document.ts`.

**Postman.** There is no collection file in the repository on purpose: a
hand-exported one would drift from the API, and the OpenAPI document gives the
same thing, always current. In Postman, choose **Import**, paste the address of
the raw document (`https://api.questions-i-got-asked.dev/api/openapi.json` for
production, or the local one above) and Postman builds a collection with every
endpoint. Put the API key in a variable of your own Postman environment (type
it there, never in the imported collection) and send it as the `x-api-key`
header. Do not export or share a collection or environment that contains it.

The docs stay public in production on purpose: the API is a public read API,
the code is public too, and the document never contains the API key or any
address of the host or the database. Do not paste the production `API_KEY` into
the production Swagger UI (**Authorize**): it is third-party JavaScript running
on the same address as the API, so a bug in it could read what you type. Use the
local docs with the development key instead. See
[`docs/production-security.md`](docs/production-security.md).

## Request limits and security headers

- Request bodies are limited to 64 kB and must not be compressed
  (`express.json({ limit: "64kb", inflate: false })`); otherwise the API answers
  `413 PAYLOAD_TOO_LARGE` or `415 UNSUPPORTED_MEDIA_TYPE`. An `answer` can have
  at most 20,000 characters.
- `helmet` sets the security headers on every response and removes
  `X-Powered-By`. The default policy works with the Swagger UI.

## Rate limiting

Each client address has three counters per window (`RATE_LIMIT_WINDOW_MS`,
60 seconds by default). Over a limit, the API answers `429 RATE_LIMITED` in the
standard envelope with a `Retry-After` header, before it reads the request body.

| Limit                      | Counts                                | Default |
| -------------------------- | ------------------------------------- | ------- |
| `RATE_LIMIT_MAX`           | every request to the API              | 120     |
| `RATE_LIMIT_WRITE_MAX`     | `POST`, `PATCH` and `DELETE` requests | 20      |
| `RATE_LIMIT_AUTH_FAIL_MAX` | write requests answered with 401      | 10      |

The counters live in memory, which is enough for one instance. With several
instances, give the limiters a shared `store` (for example Redis).

Behind a reverse proxy, set `TRUST_PROXY` to the number of proxies in front of
the API (0 when clients connect directly). Without it, every visitor would
share the proxy's address, and with too high a number a client could fake its
address with `X-Forwarded-For`.

On Render it is `3`: Cloudflare and Render's own proxy sit in front of the app,
and Express also skips the app's own connection. Every `http.request` log line
has `ip` (the address the limits use) and `xff` (the whole chain); after any
change of host or proxy, check that `ip` is the first address of `xff`.

## Production security

The settings that matter in production, and where each one is checked. The full
checklist, with the commands to verify every point, is in
[`docs/production-security.md`](docs/production-security.md).

| Setting         | In production                                                                                                                                                                           |
| --------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `NODE_ENV`      | `production`: errors show no stack trace                                                                                                                                                |
| `DATABASE_URL`  | A least-privilege user (not the owner) and `?sslmode=verify-full` (Neon's own strings say `require`: change it); the API refuses to start without TLS. Check it with `npm run db:check` |
| `API_KEY`       | 32 or more random characters (`openssl rand -hex 32`), different from development, only in the host's settings                                                                          |
| `CORS_ORIGINS`  | Only the real site, no wildcard and no localhost                                                                                                                                        |
| `TRUST_PROXY`   | `3` on Render                                                                                                                                                                           |
| `ORIGIN_SECRET` | Once the CDN is in front: 32 or more random characters, the same value as the CDN's `x-origin-secret` header (see "Origin lock")                                                        |

### Origin lock

The API can refuse every request that did not come through the CDN, so its
protections (WAF, bot rules, edge limits) cannot be skipped by calling the host
address (`*.onrender.com`) directly.

- Set `ORIGIN_SECRET` on the host (`openssl rand -hex 32`, different from the
  API keys, typed by you and never committed). With it set, a request must carry
  the same value in the `x-origin-secret` header, or it gets a `403`
  (`FORBIDDEN`) and a `security.origin_blocked` log line (never the value).
- `/api/health` and `/api/health/live` stay open, because the host's health check calls the service
  directly.
- The CDN adds the header to every request it forwards. In Cloudflare: Rules,
  Transform Rules, **Modify Request Header**, a rule for the API host that sets
  the header `x-origin-secret` to the same value.
- **Order when turning it on:** first the CDN rule, then `ORIGIN_SECRET` on the
  host. The other way round, every visitor gets a 403 until the rule exists.
- Rotating it: the same two steps with a new value; there is no second-value
  window, so expect a few seconds of 403 between them.
- Not set (development, tests): no lock.

Migrations run on your computer with the owner's connection string, typed with
`read -s` so it is not left in a file or the shell history.

Found a security problem? See [`SECURITY.md`](SECURITY.md) for how to report it
privately. The same contact is served at `/.well-known/security.txt`; its
`Expires` date (in `src/security-txt.ts`) has to be renewed every year, and a
test fails 30 days before it passes.

## Logs

The API writes one JSON object per line: to stdout, and errors to stderr. Every
line has `level`, `time` and `event`, and the fields of that event. On Render,
read them in the service's **Logs** tab; filter with a word such as
`security.` or `http.error`.

| Event                                                       | When                                                     | Fields                                                                       |
| ----------------------------------------------------------- | -------------------------------------------------------- | ---------------------------------------------------------------------------- |
| `server.started`                                            | the server is listening                                  | `port`, `env`                                                                |
| `http.request`                                              | every response                                           | `requestId`, `method`, `path`, `status`, `durationMs`, `ip`, `xff`           |
| `security.auth_failed`                                      | a write with a wrong or missing API key (level `warn`)   | `requestId`, `method`, `path`, `ip`, `reason` (`wrong_key` or `missing_key`) |
| `security.write`                                            | a write (POST, PATCH, DELETE) that passed the key check  | `requestId`, `method`, `path`, `id`, `status`, `ok`, `ip`                    |
| `http.error`                                                | an unexpected error, answered with a 500 (level `error`) | `requestId`, `method`, `path`, `status`, `error` with its `stack`            |
| `process.shutdown`, `process.stopped`                       | the server is asked to stop, and has stopped             | `reason`, `exitCode`                                                         |
| `process.unhandled_rejection`, `process.uncaught_exception` | a crash that nothing handled                             | `error` with its `stack`                                                     |

**Request id.** Every request has an id, in every log line and in the
`x-request-id` response header. To follow one request, search its id in the logs.
A caller can send its own id in `x-request-id` (8 to 64 letters, digits, `.`,
`_`, `-`); any other value is replaced.

**What is never logged:** the API key or any header, a request body, the title or
text of a question, and the query string of a URL (a visitor's search). As a
second line of defence, the configured API keys and the database password are
replaced by `[redacted]` if they ever end up in a line, for example inside an
error message. A 500 shows no stack in the response in production; the stack is
in the `http.error` line.

**Stopping and crashing.** On `SIGTERM` (every deploy) and `SIGINT` the server
stops accepting connections, lets the requests in flight finish (up to 10
seconds), closes the database connections and exits 0. An unhandled rejection or
an uncaught exception is logged with its stack and then does the same stop, but
exits 1 so the host restarts the process. To try it locally:
`npm run build && node dist/index.js`, then `kill -TERM <pid>` and read
`process.shutdown` and `process.stopped`.
