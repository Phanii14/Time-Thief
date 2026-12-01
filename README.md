# TimeThief

TimeThief helps you record, understand, and improve how you spend your day. It combines a React dashboard with an Express API and Supabase PostgreSQL database.

## Features

- Track activities across ten categories, prevent overlapping entries, and inspect your day in a 24-hour timeline.
- Run persistent timers that survive page reloads.
- Review dashboards, analytics, goals, streaks, and personalized time-use insights.
- Manage profile preferences, timezone, theme, and password.

## Technology

| Area | Stack |
| --- | --- |
| Frontend | React, Vite, Tailwind CSS, React Router, Recharts |
| Backend | Node.js, Express |
| Database | Supabase PostgreSQL |
| Authentication | TimeThief API, scrypt password hashes, signed JWT sessions |

## How authentication works

TimeThief handles email/password registration and login in the Express API. Passwords are hashed with Node.js scrypt; the API issues signed, seven-day bearer tokens. Supabase is used as the database, not as the authentication provider. The frontend does not need Supabase keys.

Registration does not send confirmation emails, so email addresses are **not verified**. There is no email-based password recovery; a signed-in user can change their password in Settings.

## Set up locally

Requirements: Node.js 20 or later and a Supabase project.

### 1. Set up the database

For a new database, open Supabase **SQL Editor**, run [`database/schema.sql`](database/schema.sql), then copy the project URL and secret key from **Project Settings → API Keys**.

If your database already has the previous Supabase-Auth schema, run [`database/migrate-to-app-auth.sql`](database/migrate-to-app-auth.sql) once instead. **This migration clears TimeThief profiles, activities, goals, and timers.** Existing Supabase Auth accounts and passwords are not transferred. Do not run it if you need to keep those records.

If you already ran an earlier copy of the migration and registration returns `permission denied for table app_users`, run these grants in SQL Editor:

```sql
GRANT USAGE ON SCHEMA public TO service_role;
GRANT SELECT, INSERT, UPDATE, DELETE
  ON public.app_users, public.profiles, public.activities, public.goals, public.timer_sessions
  TO service_role;
```

### 2. Configure the backend

Create `server/.env` from [`server/.env.example`](server/.env.example):

```env
PORT=5000
NODE_ENV=development
CLIENT_URL=http://localhost:5173
SUPABASE_URL=https://your-project-id.supabase.co
SUPABASE_SECRET_KEY=sb_secret_your_key_here
AUTH_JWT_SECRET=your-generated-random-secret
```

Generate a unique JWT secret in PowerShell:

```powershell
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

Use the output as `AUTH_JWT_SECRET`. Keep both it and `SUPABASE_SECRET_KEY` private and only in `server/.env`. Never put either in frontend code or `client/.env`.

### 3. Configure the frontend

Create `client/.env` from [`client/.env.example`](client/.env.example):

```env
VITE_API_URL=http://localhost:5000/api
```

### 4. Install and start

In one PowerShell terminal:

```powershell
Set-Location server
npm install
npm run dev
```

In a second terminal:

```powershell
Set-Location client
npm install
npm run dev
```

Open [http://localhost:5173](http://localhost:5173). Restart the backend after changing `server/.env`.

## API overview

`POST /api/auth/register` and `POST /api/auth/login` are public. All other API routes except `GET /api/health` require:

```http
Authorization: Bearer <timethief_access_token>
```

| Method | Route | Purpose |
| --- | --- | --- |
| `GET` | `/api/health` | Check API and configuration status |
| `POST` | `/api/auth/register` | Register and create a session |
| `POST` | `/api/auth/login` | Sign in and create a session |
| `GET` | `/api/auth/me` | Validate the current session |
| `PUT` | `/api/auth/password` | Change the signed-in user's password |
| `GET`, `POST`, `PUT`, `DELETE` | `/api/activities` | Manage activities |
| `GET`, `POST`, `PUT`, `DELETE` | `/api/goals` | Manage goals |
| `GET`, `POST` | `/api/timers` | Manage timer sessions |
| `GET` | `/api/analytics/*` | Read dashboard and analytics reports |
| `GET`, `PUT` | `/api/profile` | Read or update profile preferences |

## Database tables

The schema in [`database/schema.sql`](database/schema.sql) creates:

- `app_users` — email and password hash.
- `profiles` — name, timezone, daily target, and theme.
- `activities` — recorded time entries.
- `goals` — daily and weekly targets or limits.
- `timer_sessions` — persistent stopwatch state.

The backend uses the server-only Supabase secret key. Keep RLS enabled, do not expose that key, and retain user-ID filters in API database queries.

## Tests

Run the backend tests with:

```powershell
Set-Location server
npm test
```

Build the frontend with:

```powershell
Set-Location client
npm run build
```
