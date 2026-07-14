# Mentor-Mentee Management System — Backend

Express + PostgreSQL + JWT backend. Frontend (React/Vite) comes next.

## Stack
- Node.js + Express
- PostgreSQL (raw SQL via `pg`, no ORM)
- JWT auth, bcrypt password hashing
- Role-based access: `admin`, `mentor`, `student`

## Local setup

```bash
cd backend
npm install
cp .env.example .env    # fill in DATABASE_URL and JWT_SECRET
npm run migrate         # creates all tables
npm run dev              # starts on http://localhost:5000
```

You'll need a local PostgreSQL instance, or point `DATABASE_URL` at a free
Render/Neon/Supabase Postgres instance even for local dev.

## Folder structure

```
backend/
  config/db.js              # pg Pool setup
  controllers/               # business logic per feature
  middleware/                 # authenticate, authorize, ownership check
  routes/                     # Express routers
  migrations/                 # SQL schema, run with npm run migrate
  utils/jwt.js
  server.js
```

## Core features implemented

1. **Auth** — register/login, JWT, bcrypt. Roles: admin, mentor, student.
2. **Student profile** — includes parent/guardian/emergency contact info.
   Mentor/admin write access only; read access gated to assigned mentor,
   admin, or the student themself.
3. **Semester records** — SGPA/CGPA/attendance/backlogs per semester,
   subject-wise marks table ready for use.
4. **Analytics**
   - `/api/students/:id/analytics` — per-student SGPA trend, avg attendance,
     backlog count.
   - `/api/mentors/:id/cohort-analytics` — cohort average CGPA, at-risk count
     across all mentees.
5. **Wellbeing logs** — mood/stress/sleep check-ins, private by default.
6. **Mentor notes** — decision log with `none/watch/at_risk` flagging and
   follow-up dates.
7. **Meeting logs** — every mentor-student interaction timestamped, with
   mode, duration, summary, next action.
8. **Parent contact logs** — separate audit trail for parent/guardian
   communication.
9. **Coverage dashboard** — `/api/mentors/:id/coverage` — shows every mentee
   sorted by longest-since-contact, flags who's overdue based on a
   per-student check-in cadence. This is the "make the mentor take their
   role seriously" feature.
10. **Alerts feed** — `/api/mentors/:id/alerts` — unresolved at-risk flags +
    overdue follow-ups in one place.

## Ownership / access control

`middleware/ownershipMiddleware.js` enforces that a mentor can only touch
data for students actually assigned to them (`mentor_student` table), and a
student can only see their own data. Admins bypass this. This matters for
the sensitive tables — parent/guardian info and wellbeing logs.

## Deployment (matches your usual pattern)

**Backend → Render**
1. Push this folder to GitHub.
2. New Web Service on Render, connect the repo, root directory `backend`.
3. Build command: `npm install`. Start command: `npm start`.
4. Add env vars: `DATABASE_URL` (use Render's managed Postgres — free tier
   works), `JWT_SECRET`, `FRONTEND_URL`, `NODE_ENV=production`.
5. After first deploy, run migrations once via Render's shell:
   `npm run migrate`.

**Frontend → Vercel** (once built)
- Point `VITE_API_URL` at your Render backend URL.
- Auto-deploy from GitHub same as NITTE Connect / DevLens.

## Next steps
- [ ] React frontend: login, mentor dashboard (coverage + alerts + cohort
      analytics), student detail view with tabs (profile, semesters,
      wellbeing, notes, meetings)
- [ ] Seed script with dummy mentor/students for demoing
- [ ] Charts for semester trends (Recharts, like your Blackcoffer dashboard)
- [ ] Optional: email/SMS reminder when a mentee crosses the overdue
      threshold (cron job on Render or a scheduled GitHub Action)
