# Implementation Plan: Sprint 3 User Access and Monitoring

**Feature ID**: `002-user-access-monitoring` | **Git branch**: `main` | **Updated**: 2026-11-20 | **Spec**: [Sprint 3 specification](spec.md)

## Summary

Connect the real application to the initialized Sprint 2 MongoDB database. Use Keycloak for registration, sign-in and role promotion. Provision one local profile per authenticated subject and deliver persistent personal monitoring CRUD for entrepreneurs through the web interface and REST API. Run the local deployment through the coordination Makefile and a single `docker-compose.yaml`.

## Technical Context

| Area | Sprint 3 design |
| --- | --- |
| Languages and platform | Existing Go 1.26.11 backend and React/Vite/TypeScript frontend on Node 24.11.1 with npm 11.19.1. Modern browsers, GNU Make, Docker Engine and Docker Compose. |
| Dependencies | Echo, official MongoDB Go driver, Keycloak, a maintained Go JWT verifier, Keycloak browser adapter, Swaggo and an OpenAPI validator. Pin resolved dependencies, tool versions and service images during implementation and verify them in the local deployment and CI. |
| Storage | Existing MongoDB 7.0.48 service, data volume, validators and indexes. Keycloak uses a separate persistent PostgreSQL service. The API uses a database account limited to the application collections and operations it needs. |
| Tests | Go unit and container integration tests, browser flow validation, frontend lint and build, generated OpenAPI validation with contract drift checks, and retained Sprint 2 database regression checks. |
| Performance and scale | One local academic workspace with small demonstration data. Use bounded dependency calls and indexed ownership queries. Demonstrate registration and first sign-in in under five minutes per SC-001. |
| Scope | Deliver initial role controls, local profiles and one end-to-end CRUD. Prepare canonical products through the existing initialization and operational fixture process. The catalog and comparison module starts with Sprint 4 acceptance, while collection, notifications and the parallel-processing experiment remain later milestones. |

## Constitution Check

| Principle | Before research | After design |
| --- | --- | --- |
| I. Working, Persistent Flows | Pass | The browser, API, Keycloak and MongoDB form one working flow. The quickstart witnesses writes, updates and deletions across restart. |
| II. Verification Proportionate to Risk | Pass | The contract and quickstart cover token validation, roles, isolation, bad input, concurrency, failure recovery and persistence. |
| III. Security and Ownership | Pass | The API validates credentials and restricts operations by role and owner. Secrets stay local. Sprint 3 accesses no external store. |
| IV. Reproducible Operation | Pass | One Compose file and documented Make targets provide the same setup, run and verification workflow across checkouts and CI. Pinned inputs and fixtures support repeatability. Swaggo output is validated in CI. |
| V. Incremental, Evidence-Based Delivery | Pass | Evidence maps to the six Sprint 3 obligations. Sprint 2 acceptance gaps and later MVP requirements retain their existing status. |

## Project Structure

### Documentation (this feature)

- [Research decisions](research.md)
- [Data model](data-model.md)
- [API and authorization contract](contracts/api.md)
- [Browser flow contract](contracts/ui.md)
- [Validation quickstart](quickstart.md)

### Source Code (repository roots)

| Repository | Existing entry points and planned work |
| --- | --- |
| Coordination | Rename and extend `compose.yaml` into the sole tracked `docker-compose.yaml`. Keep the Sprint 2 MongoDB service, named volume and initialization logic under `infra/mongodb/`. Add the root `Makefile`, realm configuration under `infra/keycloak/` and cross-repository tests under `tests/integration/`. Reconcile active CI, database helpers, setup instructions and the README with the new entry points. |
| Backend | Extend `cmd/api/`. Add identity verification, profile provisioning, monitoring behavior, MongoDB adapters and HTTP handlers under `internal/`. Keep a single Go module with the worker entry point. Generate and validate the Swaggo contract in backend CI. |
| Frontend | Extend `src/` and its build with Keycloak sign-in and the monitoring list, detail and form. The frontend image serves the single application and proxies `/api` to the API service. Keep frontend component checks in the frontend repository. |

The two independently versioned service repositories remain under ignored `services/` checkouts for local Compose builds. Record all three exact revisions and actual repository links in the Sprint 3 report.

## Local Command Contract

Run these targets from the coordination checkout. Make invokes the single Compose file with the existing default project name `price-crawler-v2` so prior MongoDB data remains available. Put straightforward command recipes in the Makefile. Keep shell helpers for operations that need validation, branching or cleanup, such as credential provisioning and integration test lifecycle management. Call these through Make, including in CI where the applicable check runs.

