# Production security

How the production setup is secured, how to check each point, and how to set up
what cannot be checked from the outside. The checklist is INT-52. The API runs
on Render, the database on Neon and the site on Cloudflare.

Nothing in this file is a secret. Never paste a connection string, a password or
the API key into a file, a chat or the shell history: type them with `read -s`.

## Checklist

| Point                                                         | Expected                                                                                                                                                                                                                        | How to check                                                                                                                                  |
| ------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------- |
| HTTPS on the API                                              | `http://` answers `301` to `https://`                                                                                                                                                                                           | `curl -sI http://<api-host>/api/health`                                                                                                       |
| HSTS on the API                                               | `strict-transport-security` header (set by `helmet`)                                                                                                                                                                            | `curl -sI https://<api-host>/api/health`                                                                                                      |
| HTTPS on the site                                             | Reached over HTTPS; browsers never use HTTP on `*.dev` domains, which covers `workers.dev` and `questions-i-got-asked.dev` (the `.dev` top-level domain is on the browsers' HSTS preload list). Headers for the site are INT-53 | Open `http://<site>` in a browser: it goes to `https://`                                                                                      |
| Database over TLS                                             | `DATABASE_URL` has `sslmode=verify-full` (or at least `require`), the API refuses to start without it, and the connection is encrypted                                                                                          | `npm run db:check` shows `TLS: yes`                                                                                                           |
| Least-privilege database user                                 | The API connects with a user that can only read and write rows                                                                                                                                                                  | `npm run db:check` prints `OK` for the user the API uses                                                                                      |
| Backups                                                       | Neon history is on, and a restore was tried                                                                                                                                                                                     | See "Backups and recovery"                                                                                                                    |
| `API_KEY`                                                     | 32 or more random characters, different from the development key; the API refuses to start in production with a weak one                                                                                                        | Render settings (length only; never print it). Generate with `openssl rand -hex 32`. Rotation: README, "Rotating the API key"                 |
| Secrets                                                       | Only in Render's environment settings; none in the repository, logs or the site bundle                                                                                                                                          | `git log -S` for the key; the site bundle has no `x-api-key` value                                                                            |
| `NODE_ENV=production`                                         | An error shows no stack trace                                                                                                                                                                                                   | Unknown route, bad id and a 500 show only `message` and `error.code`                                                                          |
| `CORS_ORIGINS`                                                | Only the real site, no wildcard, no localhost                                                                                                                                                                                   | `curl -sI -H "Origin: https://evil.example" https://<api-host>/api/tags` sends no `access-control-allow-origin`; the real origin gets it back |
| Writes need the key                                           | `POST`, `PATCH` and `DELETE` without or with a wrong key answer `401`                                                                                                                                                           | `curl -s -o /dev/null -w "%{http_code}" -X POST https://<api-host>/api/questions`                                                             |
| `/api/docs`, `openapi.json`                                   | Public on purpose (decision below)                                                                                                                                                                                              | `curl -sI https://<api-host>/api/docs`                                                                                                        |
| Health check                                                  | Shows only `status` and `database`                                                                                                                                                                                              | `curl -s https://<api-host>/api/health`                                                                                                       |
| `ORIGIN_SECRET` set, direct calls to `*.onrender.com` refused | The API answers 403 to a request without the `x-origin-secret` header (`/api/health` and `/api/health/live` stay open)                                                                                                          | `curl -i https://<service>.onrender.com/api/questions` gives 403; the same path on the API's own domain gives 200                             |
| `TRUST_PROXY=3`                                               | The `ip` field of the `http.request` log is the first address of `xff` (checked 2026-12-04 behind the Cloudflare proxy) (see "Rate limiting" in the README)                                                                     | Render logs                                                                                                                                   |
| Two-factor authentication                                     | On GitHub, Render, Neon, Cloudflare and Linear                                                                                                                                                                                  | Each account's security settings                                                                                                              |

## The API docs are public on purpose

Decision (INT-52): `/api/docs` (Swagger UI) and `/api/openapi.json` stay public
in production.

- The API is public and read-only, and the code is public on GitHub, so the
  document tells an attacker nothing the repository does not. It lists 5 routes,
  their parameters and limits, and the name of the key header (`x-api-key`). It
  has no key, no server list and no address of the host or the database.
- Listing a write endpoint does not open it: writes need the key, and a wrong
  key is blocked after 10 tries per minute per address.
- What the docs could make easier is hammering the expensive routes (search and
  tag filters). The limits already cover it: 120 requests per minute per
  address, 64 kB bodies, and `q` of at most 100 characters and 8 words.

**The rule that goes with it:** never paste the production `API_KEY` into the
production Swagger UI (**Authorize**). Swagger UI is third-party JavaScript
running on the same address as the API, and a bug in it (these libraries have
had cross-site scripting bugs) could read what you type. Write to production
with `curl` or `npm run content:load` (key typed with `read -s`), and use the
local docs with the development key when you want to try the endpoints.

If the exposure ever matters more than the convenience, the options are to serve
only `openapi.json` in production (no Swagger UI) or to turn both off.

## The database connection and its user

`npm run db:check` reads `DATABASE_URL` and prints which user it connects as, what
that user can do and whether the connection is encrypted. It only reads, it
never prints the connection string, and it exits with `1` when something is
wrong (a superuser, a table owner, no TLS on a remote database...).

The first lines say which database it connected to (the host and the database
name, never the user or the password) and whether the connection string came from
your shell or from the `.env` file. If it says `.env`, the paste did not work and
you checked the local database, not production: use `echo ${#DATABASE_URL}` after
pasting, it must print a number above 0. TLS is read from the client's own socket,
not from the database: Neon's proxy ends the TLS of the client, so the database
only sees the link behind the proxy.

```bash
read -s DATABASE_URL; export DATABASE_URL   # paste the connection string, press Enter
npm run db:check
unset DATABASE_URL
```

### Create the user the API connects with

The API must not connect with the account that owns the tables (that one can
drop and alter everything, and in Neon it can also create roles). Migrations
keep using the owner, typed on your computer; the API uses a user that can only
read and write rows.

1. Make a password without showing it. It goes to the clipboard, so paste it in
   the next two steps and do not copy anything else in between:

   ```bash
   openssl rand -base64 36 | tr -d '/+=\n' | pbcopy
   ```

2. In the Neon console open **SQL Editor**, choose the database, and run this
   as the owner. Replace `<paste the password>` with the password in the
   clipboard and `<database>` with the database name:

   ```sql
   CREATE ROLE interview_app LOGIN PASSWORD '<paste the password>'
     NOSUPERUSER NOCREATEDB NOCREATEROLE;
   GRANT CONNECT ON DATABASE <database> TO interview_app;
   GRANT USAGE ON SCHEMA public TO interview_app;
   GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA public TO interview_app;
   GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA public TO interview_app;
   -- Tables created by later migrations (run by the owner) get the same rights
   ALTER DEFAULT PRIVILEGES IN SCHEMA public
     GRANT SELECT, INSERT, UPDATE, DELETE ON TABLES TO interview_app;
   ALTER DEFAULT PRIVILEGES IN SCHEMA public
     GRANT USAGE, SELECT ON SEQUENCES TO interview_app;
   -- Prisma's own table is not for the API
   REVOKE ALL ON TABLE "_prisma_migrations" FROM interview_app;
   ```

3. In Render, open the service, **Environment**, and change `DATABASE_URL`:
   keep the host and database, set `?sslmode=verify-full` (Neon's string says
   `require`; see "In production the API will not start without TLS" below), and
   replace only the user (`interview_app`) and the password. Save; Render redeploys.

4. Check it, with the new connection string typed as above:

   ```bash
   read -s DATABASE_URL; export DATABASE_URL
   npm run db:check          # expect: OK: least-privilege user and an encrypted connection
   unset DATABASE_URL
   ```

   Then check the live API: `GET /api/health` says `connected`, the list loads,
   and a write works (create and delete a test question with the real key).

To change the password later, run `ALTER ROLE interview_app PASSWORD '...'` and
update `DATABASE_URL` in Render.

This was tried on a local database: the API loaded all 31 questions, created,
updated and deleted a question with this user, a table created afterwards by the
owner worked at once, and `DROP TABLE`, `ALTER TABLE`, `CREATE TABLE`,
`CREATE ROLE`, `TRUNCATE` and reading `_prisma_migrations` were all refused.

### In production the API will not start without TLS

When `NODE_ENV=production` and the database is not on `localhost`,
`DATABASE_URL` must contain `sslmode=require` (or `verify-ca` / `verify-full`),
otherwise the API stops at start with a clear message. Neon's connection strings
already have it.

Use `sslmode=verify-full`. Neon's strings come with `sslmode=require`, and the
`pg` driver treats `require` as `verify-full` today (it checks the certificate
and the host name), and prints a warning about it. The next major version of
`pg` will follow `libpq` instead, where `require` encrypts without checking the
certificate, which would be weaker. Writing `verify-full` keeps today's behaviour
and removes the warning. Neon's certificates are from a public authority, so it
works without extra settings. Change it in Render's `DATABASE_URL` only; the
owner's string used for migrations stays as Neon gives it.

## Cloudflare in front of the site and the API

Everything runs behind Cloudflare (free plan) on `questions-i-got-asked.dev`
(INT-55, decided 2026-12-04). What is set, and where to change it:

| Layer               | Setting                                                                                                                                                                                                                                                                                                                                                                                                       |
| ------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| DNS                 | The site and `www` are the Workers custom domains. `api` is a CNAME to the Render service, proxied (orange cloud). SSL/TLS mode **Full (strict)**.                                                                                                                                                                                                                                                            |
| `www`               | Redirect Rule "Redirect from WWW to root": `301` to the apex, path and query kept.                                                                                                                                                                                                                                                                                                                            |
| Origin lock         | Transform Rule "Modify Request Header" sets `x-origin-secret` for host `api.questions-i-got-asked.dev`; Render's `ORIGIN_SECRET` has the same value. Direct calls to `*.onrender.com` get `403` (README "Origin lock").                                                                                                                                                                                       |
| Client address      | `TRUST_PROXY=3` (checked 2026-12-04: `ip` is the real visitor, the first address of `xff`; a forged `X-Forwarded-For` is ignored).                                                                                                                                                                                                                                                                            |
| Cache               | Cache Rule "cache public API reads": `GET` of `/api/questions`, `/api/questions/<id>`, `/api/tags`, `/api/difficulties` on the API host; edge TTL 5 minutes for 2xx, no cache for 4xx and 5xx; browser TTL respects the origin. The `Origin` header is part of the cache key, so each site origin gets its own CORS headers (tested). Writes, `/api/docs`, `security.txt` and `/api/health` are never cached. |
| Managed rules, bots | Cloudflare Managed Ruleset on; Bot Fight Mode on.                                                                                                                                                                                                                                                                                                                                                             |
| Writes              | Custom rule "challenge writes to the API": `POST`, `PATCH` and `DELETE` on the API host get a Managed Challenge unless they come from the owner's address (tested from another network: `403`, `cf-mitigated: challenge`).                                                                                                                                                                                    |
| Edge rate limit     | **Not used.** The free plan cannot exclude the owner's address from a rate limiting rule, and the challenge already stops every write that is not the owner's. The API's own limits stay (README "Rate limiting").                                                                                                                                                                                            |

Things to remember:

- **Fresh data:** after loading or editing questions, visitors can see the old
  list for up to 5 minutes. For an immediate refresh: Caching, Configuration,
  **Purge Everything**.
- **The owner's address changes.** When a write from a terminal returns a
  challenge page instead of the API's JSON, update the address in the custom
  rule (Security rules).
- **Turning the origin lock on or rotating it:** the Cloudflare rule first, then
  Render's `ORIGIN_SECRET`, or every visitor gets a `403` in between.
- **Cached reads do not reach Render**, so they are not in the `http.request`
  logs and do not count against the API's own limits.

## Logs and alerts

The log events and fields are in the README ("Logs"). On Render they are in the
service's **Logs** tab. The three to look at: `security.auth_failed` (someone is
trying keys), `security.write` (every change to the data, with the new id) and
`http.error` (an unexpected 500, with its stack and request id).

