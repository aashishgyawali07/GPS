# Location Share App

A single Next.js app, deployed as one Vercel project, that:

- At `/` — shows visitors a consent screen, then (only after they tap **Allow
  Location** and grant the browser's own permission prompt) captures their
  GPS coordinates and submits them to the backend.
- At `/engineer` — a password-protected dashboard where signed-in engineers
  watch new locations arrive in real time, each with a clickable Google Maps
  link.
- At `/api/location` — a Vercel serverless function that validates and
  stores each submission in Supabase Postgres.

No placeholder URLs: the frontend posts to `/api/location` on the same
domain, so there is nothing to fill in there. The only values you must
supply are your own Supabase project's keys.

---

## 1. Create the Supabase project

1. Go to [supabase.com](https://supabase.com) → **New project**.
2. Once it's provisioned, open **SQL Editor** and run the contents of
   [`supabase/schema.sql`](./supabase/schema.sql). This creates the
   `locations` table, enables Row Level Security, and turns on Realtime for
   that table.
3. Go to **Authentication → Providers** and make sure **Email** is enabled.
4. Go to **Authentication → Users → Add user** and create one (or more)
   engineer accounts with an email + password. This app has no public
   sign-up page by design — engineer accounts are provisioned by you,
   manually, in Supabase.
5. Go to **Project Settings → API** and copy:
   - **Project URL** → `NEXT_PUBLIC_SUPABASE_URL`
   - **anon public** key → `NEXT_PUBLIC_SUPABASE_ANON_KEY`
   - **service_role** key → `SUPABASE_SERVICE_ROLE_KEY` (keep this secret —
     it bypasses Row Level Security; it's only ever used server-side in
     `app/api/location/route.ts`)

## 2. Push this repo to GitHub

```bash
cd location-app
git init
git add .
git commit -m "Initial commit"
gh repo create your-org/location-app --private --source=. --push
# or create the repo on github.com and:
# git remote add origin https://github.com/your-org/location-app.git
# git push -u origin main
```

## 3. Deploy to Vercel

1. [vercel.com/new](https://vercel.com/new) → import the GitHub repo.
   Framework preset: **Next.js** (auto-detected). No build command changes
   needed.
2. Before the first deploy (or right after, then redeploy), add these
   **Environment Variables** in the Vercel project (Settings →
   Environment Variables), for all environments (Production, Preview,
   Development):

   | Name | Value | 
   |---|---|
   | `NEXT_PUBLIC_SUPABASE_URL` | from step 1 |
   | `NEXT_PUBLIC_SUPABASE_ANON_KEY` | from step 1 |
   | `SUPABASE_SERVICE_ROLE_KEY` | from step 1 |

3. Deploy. You'll get `https://your-project.vercel.app`.
   - User page: `https://your-project.vercel.app/`
   - Engineer dashboard: `https://your-project.vercel.app/engineer`
     (redirects to `/engineer/login` if not signed in)

## 4. Test it end-to-end

1. Open `https://your-project.vercel.app/engineer` in one tab/device, sign
   in with an engineer account you created in step 1.4. You should land on
   an empty "No locations have been shared yet" dashboard, with a `● live`
   indicator once the Realtime channel connects.
2. On a phone or a second browser, open
   `https://your-project.vercel.app/` and tap **Allow Location**. Grant the
   browser's native permission prompt.
3. Within a second or two, a new row should appear automatically in the
   engineer tab — no refresh needed — with a working **Open in Google
   Maps** link.
4. Confirm access control: open the dashboard URL in an incognito window
   with no session — it should redirect straight to `/engineer/login`.
   Confirm `curl -s https://your-project.vercel.app/api/location` with a
   GET (not POST) returns a 405, and that posting garbage JSON returns a
   400, not a 500.

## How the pieces fit together

- **`app/page.tsx`** — client component. Calls
  `navigator.geolocation.getCurrentPosition` only after an explicit tap, and
  only ever `fetch("/api/location", { method: "POST", ... })` — same
  origin, so this never needs a hardcoded domain.
- **`app/api/location/route.ts`** — validates the payload (finite numbers,
  valid lat/lon range), builds the Google Maps URL, and inserts the row
  using the **service-role** Supabase client (`lib/supabase/admin.ts`),
  which is never imported by any client component.
- **`supabase/schema.sql`** — Row Level Security is **on**. There is no
  "anon insert" policy, so the only way to write a row at all is through
  the server route above (which uses the service-role key and so bypasses
  RLS). Reads are restricted to the `authenticated` role, so the dashboard
  data is invisible to anyone not signed in.
- **`middleware.ts`** — runs on every `/engineer/*` request, checks the
  Supabase session cookie, and redirects unauthenticated requests to
  `/engineer/login` before any page code runs.
- **`app/engineer/page.tsx` + `Dashboard.tsx`** — server component loads
  the initial rows (respecting RLS/session), then a client component opens
  a Supabase Realtime channel for live inserts.

## Limitations / what to double-check yourself

This was written and reviewed carefully, but it was not run or built in a
live Node/npm environment or against a real Supabase project (this
sandbox has no network access to npm or Supabase) — so please run
`npm install && npm run build` locally once before or right after your
first deploy, and work through the "Test it end-to-end" checklist above
against your actual deployment. If `npm run build` surfaces a type or
import error, it's almost certainly a dependency-version mismatch, not a
missing piece — paste the error and it's a quick fix.