| Target | Behavior |
| --- | --- |
| `make setup` | Check the required host tools and service checkouts. Install pinned backend and frontend dependencies and required CLI tools such as linters and contract tooling. Download pinned service images and Dockerfile base images. Prepare missing local configuration and secret files or give explicit instructions for required local values. Preserve existing credentials and data on reruns. |
| `make build` | Build the backend API and frontend images from their local checkouts and fail if either build fails. |
| `make run-db` | Start only Sprint 2 MongoDB and wait for authenticated readiness. This target works without starting API, frontend or Keycloak. |
| `make init-db` | Against running MongoDB, apply the existing validators and indexes. Provision the restricted application account when its local configuration is present. In database-only mode, report that account provisioning was skipped. Reruns preserve stored data and credentials. |
| `make seed-db` | Load the existing canonical product and database fixtures using the Sprint 2 seed rules. |
| `make verify-db` | Verify authenticated connectivity, initialized schema and indexes, and expected database fixture and constraint checks. |
| `make test` | Run component unit tests, lint and frontend build checks, and validate the generated API contract and drift without starting the integrated stack. |
| `make test-integration` | Run the Sprint 2 database regression and Sprint 3 container integration suites in an isolated Compose project with separate data and test ports. Use the shared manifest and limit cleanup to test resources. |
| `make run-api` | Start the API, MongoDB, Keycloak and its PostgreSQL dependency. Wait for readiness. Use an initialized application database and prepared local secrets. |
| `make run-frontend` | Start the frontend and its API and identity dependencies. Wait for readiness and report the local browser URL. |
| `make run-all` | Start and wait for the complete Sprint 3 stack through the shared manifest. Use existing initialized storage on every restart. |
| `make stop-all` | Stop Sprint 3 services while retaining the MongoDB and identity volumes. Use with `make run-all` for persistence verification. |

Keep database-only targets and their CI checks usable without application checkouts or application credentials. Compose parses the shared manifest even when starting a single service, so validate app-only inputs at the application entry points. The application targets report missing configuration or initialization. Start targets never seed or reset storage. Scope any retained MongoDB maintenance helper to MongoDB resources so it cannot remove identity storage.

## Requirements Traceability

| Sprint 3 obligation from `requisitos-por-sprint.md` | Feature and project anchors | Acceptance evidence |
| --- | --- | --- |
| 1. Banco de dados conectado | FR-001, SC-004. Project §§8–9, 12.1. | Real profile and monitoring reads/writes against Sprint 2 storage. Retrieve externally visible results after restarting without reseeding. |
| 2. Login funcional | FR-002–003, SC-001. Project §§8, 11.1, 12.1. | Sign in through Keycloak, compare the stable persisted profile across logins and verify failure with invalid credentials. |
| 3. Cadastro de usuários | FR-002–003, SC-001. Project §§8–9, 12.1. | Register with required identity details, sign in as `end_user` and verify subject, name and email in the single local profile. |
| 4. Controle de perfis | FR-004–006, FR-009, SC-002. Project §§2, 8, 11.1. | Verify all four roles, anonymous denial of protected operations, console promotion and isolation between two entrepreneurs. |
| 5. CRUD principal funcionando | FR-007–011, SC-003–004. Project §§6, 9, 11.1. | Create, list/read, deactivate/reactivate and delete through the browser and API, verifying duplicate rejection and product retention. |
| 6. Primeiro deploy local funcionando | FR-012–013, SC-005–006. Project §§8, 12.1–12.2. | Repeat from clean documented checkouts and storage. Record actual revisions, outcomes, evidence, bugs, fixes and pending checks. |

The general `requisitos.md` deliverables for UI, backend, API, persistence, business rules, user roles, tests and documentation are covered by this increment. Its complete module integration and parallel-processing demonstration follow the approved milestone sequence in project §§11–12.

## Delivery Sequence

1. Verify the three checkouts and Sprint 2 storage. Consolidate Compose and add the Make targets. Preserve the MongoDB project and volume while adding identity persistence, realm bootstrap and API readiness. Provision the restricted MongoDB account as part of `make init-db` using administrator credentials. Give the API account profile read and insert, product read, and monitoring read and write permissions. Use lookup, insert and duplicate-subject recovery for profile provisioning. Update the existing database harness and CI references to the new manifest and verify the old data and database-only workflow.
2. Configure Keycloak registration and role mappings. Add server token verification and idempotent first-access profile creation. Connect and verify the browser sign-in flow.
3. Implement owner-scoped CRUD, the minimal product selector and role-aware navigation. Generate the REST contract and check the browser and service behavior against it.
4. Exercise the complete role, ownership and persistence matrix on the running stack. Record findings, fixes, retests and limitations in the Sprint 3 report. Each mandatory obligation requires passing evidence for Sprint 3 acceptance.
