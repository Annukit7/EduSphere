# EduSphere — Learning Management Platform

A runnable educational LMS starter built to cover the supplied EduSphere assessment brief: learner, instructor, course author, assessor and administrator roles; course catalogue and hierarchy; enrollment; lesson progress; quizzes/attempts; assignment submission and grading; certificates; notifications; analytics; AI assistant boundary; API docs; tests; Docker and CI.

## Quick start (Mac / Linux)

Requirements: Node.js 20+, npm, Docker Desktop.

```bash
cp .env.example .env
docker compose up -d postgres redis
npm install
npm run seed
npm run dev
```

Open **http://localhost:5173**. API: http://localhost:4000/api/health. Swagger/OpenAPI: http://localhost:4000/api/docs. Python analytics: http://localhost:8000/docs.

### Demo accounts

All demo accounts use password `Demo@12345`:
- Admin: `admin@edusphere.demo`
- Instructor / author: `instructor@edusphere.demo`
- Assessor: `assessor@edusphere.demo`
- Learner: `learner@edusphere.demo`

Use the Sign in screen. Sign up creates a learner account. For role demonstrations, use the seeded role accounts.

## Useful commands

```bash
npm run dev:api
npm run dev:web
npm run test
npm run build
npm run seed
docker compose down
```

If port 5432 is already in use, stop the other local PostgreSQL instance or change the host port in `docker-compose.yml`. Do not expose the database publicly.

## Main modules

- `/dashboard` — role-aware overview
- `/courses` — catalog, course details and enrollment
- `/learning` — lessons and progress
- `/assessments` — MCQ quiz and attempts
- `/assignments` — learner submissions and assessor grading
- `/certificates` — eligible learner certificates
- `/instructor` — course authoring and lesson management
- `/admin` — users, course governance, reporting and audit view
- `/notifications` — in-app notifications
- `/assistant` — grounded demo assistant with mock provider fallback

The UI uses separate pages/sections with navigation. API authorization is enforced server-side; frontend hiding is not the security boundary.

## Architecture

- `apps/web`: React + TypeScript + Vite + Tailwind CSS.
- `apps/api`: Express REST API, JWT auth, PostgreSQL (`pg`), role/resource authorization, migrations, seed.
- `services/analytics`: FastAPI + Pydantic analytics and deterministic grading utilities.
- PostgreSQL is the system of record. Redis is provisioned for the queue/cache extension; this local starter does not claim a production worker integration.
- AI is disabled by default and uses a deterministic mock response when enabled. Configure a server-side provider key only if you intentionally add a real provider. Core LMS flows do not depend on AI.

## Honest integration notes

Video playback uses sample public media metadata / links; object storage, email/calendar, and payment integrations are sandbox/demo adapters, not production vendor connections. Certificates are generated as in-app records (download-ready printable page), not cryptographically signed credentials. Analytics uses synthetic seed data. These boundaries are explicit so a demo is not misrepresented as a live external integration.

## Security and production checklist

Before real deployment: rotate JWT secret; use managed PostgreSQL with private networking and backups; configure HTTPS/reverse proxy; add rate limiting/WAF; configure email/storage/video/payment providers; set CORS to the deployed frontend; add refresh-token rotation and session revocation; add tenant isolation if multi-tenant; review privacy/legal obligations; run security scans and end-to-end tests.

## Assessment evidence

See `docs/ASSESSMENT-MAP.md`, `docs/ARCHITECTURE.md`, `docs/INCIDENT-RUNBOOK.md`, `docs/DEMO-SCRIPT.md`, `docs/KNOWN-LIMITATIONS.md`. API collection: `docs/edusphere.postman_collection.json`.