Alerts to set up once. Neither needs code; both need your accounts:

1. **Render:** in the service's **Settings**, set **Health Check Path** to
   `/api/health/live` (not `/api/health`, see "What ran the database out of hours"
   below), so Render restarts the service when the check fails. In the
   workspace **Notifications**, turn on the emails for a failed deploy and for a
   service that is not healthy.
2. **An uptime monitor** (for example UptimeRobot, which has a free plan): an
   HTTPS monitor on `https://<api-host>/api/health/live` that checks every 5 minutes
   and sends an email when it fails. The database is checked by the scheduled
   workflow `db-health.yml` (every 6 hours; it calls the host's own `onrender.com`
   address from the secret `DB_HEALTH_URL`, because Cloudflare challenges GitHub's
   servers). Note
   that a check every 5 minutes also keeps the free instance awake, which uses
   most of the free monthly hours of one service.

Render's free plan has no alert on a number of 5xx errors. Until there is one,
look for `http.error` in the Logs after a deploy and whenever the monitor fires.

| Date       | Alert                                                                                                                                                                                   | Where it notifies                       |
| ---------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------- |
| 2026-12-04 | Render health check path `/api/health` (restarts an unhealthy instance)                                                                                                                 | Render                                  |
| 2026-12-04 | Render notifications for failed deploys and service failures                                                                                                                            | Slack                                   |
| 2026-12-04 | UptimeRobot HTTP(s) monitor "api.questions-i-got-asked.dev" on `https://api.questions-i-got-asked.dev/api/health`, every 5 minutes. A `503` (database down) or no answer counts as down | Email (the owner's UptimeRobot account) |

### What ran the database out of hours (INT-80, 2026-12-21)

The free Neon plan gives **100 compute hours a month per project**. A database
that is awake all day uses about 6 a day, so it lasts about 17 days. Neon puts the
compute to sleep after 5 minutes without a query, but three things queried it
all day: Render's health check and the UptimeRobot API monitor (both on
`/api/health`, which runs `SELECT 1`), and the "Site deep link" monitor on
`/questions/32` (the Worker fetches that question from the API). By 2026-12-21
the project had used 110 hours, Neon switched the compute off and every query
failed with error 53000 ("exceeded the quota"); `/api/health` answered 503 and the
site showed no questions.

