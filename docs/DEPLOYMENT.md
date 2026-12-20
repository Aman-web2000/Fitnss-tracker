# Deployment plan

Target: **Vercel** (Next.js app) + **Neon** (Postgres). To self-host with Docker, see the end.

## 1. Before you start

- [ ] CI is green on `main`, or `npm run check` and `npm run test:e2e` pass locally.
- [ ] You have a Vercel account linked to GitHub, and a Neon account.
- [ ] You have a **new** production secret: `openssl rand -base64 32`. Don't reuse the one in your local `.env`.

## 2. Create the database

1. Create a project at [neon.tech](https://neon.tech) in the region closest to you.
2. Copy both connection strings, and keep `?sslmode=require` on each:
   - **pooled** (host contains `-pooler`): used by the app
   - **direct** (no `-pooler`): used only for migrations
3. Create the tables. From the repo on your computer (zsh), this prompts for the direct URL so it stays out of your shell history:

   ```zsh
   npm ci
   read -rs "DATABASE_URL?Direct URL: " && export DATABASE_URL
   npm run db:migrate        # expect: ✓ migrations applied
   unset DATABASE_URL
   ```

## 3. Deploy the app

1. In Vercel choose **Add New → Project** and import the GitHub repo. Keep the detected Next.js settings.
2. Before the first deploy, add these variables for **Production**. The build fails if a required one is missing.

   | Name | Value |
   |---|---|
   | `DATABASE_URL` | Neon **pooled** URL |
   | `SESSION_SECRET` | the new secret from step 1 |
   | `ALLOW_SIGNUP` | `true` (for now) |
   | `DEFAULT_TIMEZONE` | `Asia/Kolkata` |
   | `YOUTUBE_API_KEY` | optional; restrict the key to YouTube Data API v3 |

3. Set the function region (Settings → Functions) to the one nearest the Neon region. Each page makes several queries, so distance to the database matters most for speed.
4. Deploy.

Preview deployments need their own variables. Point them at a separate Neon branch, never at the production database.

## 4. Smoke test

- [ ] `https://<app>/api/health` returns `{"ok":true,"db":"up"}`.
- [ ] `/today` redirects to `/login` when signed out.
- [ ] Sign up, finish the interview, log a set, reload: the set is still there.
- [ ] **More → Backup** downloads a JSON file.

## 5. Lock it down

1. Once your account exists, set `ALLOW_SIGNUP=false` and **redeploy** (Vercel applies variable changes only to new deployments).
2. Check that `/signup` no longer accepts new accounts.
3. Install it on your phone: Safari *Share → Add to Home Screen*, or Chrome *⋮ → Install app*.

## Releasing updates

Vercel deploys every push to `main` and does not wait for CI. Work on a branch, open a pull request, and merge when CI is green.

If the release contains a new file in `drizzle/`, run step 2.3 against production **before** merging. Migrations are not run by the Vercel build. Keep them additive (new tables, nullable columns) so the version still running keeps working.

## Rollback

- **Bad release:** Vercel → Deployments → previous deployment → *Instant Rollback*.
- **Bad migration:** there are no down migrations. Restore the Neon database to a point before it, within your plan's history window. For risky changes, create a Neon branch first.
- **Leaked `SESSION_SECRET`:** replace it and redeploy. Everyone is signed out.

## Operations

- **Uptime:** point a monitor at `/api/health` (503 means the database is unreachable). Frequent checks keep the Neon database awake and use up free compute hours.
- **Backups:** download one from **More** regularly, or run `pg_dump` against the direct URL.
- **Backup size on Vercel:** the app accepts restore files up to 5 MB, but Vercel caps a request at 4.5 MB.

## Self-hosting with Docker

```bash
SESSION_SECRET=$(openssl rand -base64 32) docker compose --profile app up --build
```

This starts Postgres, applies migrations, then serves the app on port 3000. Before exposing it to the internet:

- Put an HTTPS reverse proxy (such as Caddy) in front. Production session cookies are `Secure`.
- Have the proxy **overwrite** `X-Forwarded-For`, because the sign-in throttle reads the client IP from it.
- Change the default Postgres password in `docker-compose.yml` and remove its `5432` port mapping.
- Store `SESSION_SECRET` permanently. A new value on each start signs everyone out.
