
## Backend setup

The account backend uses Netlify/Vercel serverless functions, Neon PostgreSQL and Neon Realtime.
Realtime syncs authenticated profile changes across open devices; AI Tutor routes are separate.

1. Link the project with Neon CLI and run `neon deploy` to enable Postgres and Realtime.
2. Keep the generated `DATABASE_URL`, `NEON_REALTIME_URL`, and `NEON_REALTIME_SECRET` in the ignored local `.env`. The database URL and Realtime secret are server-only; only the Realtime URL is public.
3. Configure `GOOGLE_CLIENT_ID` for server verification and `VITE_GOOGLE_CLIENT_ID` for the Google sign-in button.
4. Apply the schema with `npm run db:migrate`, then start the app with `npm run dev`. The migration creates account, XP reward and leaderboard data.
5. On Netlify/Vercel, set `DATABASE_URL` and `NEON_REALTIME_SECRET` for server functions. Set `NEON_REALTIME_URL` for both functions and builds so Vite can expose the public URL to the browser; set it again after changing the Neon branch. Redeploy after changing variables.

The backend stores accounts, secure sessions, onboarding/profile data and cumulative XP/streak used by
the live leaderboard. Passwords are hashed server-side with scrypt; session tokens are stored as hashes
and sent in HttpOnly cookies. Existing browser-only accounts are not migrated and must register again.
Lesson progress and detailed test attempts remain in browser storage. XP reward events are idempotent
and limited to 3,000 XP per Tashkent day; test percentages are still submitted by the client, so scores
are not tamper-proof until test questions and answers are validated by the server.

Email verification and password recovery are still required before public launch. Billing/subscription
management and admin tools are separate follow-up work. Do not assign an `admin` role through client
requests.

Realtime subscriptions are authorized on the server from the HttpOnly session cookie. The browser
receives only a short-lived sealed query and the public `NEON_REALTIME_URL`; never expose
`NEON_REALTIME_SECRET` to the frontend.
