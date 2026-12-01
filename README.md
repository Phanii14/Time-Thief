# TimeThief — Personal Time Intelligence Platform

> **"Your 24 hours. Where did they go?"**

TimeThief is a full-stack productivity and time intelligence SaaS application built with **React**, **Tailwind CSS**, **Recharts**, **Node.js / Express**, and **Supabase PostgreSQL**.

---

## Problem Statement

Most people know how many hours they *planned* to work, yet feel like their day vanished without clear results. Standard to-do lists track tasks, not the full 24-hour budget. TimeThief accounts for every hour—productive deep work, personal recovery, leisure leaks, and untracked gaps—and exposes data-driven patterns showing where your day disappears.

---

## Key Features

- **Landing Page & SaaS UI**: Dark charcoal interface with violet accents, responsive layout, Lucide icons, and interactive Recharts visualizations.
- **Application Authentication**: The Express API handles email/password signup and login, hashes passwords with scrypt, and signs expiring sessions. No confirmation emails are sent. Supabase is used only as the PostgreSQL database.
- **Daily Command Center (Dashboard)**: Real-time summary cards for total tracked hours, productive hours, unproductive hours, personal & leisure hours, remaining unallocated time, daily productivity %, active timer, today's timeline, weekly trend, and category distribution.
- **Activity Tracker**: Log, edit, filter, search, and delete activities across 10 default categories (`Studying`, `Work`, `Exercise`, `Sleep`, `Social Media`, `Entertainment`, `Travel`, `Eating`, `Personal`, `Other`) with classification (`productive`, `personal`, `leisure`) and server-side overlap prevention.
- **Live Stopwatch Timer**: Start, pause, resume, stop (auto-saves to `activities`), and cancel timers. Persisted in `timer_sessions` so page reloads never lose progress, with a database unique index preventing concurrent timers.
- **The 24-Hour Breakdown**: Reconciles Sleep, Studying & Work, Exercise, Entertainment, Social Media, Other Activities, and Untracked Time to an exact 24.00-hour donut chart and continuous 24-hour visual timeline without double-counting overlaps.
- **Time Analytics**: Interactive filters for Today, Last 7 days, Last 30 days, and Custom date ranges, plus customizable "time wasted" category tracking.
- **The Time Thief Detector**: Generates personalized weekly reports strictly from recorded database records (Social Media hours, week-over-week Entertainment/Studying shifts, most productive day, average untracked hours, and peak distraction hour window).
- **Goals & Daily Streaks**: Create daily/weekly minimum targets or maximum cap limits with live completion percentages and consecutive streaks.
- **Profile & Settings**: Update full name, preferred IANA timezone, daily productive target hours, UI theme (`dark`, `midnight`, `violet`), change password, and log out.

---

## Technology Stack

| Layer | Technology |
| --- | --- |
| Frontend | React 18, JavaScript, Vite, Tailwind CSS, React Router v6, Recharts, Lucide React |
| Backend | Node.js, Express.js, Helmet, CORS, dotenv |
| Database & Auth | Supabase PostgreSQL, application-managed password auth and JWT sessions |
| Testing | Node.js built-in test runner (`node --test`) |

---

## Architecture Overview

```text
React Frontend (Vite)
        │
        │  Authorization: Bearer <TimeThief Access Token>
        ▼
Express.js REST API (server/)
        │  1. authMiddleware verifies the app-issued JWT
        │  2. Derives req.user.id strictly from verified token
        │  3. Uses the server-only Supabase secret key and scopes every query by user ID
        ▼
Supabase PostgreSQL
        │  App data and password hashes; service key stays on the server
```

---

## Project Structure

```text
timethief/
  client/
    src/
      components/       # ActivityModal, ChartTooltip, LiveTimerWidget, ProtectedRoute, StatCard
      context/          # AuthContext, TimerContext, ToastContext
      layouts/          # DashboardLayout (responsive sidebar + mobile header)
      pages/            # Landing, Auth, Dashboard, Tracker, Breakdown24h, Analytics, TimeThief, Goals, Settings
      services/         # apiClient.js
      utils/            # constants.js, formatters.js
      App.jsx
      main.jsx
  server/
    config/             # constants.js, env.js, supabase.js
    controllers/        # authController, activityController, analyticsController, goalController, profileController, timerController
    middleware/         # authMiddleware.js, errorMiddleware.js
    models/             # activityModel, goalModel, profileModel, timerModel
    routes/             # authRoutes, activityRoutes, analyticsRoutes, goalRoutes, profileRoutes, timerRoutes
    services/           # authService.js, analyticsService.js, goalService.js
    tests/              # analytics.test.js, api.test.js
    utils/              # timeUtils.js, validators.js
    app.js
    server.js
  database/
    schema.sql          # Tables, constraints, indexes, triggers, and RLS settings
    migrate-to-app-auth.sql # One-time reset from Supabase Auth to application auth
  .env.example
  README.md
```

---

## Database Structure

Defined in [`database/schema.sql`](database/schema.sql):

