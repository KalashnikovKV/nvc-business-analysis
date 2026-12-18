# Appendix 6. Criteria checklists

The full checklists with evidence for every item are kept in the repositories next to each criterion. Tables A.6.1–A.6.7 give the main items of the seven criteria, and Table A.6.8 the non-functional requirements. Status: Met, Partly, Not done.

Table A.6.1. Back-end (`neuralVideoCartography/docs/backend.md`)

| Requirement | Status | Evidence |
|-------------|--------|----------|
| Modern framework, database, ORM, layered architecture | Met | FastAPI; PostgreSQL 17; SQLAlchemy 2.0; `api` → `domain` → `repositories` |
| Global error handling, structured logging | Met | Domain errors mapped in one place; JSON logs with request or job id |
| Tests with coverage ≥ 70 % | Met | 304 tests, 88 %; the integration tests on real PostgreSQL, Redis and RabbitMQ |
| No vulnerable packages, secrets outside the repository | Met | `pip-audit` in CI; secrets in `.env` and Key Vault |
| Deployed and reachable from outside | Met | Azure VM with HTTPS |
| Asynchronous communication, caching, monitoring, alerting | Met | RabbitMQ; Redis; Prometheus and Grafana; nine alert rules with tests (they reach no one until a Telegram bot is set) |
| Log management, request tracing, quality gates | Partly | JSON logs without a central store; request id not passed to the worker; no SonarQube |
| Minimum items met | 19 of 19 | Maximum: 4 met, 5 partly |

Table A.6.2. Front-end (`nvc-walk/docs/frontend.md`)

| Requirement | Status | Evidence |
|-------------|--------|----------|
| SPA, routing, structure, typed centralised API | Met | React 18, six lazy routes, types generated from OpenAPI |
| Error handling, loading states, 401/403/404/500 | Met | One error component with a way out; skeletons and button spinners |
| Controlled form with validation, list with filter | Met | Add a capture file: type, size, parts, consent; status filter |
| Responsive layout, ESLint and Prettier, logging | Met | Breakpoints from 520 px; both linters in CI |
| Unit and integration tests | Met | 212 tests and 3 browser end-to-end tests, 100 % coverage |
| Lazy loading, layered architecture, code splitting | Met | Six layers checked by ESLint; first bundle 285 KB |
| Own component kit, 3D visualisation, themes, accessibility | Met | Nine components; physics walk; system theme; `jsx-a11y` |
| Lighthouse report | Met | Live site: performance 96–100 on a phone and 100 on a computer; accessibility and SEO 100 |
| Web Workers, animations, micro frontends | Not done | Not needed by the scenarios |
| Minimum items met | 22 of 22 | Maximum: 3 directions met |

Table A.6.3. Refined UX (`neuralVideoCartography/docs/ux/NVC-Maps-UX-Specification.pdf`)

| Requirement | Status | Evidence |
|-------------|--------|----------|
| 2–3 key scenarios with alternative flows and errors | Met | Three scenarios, 26 alternative flows |
| Navigation scheme, visual style, component library | Met | Sections 4–7 of the specification |
| Key screens with errors and validation; empty, loading and error states | Met | 24 screens, eight annotated |
| Interactive prototype, UX decisions with reasons | Met | Clickable PDF; section 10 |
| Accessibility checklist | Met | Section 13 |
| User research and personas | Partly | 40 reviews and 9 developer threads, two personas; no interviews |
| Usability testing with metrics | Not done | Plan with tasks, hypotheses and metrics |

Table A.6.4. Database (`neuralVideoCartography/docs/database.md`)

| Requirement | Status | Evidence |
|-------------|--------|----------|
| Data dictionary, logical schema, DDL | Met | Generated from the database; `db/schema.sql` checked by a test |
| 3NF, keys, constraints, enough tables and relation types | Met | 16 tables; one-to-many, one-to-one, many-to-many |
| Migrations in Git, test and reference data | Met | Seven Alembic migrations; demo and reference seeds |
| Roles, no superuser, permissions kept up to date | Met | Three roles; a test compares privileges with a matrix |
| Indexes, triggers, functions, views, masking | Met | Status trigger, retention and erasure functions, masked views |
| Several DBMS types, data layers | Not needed | One transactional store; no analytics |
| Items met | 22 of 22 applicable | |

