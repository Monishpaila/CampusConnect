# CampusConnect frontend

React + Vite frontend for the Flask/Supabase API in `../backend`.

## Start locally

1. Start the Flask API using the root README instructions.
2. Apply `../backend/supabase_atomic_registrations.sql` in Supabase SQL Editor. It installs the lock-protected registration RPCs, the unique `(event_id, user_id)` index, and the event CRUD grants/RLS policies required by the publishable-key API.
3. Copy `.env.example` to `.env` and set `VITE_API_URL` to the API origin if it is not `http://localhost:5000`.
4. Run `npm install` and `npm run dev` in this folder.

## Existing database contract

A read-only inspection of the configured project confirmed these live columns:

- `events`: `id`, `title`, `capacity`, `organizer_id`, `status`
- `registrations`: `id`, `user_id`, `event_id`, `created_at`

The forms only submit fields that exist in those tables. No authentication is added: use the profile menu to enter the student or organizer UUID already present in the database. The registrations table has no student name/email fields, and the project has no profile endpoint in the existing API; participant rows therefore show UUID and registration time. The app refreshes event and registration data every 12 seconds.

## Atomic registration setup

The SQL file assumes `events.capacity`, `events.status`, and UUID `registrations.user_id`/`event_id`. Its RPC locks the target event row before checking status and capacity, so concurrent registration attempts cannot take the last seat twice. The unique index protects duplicate registrations across callers. The frontend/API is not concurrency-safe until this SQL is successfully applied. If the unique index creation reports existing duplicates, remove/resolve those duplicate rows before rerunning the script.

## Deploy to Vercel

Import this repository into Vercel and use `frontend` as the Root Directory. `vercel.json` sets the install command (`npm ci`), build command (`npm run build`), output directory (`dist`), and SPA fallback. Use Node.js 22 (22.12+) or newer; `.nvmrc` and `package.json` declare the runtime range.

Set this project environment variable for Production and Preview:

```text
VITE_API_URL=https://<your-render-service>.onrender.com
```

Use the exact HTTPS `onrender.com` URL shown on the Render service page, with no trailing path. Vite embeds this variable into the built frontend, so redeploy Vercel after changing it. Do not add Supabase keys to Vercel; only Flask needs them. Flask currently allows cross-origin requests without cookies, which works for Vercel production and preview URLs.
