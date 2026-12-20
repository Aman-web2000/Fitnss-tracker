# PPL Fitness

A mobile-first training and nutrition tracker: Push / Pull / Legs gym split, football days, an auto-scaling Indian diet plan, double-progression coaching, and weekly check-ins that adjust calories from your weight trend.

Built with **Next.js 16** (App Router, Server Actions, Partial Prerendering), **PostgreSQL** and **Drizzle ORM**. It is a full rebuild of the single-file v1 app, with the same rules ported to TypeScript and proven identical by tests.

| Today | Workouts | Food | Progress |
|---|---|---|---|
| Log sets with a rest timer and tap-to-accept targets | Ranked exercise options, flagged against your injuries | Log meals in plain words (English or Hinglish); meal plan scaled to each day's calories | Trend, calorie rule, lifts, consistency |

---

## Quick start (macOS)

Prerequisites: **Node 22+** (`brew install node@22` or [nvm](https://github.com/nvm-sh/nvm)) and **Docker Desktop** (for Postgres).

```bash
git clone https://github.com/Aman-web2000/Fitnss-tracker.git
cd Fitnss-tracker
npm install
cp .env.example .env
# put a real secret in .env:
openssl rand -base64 32          # paste as SESSION_SECRET

npm run db:up                    # Postgres 16 in Docker on :5432
npm run db:migrate               # create the tables
npm run dev                      # http://localhost:3000
```

Create an account at `/signup` and answer the interview; every target is calculated from it. Already used the v1 single-page app? On the interview screen, open **"Restore your v1 backup"** and paste the JSON from v1 (*More → Backup → Copy my data*).

> **No Docker?** [Postgres.app](https://postgresapp.com) works too. Create a `fitness` database and point `DATABASE_URL` at it.

**Use it on your phone on the same Wi-Fi:** run `npm run dev -- -H 0.0.0.0` and open `http://<your-mac-ip>:3000` on the phone. Cookies are `Secure` only in production, so plain HTTP works in dev.

---

## Scripts

| Command | What it does |
|---|---|
| `npm run dev` | Dev server with Turbopack |
| `npm run build` / `npm start` | Production build / serve it |
| `npm run check` | Lint (0 warnings) + typecheck + unit/integration tests |
| `npm test` | Vitest: domain specs, v1 parity suite, DB integration tests |
| `npm run test:e2e` | Production build, then Playwright on a phone-sized browser |
| `npm run db:up` | Start Postgres in Docker |
| `npm run db:generate` | Create a SQL migration after editing `src/db/schema.ts` |
| `npm run db:migrate` | Apply pending migrations |
| `npm run db:studio` | Browse the database in Drizzle Studio |

Tests use their own databases and never touch your dev data. Create them once:

```bash
docker compose exec db psql -U fitness -c "create database fitness_test" -c "create database fitness_e2e"
DATABASE_URL=postgresql://fitness:fitness@localhost:5432/fitness_test npm run db:migrate
npx playwright install chromium   # first time only
```

---

## Deploy

Recommended: **Vercel** (app) + **Neon** (Postgres). The step-by-step plan, with smoke tests, updates and rollback, is in [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md).

| Variable | Required | Purpose |
|---|---|---|
| `DATABASE_URL` | yes | Postgres connection string |
| `SESSION_SECRET` | yes | Signs session cookies, 32+ characters (`openssl rand -base64 32`) |
| `ALLOW_SIGNUP` | no (default `true`) | Set to `false` once your account exists |
| `DEFAULT_TIMEZONE` | no (default `Asia/Kolkata`) | Decides "today" when the browser's zone is unknown |
| `YOUTUBE_API_KEY` | no | Shows how-to Shorts in the "i" panels |

A Docker image and a full Compose stack are included for self-hosting:

```bash
SESSION_SECRET=$(openssl rand -base64 32) docker compose --profile app up --build
```

---

## Architecture

```mermaid
flowchart LR
  subgraph Browser
    UI[Client components<br/>optimistic state + save queue]
  end
  subgraph "Next.js server"
    P[proxy.ts<br/>optimistic auth redirect]
    RSC[Server Components<br/>static shell + streamed data]
    SA[Server Actions<br/>auth check · zod · commands]
    DAL[Data Access Layer<br/>session → user]
    D[(domain/<br/>pure TS rules)]
  end
  DB[(PostgreSQL)]
  UI -->|navigate| P --> RSC
  UI -->|mutate| SA
  RSC --> DAL
  SA --> DAL
  RSC --> D
  SA --> D
  DAL --> DB
  SA -->|commands.ts| DB
  RSC -->|queries.ts| DB
```

```
src/
  domain/          Pure business rules (no framework, no DB): plan, diet, targets,
                   progression, weight trend, schedule, backup format. Shared by
                   server and client.
  db/              Drizzle schema + client
  server/
    dal.ts         The only way to learn who the user is (verifies the session)
    queries.ts     Read models (userId comes from the DAL, never the client)
    commands.ts    Write model: plain functions, integration-tested
    actions/       'use server' wrappers: auth → validate → command
  lib/             Session (jose JWT cookie), password hashing, login throttle
  app/             Routes: (auth) login/signup, onboarding, (app) five tabs, api/
  components/      UI primitives + client infrastructure (toast, rest timer, save queue)
  proxy.ts         Next 16's replacement for middleware.ts
drizzle/           SQL migrations (generated, committed)
tests/             Vitest: unit, v1 parity, Postgres integration
e2e/               Playwright specs
```

### Key decisions

- **Partial Prerendering (`cacheComponents`).** Each page is a static shell (prerendered, instant) with the per-user content streamed inside `<Suspense>`. Nothing user-specific is cached on the server, so data is always fresh. Next keeps visited pages alive in the background with React `<Activity>`, which shaped three choices: form IDs come from `useId()`, Today remounts when its server data changes, and sign-out does a full page load so no hidden page from one user survives for the next.
- **Optimistic UI with a save queue.** Logging a set never waits on the network. `usePersist` debounces typing and serializes writes per exercise, so a swap can't overtake a set save. It retries transient failures, flushes when the app is backgrounded, and drives an honest *Saving… / Saved ✓ / Not saved* indicator.
- **Server-authoritative actions.** The client sends a slot ID and an option index, and the server derives the exercise name. *Apply −150 kcal* recomputes the suggestion on the server and refuses any other value. Every action re-verifies the session; the proxy is only a fast redirect.
- **Drizzle over Prisma.** Pure TypeScript with no native engine binary: smaller serverless cold starts, migrations as reviewable SQL, and queries that read like SQL.
- **Relational schema.** `day_logs → exercise_entries → set_entries` instead of a JSON blob, so progression history is one indexed join. Unique constraints make every write an idempotent upsert, and concurrent writes to a new day can't create duplicates (there's a test for that).
- **Characterization tests for the port.** `tests/unit/parity.test.ts` loads the original v1 HTML into a Node VM and compares its functions with the TypeScript port across thousands of seeded random inputs. A deliberately injected off-by-one bug fails the suite.

### Security

- Session: HS256 JWT in an `httpOnly`, `SameSite=Lax` cookie (`Secure` in production), 30-day expiry.
- Passwords: bcrypt cost 12. Unknown emails still run a bcrypt compare, so response time doesn't reveal which emails exist.
- Brute force: 5 failures per email, or 20 per IP, in 15 minutes locks for 15 minutes. The counter lives in Postgres, so it holds across serverless instances, and keys are SHA-256 hashed.
- No open redirects (`?next=` must be a same-site path). Inputs are validated with zod and the database has CHECK constraints. Backup import treats the file as hostile: everything is clamped, unknown keys are dropped, and there's a 5 MB cap.
- Headers: `X-Frame-Options: DENY`, `nosniff`, a strict referrer policy and a permissions policy. No `X-Powered-By`.
- `npm audit`: 4 *moderate* advisories, all inside `drizzle-kit`'s dev-only CLI loader (an esbuild dev-server issue). None of it ships to production.

---

## Testing

| Layer | Tool | What it covers |
|---|---|---|
| Domain specs | Vitest | Targets, progression, diet scaling, weight rule, deload, dates, backup parsing (hostile input) |
| v1 parity | Vitest + `node:vm` | 15k+ progression cases plus every target, schedule, meal plan, trend and shopping list, identical to v1 |
| Data layer | Vitest + Postgres | Upserts, swap semantics, checklists, concurrency, per-user isolation, import/export round-trip, throttling |
| End to end | Playwright | Auth (redirects, lockout, forged cookie), logging + reload, suggestions, habits, football, check-ins → calorie rule, restore/export, settings, reset, 360 px layout |

---

## Troubleshooting

- **`Invalid environment variables`** on start: copy `.env.example` to `.env` and set `SESSION_SECRET` (32+ characters).
- **`ECONNREFUSED 5432`**: Postgres isn't running (`npm run db:up`).
- **"Today" shows the wrong day**: your account's time zone is set from your browser at sign-up (default `DEFAULT_TIMEZONE`).
- **Changed `schema.ts`?** Run `npm run db:generate`, review the new SQL in `drizzle/`, then `npm run db:migrate`.

*Fitness guidance here is general information, not medical advice. Targets come from standard formulas (Mifflin-St Jeor, Epley); check with a doctor or registered dietitian if you have a medical condition.*
