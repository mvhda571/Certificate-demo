# 📜 Certificate

Exam preparation platform for students in Uzbekistan, in Uzbek, Russian and English.

**[Live demo](https://certificate-demoo.netlify.app)**

## Features

- Lessons, timed mock exams, flashcards and a mistakes notebook
- Email and Google sign-in, XP, streaks and a realtime leaderboard
- AI Tutor with web search, retrieval from study notes, image and voice questions, and a daily limit
- Admin panel with analytics and a feedback inbox

**Stack:** React 19, Vite, Zustand, i18next, Tailwind CSS, Netlify Functions, Neon PostgreSQL, Upstash Redis, Groq API

## Run locally

```bash
npm install
cp .env.example .env   # fill in the values
npm run db:migrate
npm run dev
npm test
```

## Backend setup

The account backend uses Netlify/Vercel serverless functions, Neon PostgreSQL and Neon Realtime.
Realtime syncs authenticated profile changes across open devices; AI Tutor routes are separate.

1. Link the project with Neon CLI and run `neon deploy` to enable Postgres and Realtime.
2. Keep the generated `DATABASE_URL`, optional direct `DATABASE_URL_UNPOOLED`, `NEON_REALTIME_URL`, and `NEON_REALTIME_SECRET` in the ignored local `.env`. The migration script prefers the direct URL; the app can use the pooled URL. Database URLs and the Realtime secret are server-only; only the Realtime URL is public.
3. Configure `GOOGLE_CLIENT_ID` for server verification and `VITE_GOOGLE_CLIENT_ID` for the Google sign-in button.
4. Apply the schema with `npm run db:migrate`, then start the app with `npm run dev`. The migrations create account, XP reward, leaderboard, admin activity, feedback and session analytics data.
5. On Netlify/Vercel, set `DATABASE_URL` and `NEON_REALTIME_SECRET` for server functions. Set `NEON_REALTIME_URL` for both functions and builds so Vite can expose the public URL to the browser; set it again after changing the Neon branch. Redeploy after changing variables.

The backend stores accounts, secure sessions, onboarding/profile data and cumulative XP/streak used by
the live leaderboard. Passwords are hashed server-side with scrypt; session tokens are stored as hashes
and sent in HttpOnly cookies. Existing browser-only accounts are not migrated and must register again.
Signed-in users, including administrators, can update their own display name and change a local password
from Profile settings; changing a password requires the current password and ends other sessions.
Google-only accounts without a local password must manage their password with Google.
Lesson progress and detailed test attempts remain in browser storage. Lesson completion events now
include a server timestamp and the submitted subject/topic label for the admin activity view; they show
the completion action, not proof that the material was fully studied. Existing browser-only progress is
not backfilled. XP reward events are idempotent and limited to 3,000 XP per Tashkent day; test
percentages are still submitted by the client, so scores are not tamper-proof until test questions and
answers are validated by the server.

The admin API checks the signed-in user's database role on every request; hiding the admin link in the
frontend is not the security boundary. To grant the first administrator, register and sign in with the
intended account, then run this in Neon SQL Editor after applying migrations (replace the example email):

```sql
UPDATE app_users
SET role = 'admin'
WHERE email = lower('you@example.com');

SELECT email, role
FROM app_users
WHERE email = lower('you@example.com');
```

Never add a client-side role editor or grant admin access based on a browser-supplied value. The panel
shows account summaries, optional user-entered city, target grade, XP/streak, recent sign-in sessions,
recorded lesson completions, database size, daily/weekly/monthly activity charts and an admin-only
feedback inbox. Netlify's trusted request context supplies only a coarse country code at sign-in; the
raw IP is not stored for analytics, and local development may not have country metadata. Sign-outs
are recorded only when the user explicitly logs out; closing a tab is not treated as a sign-out.
Authenticated app visits are counted once per session per Tashkent day. Sessions older than
13 months are pruned when a new login is created, preserving enough data for the 12-month chart.
Per-account AI quota usage is read from Upstash Redis; without Redis the shared usage cannot be
reported accurately across serverless instances. City is not collected from IP or GPS. Feedback is
visible to administrators and limited to five submissions per account per 15 minutes. Email
verification and password recovery are still required before public launch.

Realtime subscriptions are authorized on the server from the HttpOnly session cookie. The browser
receives only a short-lived sealed query and the public `NEON_REALTIME_URL`; never expose
`NEON_REALTIME_SECRET` to the frontend.
