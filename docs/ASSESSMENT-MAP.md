# Assessment coverage map

| Assessment | Included implementation / evidence |
|---|---|
| 01 Learner and author frontend | Responsive dashboard, catalog, lesson player, quiz, assignment UI, course studio, admin and assistant pages |
| 02 Backend APIs | Express routes for auth, courses, lessons, enrollment, progress, quiz, assignments, grading and certificates |
| 03 Learning data model | PostgreSQL migrations for users, courses, lessons, enrollments, progress, attempts, submissions, certificates |
| 04 Authorization | JWT middleware, role middleware, enrollment checks, course-owner check, server-side grading permissions |
| 05 Python utilities | FastAPI deterministic MCQ grading endpoint; schema validation |
| 06 Learning analytics | FastAPI cohort completion and at-risk rule endpoint |
| 07 Progress engine | Lesson completion persisted; certificate issued only when every lesson is completed |
| 08 Integrations | Local demo adapters/links and notification records; real vendor integrations require credentials |
| 09 Docker environment | Compose for PostgreSQL, Redis, Express API, FastAPI; run Vite UI locally |
| 10 Content governance | Audit event for course creation; GitHub workflow and migration source included |
| 11 CI/CD | GitHub Actions Node build/test and Python test workflow |
| 12 Workflow testing | Auth utility tests and Python analytics/grading tests; extend with DB integration/E2E suite |
| 13 API documentation | Swagger endpoint and Postman collection |
| 14 Deployment | Dockerfiles and production checklist; hosting provider setup is environment-specific |
| 15 Incident simulation | Incident runbook and regression-test guidance |

**Important:** This repository is a complete runnable educational demo foundation, not a claim that every production-grade criterion has been independently verified. Production refresh-token rotation, multi-tenant isolation, signed certificates, vendor webhooks, full agent checkpointing, vector retrieval, object storage, payment sandbox, and Playwright end-to-end coverage are listed as extensions/limitations.