1. **`app_users`** (`id` PK, unique email, scrypt password hash, `created_at`)
2. **`profiles`** (`id` PK -> `app_users`, `full_name`, `timezone`, `daily_target_hours`, `theme_preference`, `created_at`, `updated_at`)
3. **`activities`** (`id` PK, `user_id` FK -> `app_users`, `title`, `category`, `activity_type`, `description`, `start_time`, `end_time`, `duration_seconds`, `created_at`)
4. **`goals`** (`id` PK, `user_id` FK -> `app_users`, `title`, `category`, `goal_type`, `target_duration_seconds`, `frequency`, `created_at`)
5. **`timer_sessions`** (`id` PK, `user_id` FK -> `app_users`, `activity_title`, `category`, `activity_type`, `started_at`, `last_resumed_at`, `ended_at`, `accumulated_seconds`, `status`, `created_at`)

---

## REST API Documentation

`POST /api/auth/register` and `POST /api/auth/login` are public. Other API endpoints (except `/api/health`) require `Authorization: Bearer <timethief_access_token>`.

| Method | Endpoint | Description |
| --- | --- | --- |
| `GET` | `/api/health` | Health check and database/auth configuration status |
| `POST` | `/api/auth/register` | Create an account and return a session (no email confirmation) |
| `POST` | `/api/auth/login` | Verify email/password and return a session |
| `GET` | `/api/auth/me` | Validate the current session |
| `PUT` | `/api/auth/password` | Change the authenticated user's password |
| `GET` | `/api/activities` | List user's activities (`start`, `end`, `category`, `limit`) |
| `POST` | `/api/activities` | Create activity (validates range & rejects overlaps with `409`) |
| `PUT` | `/api/activities/:id` | Update activity (rejects overlaps with `409`) |
| `DELETE` | `/api/activities/:id` | Delete user's activity |
| `GET` | `/api/timers/active` | Get currently running or paused timer with live elapsed seconds |
| `POST` | `/api/timers/start` | Start a new stopwatch session (`409` if one is active) |
| `POST` | `/api/timers/pause` | Pause active timer and persist `accumulated_seconds` |
| `POST` | `/api/timers/resume` | Resume paused timer |
| `POST` | `/api/timers/stop` | Stop active timer and auto-save activity record |
| `POST` | `/api/timers/cancel` | Discard active timer without saving |
| `GET` | `/api/goals` | List goals enriched with live progress & streaks |
| `POST` | `/api/goals` | Create a daily or weekly goal |
| `PUT` | `/api/goals/:id` | Update goal |
| `DELETE` | `/api/goals/:id` | Delete goal |
| `GET` | `/api/analytics/dashboard` | Today's summary, 7-day chart series, timeline, recent activities, active timer |
| `GET` | `/api/analytics/breakdown-24h` | 24-hour bucket reconciliation & continuous timeline for `?date=YYYY-MM-DD` |
| `GET` | `/api/analytics/summary` | Analytics for `?range=today|7d|30d|custom` |
| `GET` | `/api/analytics/time-thief` | Personalized Time Thief weekly report & comparisons |
| `GET` | `/api/profile` | Fetch authenticated user's profile |
| `PUT` | `/api/profile` | Update name, timezone, daily target hours, or theme |

---

## Installation & Local Setup

### 1. Set Up Supabase Project & Schema
1. Create a project at [supabase.com](https://supabase.com).
2. Open **SQL Editor**, paste the contents of `database/schema.sql`, and click **Run**.
3. Under **Project Settings -> API Keys**, copy the **Project URL** and **Secret key**. The secret key is used only by the backend.

If you already initialized the previous Supabase-Auth schema, the one-time [`database/migrate-to-app-auth.sql`](database/migrate-to-app-auth.sql) migration clears existing TimeThief data and old account links. Run it only if you are okay starting fresh; old Supabase Auth accounts and passwords are not transferred.

Email addresses are not verified and no password-reset emails are sent. Users can change their password while signed in.

### 2. Configure Environment Variables
Create `server/.env` from `server/.env.example`:
```env
PORT=5000
NODE_ENV=development
CLIENT_URL=http://localhost:5173
SUPABASE_URL=https://your-project-id.supabase.co
SUPABASE_SECRET_KEY=sb_secret_your_key_here
AUTH_JWT_SECRET=<generate-a-random-secret-at-least-32-characters-long>
```

Generate the JWT secret with Node.js:
```bash
node -e "console.log(require('crypto').randomBytes(32).toString('base64url'))"
```

Create `client/.env` from `client/.env.example`:
```env
VITE_API_URL=http://localhost:5000/api
```

> **Security Note:** Never put `SUPABASE_SECRET_KEY` or `AUTH_JWT_SECRET` in `client/.env` or any frontend file.

### 3. Install Dependencies & Run Locally
```bash
# Terminal 1 — Backend
cd server
npm install
npm run dev

# Terminal 2 — Frontend
cd client
npm install
npm run dev
```

Open `http://localhost:5173` in your browser.

### 4. Run Backend Tests
```bash
cd server
npm test
```

---

## Screenshots

- **Landing Page**: Hero section, 24h reconciliation preview, and feature overview.
- **Dashboard**: 6 KPI summary cards, live stopwatch, weekly stacked bar chart, and category donut.
- **24-Hour Breakdown**: Continuous 00:00–24:00 visual timeline + reconciliation table.
- **Time Thief Detector**: Personalized weekly insights and week-over-week comparison chart.

---

## Future Improvements

- CSV / JSON time-log export and calendar `.ics` import.
- Pomodoro interval mode inside the Live Timer.
- Weekly email digest automation via Supabase Edge Functions.
#   T i m e - T h i e f  
 