Table A.6.5. CI/CD (`neuralVideoCartography/docs/ci-cd.md`)

| Requirement | Status | Evidence |
|-------------|--------|----------|
| Pipeline documentation, at least three stages, lint, build, tests | Met | Three workflows with 6, 4 and 5 jobs |
| Runs on push, pull request and by hand; dependency caching; artifacts | Met | GitHub Actions |
| Pipeline fails on errors; deployment cancelled on a failed build | Met | Coverage and audit gates; `server.sh` checks CI of the commit |
| Health check after deploy; no secrets in code or YAML; static analysis | Met | `/api/health`; Key Vault; `pip-audit`, `npm audit` |
| Format check in every repository | Met | `ruff format --check` in the backend, `prettier --check` in the web client and the phone app |
| Rollback, automatic migrations, Compose, monitoring, infrastructure as code | Met | `server.sh rollback`; `migrate` service; Bicep |
| Blue/green, canary, zero downtime, Kubernetes, branch protection | Not done | One VM; free GitHub plan |

Table A.6.6. Cloud (`neuralVideoCartography/docs/cloud.md`)

| Requirement | Status | Evidence |
|-------------|--------|----------|
| Deployed to a cloud platform with a public address | Met | Azure VM, HTTPS |
| Managed services, secrets in a cloud vault | Met | Key Vault, Blob Storage, managed identity |
| Infrastructure as code, reproducibility | Met | `main.bicep`, `cloud-init.yaml`, `server.sh` |
| Restarts, fault-tolerance test, least privilege, cost control | Met | Restart policies and health checks; worker stop test; three role assignments |
| Reachable during the whole evaluation | Met | The VM stays on for each review period, the last one until 23 December 2026, and is switched off between them |
| Cloud-native monitoring | Partly | Prometheus and Grafana on the VM, not Azure Monitor |
| Screenshots of the resources | Not done | Not kept: the resources are code in `deploy/azure/main.bicep` and are listed in `docs/cloud.md` |

Table A.6.7. API documentation (`neuralVideoCartography/docs/api/README.md`)

| Requirement | Status | Evidence |
|-------------|--------|----------|
| Reference with parameters, examples, status codes and errors | Met | `reference/endpoints.md` and `openapi.json` (OpenAPI 3.1) |
| Validated specification, getting started, integration tutorials | Met | Redocly in CI; guides for the phone and the browser |
| Architecture, sequences, cross-service contract | Met | `architecture.md` |
| Rate limits, authentication, error taxonomy, idempotency, versioning | Met | `concepts/` |
| Linting and drift test | Met | Redocly; pytest compares the document with the code |
| Pagination, auto-generated examples, sandbox | Partly | No pagination in the API; error examples generated, model examples written |
| Contract testing, mock server | Not done | The real stack runs locally with one command |

The non-functional requirements of Table A.3.2 and how they were met are given in Table A.6.8.

Table A.6.8. Non-functional requirements and results

| Requirement | Target | Result | Status |
|-------------|--------|--------|--------|
| NFR-1. Build time | ≤ 10 min | A reference build takes 10–15 s | Met |
| NFR-2. Opening the viewer | ≤ 10 s on 50 Mbit/s | The walk screen loads 2.2 MB, under half a second at 50 Mbit/s; not timed end to end | Partly |
| NFR-3. File sizes | ≤ 25 MB and ≤ 8 MB | S1: 270 KB and 47 KB | Met |
| NFR-4. Repeatability | ≤ 15 % difference | Repeated builds give identical metrics | Met |
| NFR-5. Access to jobs | Only the owner | A job of another owner answers 404; integration tests check every route | Met |
| NFR-6. Link lifetime | Once, ≤ 10 min | The team's one-time link works once for 10 min; the sign-in code lives 2 min; there are no file links | Met |
| NFR-7. Secrets | None in the image or repository | Secrets in Key Vault; a scan of the git history of all repositories found none | Met |
| NFR-8. Uptime | ≥ 99 % a month | The VM runs only for reviews and demonstrations (section 4.3) | Not done |
| NFR-9. Web accessibility | WCAG 2.1 AA | 17 of 18 checklist items met; no external audit | Partly |
| NFR-10. Phone usability | Targets ≥ 44 pt; reasons ≤ 120 characters | Every button ≥ 44 pt; the longest reason has 85 characters | Met |
