# Known limitations and production extensions

- Demo accounts and sample content are synthetic.
- JWT demo session has no refresh-token rotation or server-side revocation.
- Frontend stores token in localStorage for local demonstration; production should use secure HttpOnly cookies.
- No tenant model is enabled; add tenant_id to all domain records and enforce row-level scoping before multi-tenant use.
- AI assistant is a deterministic mock boundary. No hosted LLM, embeddings, vector database or agent execution is active by default.
- Redis is provisioned but no BullMQ worker is enabled in this starter.
- Email, calendar, payments, video and object storage are demo adapters/links, not connected vendor integrations.
- Certificates are database records and printable UI, not digitally signed credentials.
- Automated coverage includes focused auth and Python service tests; add database integration, API authorization matrix, Playwright E2E, load and security tests before production.
- Configure provider secrets only on the server; never commit `.env`.