Rules from this:

- Anything that runs more often than every few hours uses `/api/health/live`
  (no database) or a page that makes no API call (`/privacy`).
- `/api/health` (with the database) is called by `db-health.yml` every 6 hours,
  and by hand.
- Look at **Neon, Projects, Compute** in the first week of each month: it should
  be far below 100 hours.

### Moving to a new database (done 2026-12-22, INT-80)

The steps that worked, in order: create the Neon project (same region); run
`prisma migrate deploy` with the owner's string (typed with `read -s`, one line at
a time: pasting several lines at once makes the next lines the "password"); create
the `interview_app` user (above); put the new string in Render with
`?sslmode=verify-full`; check with `npm run db:check`; load the questions with
`npm run content:load -- --url https://<api-host> --apply`.

Things that went wrong, so they are not a surprise next time:

- **The write rule in Cloudflare** ("challenge writes to the API") blocks the
  terminal when the owner's address has changed: `403`, `cf-mitigated: challenge`.
  Update the address in the rule first.
- **`401` with `wrong_key`** in the Render log (`security.auth_failed`) means the
  key typed in the terminal is not the `API_KEY` in Render. Copy it from Render's
  Environment tab; do not change the one in Render.
- **Question ids change.** The ids are numbers handed out by the database, and a
  new database starts again at 1: every question moved down by one (the old
  catalog started at 2 because id 1 had been deleted), so `/questions/32` became
  `/questions/31` and an old link now opens another question or a 404. Do not
  hard-code an id in a monitor, a doc or a shared link when a title or `/privacy`
  would do, and request indexing again for any question address Google had.

