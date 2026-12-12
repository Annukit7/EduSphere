# Architecture

```mermaid
flowchart LR
  Browser[React + TypeScript UI] -->|JWT REST| API[Express API]
  API --> DB[(PostgreSQL)]
  API -. optional cache/jobs .-> Redis[(Redis)]
  API --> Analytics[FastAPI analytics / grading]
  API --> Assistant[Mock AI adapter]
```

## Ownership
- Express/PostgreSQL owns users, courses, lessons, enrollments, progress, attempts, assignments, submissions, certificates, notifications and audit records.
- FastAPI is stateless: deterministic grading and aggregate analytics from submitted payloads.
- Redis is provisioned for future queue/cache usage; no authoritative business state is stored there.
- Frontend stores a short-lived demo JWT in local storage. For production, prefer secure, HttpOnly, SameSite cookies and refresh-token rotation.

## Trust boundaries
All write operations validate request bodies on the server. Role checks and enrollment/ownership checks run in Express. Never trust client role claims for authorization; the API derives the user from a signed token. The assistant demo does not execute tools or modify records.
