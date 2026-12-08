# Future Focus Academy (FFA)

A full-stack starter application for a Cameroon-focused learning platform. It includes a responsive React dashboard, Express REST API, PostgreSQL/Prisma data model, secure password hashing, JWT authentication, role checks, student registration approval workflow, courses/subjects, learning resources, announcements, timetable events and assignments.

## Requirements
- Node.js 20+
- Docker Desktop (recommended for local PostgreSQL), or a PostgreSQL 15+ database

## Run locally
1. Extract the project and open the `ffa-platform` folder in VS Code.
2. Copy `server/.env.example` to `server/.env` and set a strong `JWT_SECRET`.
3. Start PostgreSQL: `docker compose up -d`
4. Install dependencies from the project root: `npm install`
5. Generate Prisma client: `npm run db:generate`
6. Create tables: `npm run db:migrate -w server`
7. Start the app: `npm run dev`
8. Open `http://localhost:5173`.

The API runs at `http://localhost:4000`. Register a student through the UI. Student registrations are pending until an administrator approves them. To create the first administrator, set `BOOTSTRAP_ADMIN_EMAIL` and `BOOTSTRAP_ADMIN_PASSWORD` in `server/.env`, then run `npm run db:seed -w server`. Remove the bootstrap password after creating the account.

## Implemented in this starter
- Student registration with generated non-reusable ID sequence and pending approval.
- Login, bcrypt password hashing, JWT auth and server-side role middleware.
- Student, teacher and admin dashboard views.
- Admin approval of student registrations.
- Admin CRUD foundation for subjects, courses and announcements.
- Teacher resource upload metadata and assignment creation endpoints.
- Student dashboard API for subjects, announcements, timetable and assignments.
- PostgreSQL schema for learning, assessment, attendance, streaks, points, notifications, payments and audit logs.

## Integrations that need real credentials / approval
- Official Cameroon GCE Board feeds/API: no credentials or official feed URL is assumed. Admins can publish sourced notices and external links.
- Kawlo and other resource providers: add only authorised URLs/files; this starter does not scrape third-party sites.
- AI Tutor: configure an approved AI provider server-side before enabling it.
- Email, SMS, WhatsApp, web push, Zoom/Meet and MTN/Orange Money: require provider accounts, API credentials and webhook verification. Payment endpoints are intentionally not represented as live until configured.

## Security before production
Use HTTPS, a managed PostgreSQL service, secure secrets, rate limiting at the edge, object storage for uploaded files, malware scanning, backups, email verification, password reset tokens, CSRF protections if moving to cookie auth, privacy/retention policies and independent security testing. The starter uses bearer JWTs for local development; do not put secrets in frontend environment variables.