### Dependency audit and overrides

CI runs `npm audit --omit=dev --audit-level=high` and fails on a high advisory in a
package that ships. A new advisory can turn every branch red overnight, with no
code change. When the fix is a newer version of something deeper in the tree, the
`overrides` block in `package.json` pins it, and this list says why (remove an
entry when the package that needs it has released a fix):

| Override        | Why                                                                                                                                                                                                                       | Added      |
| --------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------- |
| `effect 3.22.5` | a patched version, added with the audit in CI (INT-48)                                                                                                                                                                    | INT-48     |
| `mysql2 3.27.0` | GHSA-f763-mv98-7rv9 (SQL injection under MySQL's `NO_BACKSLASH_ESCAPES`), published 2026-12-21. `prisma` 7.10.1 pulls in `mysql2` 3.24.4. This API only uses PostgreSQL, so it was not reachable, but the audit is strict | 2026-12-22 |

### Uptime monitors (INT-62)

All on UptimeRobot's free plan, every 5 minutes, alerting by email. UptimeRobot
confirms a failure from a second provider before it alerts, so one failed
request does not send an email, and it sends a recovery email when the check
passes again.

| Monitor                         | Checks                                                             | Down when                                                                                |
| ------------------------------- | ------------------------------------------------------------------ | ---------------------------------------------------------------------------------------- |
| `api.questions-i-got-asked.dev` | HTTP(s) on `https://api.questions-i-got-asked.dev/api/health/live` | a non-2xx answer or no answer (the database is checked every 6 hours by `db-health.yml`) |
| `Site home`                     | Keyword on `https://questions-i-got-asked.dev/`                    | the page is not 200 or lacks `Interview Questions Catalog`                               |
| `Site deep link`                | Keyword on `https://questions-i-got-asked.dev/privacy`             | the same; it checks the SPA fallback without calling the API                             |

Notes:

- The API monitor checks the status code, not the text of the answer: the free
  plan's HTTP(s) monitor has no keyword check. `/api/health` answers `503`
  when the database is unreachable, so that case still alerts.
- The only word a keyword monitor can use on the site is the title in
  `index.html`, because the questions are drawn by JavaScript. The SPA fallback
  answers `200` for any path, so the deep-link monitor proves the fallback
  works, but it cannot notice a missing question.
- The monitors reach the site and the API through Cloudflare, like visitors.
  They pass Bot Fight Mode and the WAF rules.
- **Tested 2026-12-06:** a temporary monitor on a path that returns 404 sent
  `Monitor is DOWN` (root cause `HTTP 404 - Not Found`); after the URL was
  corrected, `Monitor is UP` followed. The temporary monitor was deleted.
- **One real incident so far:** 2026-12-04 21:21 (local, UTC-3), about 5
  minutes, `HTTP 502 - Bad Gateway` on `/api/health`, seen from N. Virginia. The
  cause was not proven; a restart of the free instance, for example during a
  deploy, would produce it. If it repeats outside deploys, read the Render logs
  around that time.
- **Expiry:** the TLS certificates (both expire in March 2027) are renewed by
  Cloudflare, and a failed renewal turns the site monitors Down. The domain
  registration renews on **2027-11-03** (Cloudflare Registrar); put a calendar reminder about a month before it
  (around 2027-10-03) and check that auto-renew is on. UptimeRobot's own domain and SSL
  expiry monitoring is a paid feature and is not used.

## Browser error tracking (INT-61)

A JavaScript error in a visitor's browser is sent to Sentry (free Developer
plan, project `interview-questions-catalog-fe`, organisation `jona-monti`). The
code and the build variables are described in the frontend README ("Error
tracking"). What matters for operating it:

| Point                   | Setting                                                                                                                                                                                                                                                  |
| ----------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Alerts                  | Sentry's default rule emails the owner when a new issue appears. Tested 2026-12-08: the email arrived 23 seconds after the first event, with the readable stack and release.                                                                             |
| Release                 | Every event carries the deployed commit (`WORKERS_CI_COMMIT_SHA`), so a new issue can be tied to the deploy that caused it.                                                                                                                              |
| Source maps             | Uploaded by the Cloudflare build with the secret `SENTRY_AUTH_TOKEN`, then deleted from `dist`; the build fails if one is left. Checked: the `.map` URLs return the app, not a map.                                                                      |
| Content Security Policy | `connect-src` gets the host of the Sentry DSN at build time; the CSP stays enforced (0 violations in the live test).                                                                                                                                     |
| Privacy                 | No user, cookies, headers, query strings, tracing or replay are sent (explicit settings in the code). The organisation setting **Prevent Storing of IP Addresses** is on. Sentry still shows a coarse location (city, country) derived from the address. |
| Blockers                | Some ad and privacy blockers refuse the connection to Sentry, so those visitors' errors are lost.                                                                                                                                                        |
| Test                    | Open `https://questions-i-got-asked.dev/sentry-test`: it crashes on purpose, shows the fallback screen and creates the issue "Sentry test error (INT-61)".                                                                                               |

The one secret, `SENTRY_AUTH_TOKEN`, lives only in Cloudflare's build secrets.
If stack traces in Sentry come out minified, look for a
`[sentry-vite-plugin] Error` line in the Cloudflare build log (an expired token
or a Sentry outage; the deploy still goes out, without maps).

## Backups and recovery

- **Neon history.** Neon keeps a history of the database (point in time restore)
  for a window that depends on the plan: **6 hours** on the current plan. In the
  Neon console, **Backup & Restore** shows the window. A restore can create a
  new branch at a chosen time, which never touches production (the safe way to
  test), or restore the production branch itself (see the next point).
- **A restore in place keeps a copy.** Restoring the `production` branch puts the
  chosen time back into `production` (the address and the connection string do
  not change) and keeps the state just before as a branch named
  `production_old_<time>`. That branch is a full copy of the data with its own
  address and the same logins, so delete it once you have checked the result.
  Note the time you restore to.
- **The questions are also in the repository.** `content/questions/` has every
  question, and `npm run content:load` rebuilds them in an empty database in
  about a minute (see "The real questions" in the README). So a lost database
  costs a minute, not the re-typing of every answer. Ids and creation dates
  change; nothing else does.
- **A restore test.** In Neon: create a branch from a point in time a few
  minutes ago, check that the question count is right (`npm run db:check` can be
  pointed at it, or use the SQL editor with `SELECT count(*) FROM "Question"`),
  then delete the test branch. Note the date of the last test below.

| Date       | Test                                                                                             | Result                                                                                                                                                                                                                                         |
| ---------- | ------------------------------------------------------------------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 2026-12-03 | Restore of the `production` branch in place from Neon's history (the restore time was not noted) | The API stayed healthy (`database: connected`) and nothing was lost: 31 questions with their labels and 46 tags, the restricted user still worked, writes still worked. Neon kept the previous state as `production_old_2026-12-03T14:01:00Z`. |
