---
description: "Implementation tasks for Sprint 3 User Access and Monitoring"
---

# Tasks: Sprint 3 User Access and Monitoring

**Input**: [Specification](spec.md), [plan](plan.md), [research](research.md), [data model](data-model.md), [API contract](contracts/api.md), [browser contract](contracts/ui.md), and [quickstart](quickstart.md).

**Paths**: All paths are relative to the coordination checkout. References to `services/price-crawler-v2-backend/` and `services/price-crawler-v2-frontend/` identify the independent backend and frontend repositories. The default local checkouts are now `services/backend/` and `services/frontend/`. Keep service source in its owning checkout.

**Format**: `[ID] [P?] [Story?] Description`. Tasks marked `[P]` can run alongside the other work named below after their prerequisites are complete. Write story checks before the corresponding behavior and confirm they catch its absence.

## Phase 1: Setup

- [X] T001 Verify the three checkouts and Go, Node, npm, Make and Compose prerequisites against `docs/repositories.md` and `.tool-versions`. Capture a sanitized Sprint 2 data witness for later comparison before changing the manifest.
- [X] T002 [P] Pin backend dependencies for Echo, MongoDB, JWT verification and contract generation in `services/price-crawler-v2-backend/go.mod` and `services/price-crawler-v2-backend/go.sum`.
- [X] T003 [P] Pin the Keycloak browser adapter and preserve locked install in `services/price-crawler-v2-frontend/package.json` and `services/price-crawler-v2-frontend/package-lock.json`.
- [X] T004 Rename `compose.yaml` to the sole `docker-compose.yaml`. Retain project `price-crawler-v2`, service `mongodb`, volume key `mongo_data`, MongoDB image, existing admin credential file and MongoDB mount.

## Phase 2: Foundational Prerequisites

- [X] T005 Add Keycloak, persistent PostgreSQL, API and frontend services to `docker-compose.yaml` with pinned images, local build contexts and readiness dependencies. Bind the frontend and Keycloak to loopback. Ensure MongoDB-only commands can parse the manifest without application credentials or service checkouts.
- [X] T006 [P] Define local configuration in `.env.example` and add focused setup support in `scripts/setup-local.sh` for prerequisites and ignored config and secret files. Preserve existing credentials and volumes. Use separate administrator, application and identity database credentials.
- [X] T007 [P] Implement optional application-account provisioning in `infra/mongodb/init-app-user.js` and adapt `scripts/db.sh` to the new manifest and project selection. Reuse existing schema and indexes. Limit the app user to profile read/insert, product read and monitoring CRUD. Report a skipped account in database-only mode. Scope retained MongoDB maintenance to MongoDB resources.
- [X] T008 [P] Implement the API bootstrap, bounded MongoDB calls, safe JSON errors and `GET /readyz` in `services/price-crawler-v2-backend/cmd/api/main.go` and `services/price-crawler-v2-backend/internal/httpapi/server.go`. Readiness verifies database and identity configuration, with no connection details in its response.
- [X] T009 [P] Adapt `services/price-crawler-v2-backend/Dockerfile` and `services/price-crawler-v2-frontend/Dockerfile` for local images. Serve the frontend as one application and add same-origin API proxy and route fallback in `services/price-crawler-v2-frontend/nginx.conf`.
- [X] T010 Implement `make setup` and `make build` in `Makefile`. Install pinned component dependencies and required lint and contract CLIs, pull pinned service and Dockerfile base images, and build both app images. Keep simple recipes in Make and delegate only complex operations.
- [X] T011 Add `make run-db`, `make init-db`, `make seed-db` and `make verify-db` to `Makefile`. Start MongoDB alone and wait for authenticated readiness. Preserve the existing init, fixture and verification semantics.
- [X] T012 Configure hosted registration and sign-in in `infra/keycloak/price-crawler-realm.json` using “Stable `sub` from the configured realm, required first and last name, email, credentials and roles under Keycloak management.” Define all four API client roles and grant `end_user` by default. Configure exact SPA origins and redirects, code flow with S256 PKCE, dedicated API audience, and required name/email claims. Disable direct grants and implicit flow. Import on fresh identity storage. Retain accounts and role assignments on existing storage and report configuration mismatches before the application startup checkpoint. Document administrator console authority and corrections for missing realm settings in `docs/local-development.md` so the first startup can use them.
- [X] T013 Implement `make run-api`, `make run-frontend`, `make run-all` and `make stop-all` in `Makefile` using the single manifest. Start only the selected service and dependencies for staged runs, check missing inputs, wait for readiness, report the browser URL and preserve volumes. Complete the realm bootstrap task before exercising the first application startup checkpoint.
- [X] T014 Migrate the isolated MongoDB lifecycle and fixture checks in `tests/integration/db-lifecycle.sh` and `tests/integration/fixture-rerun.sh` to use the shared manifest with separate project names, ports and volumes. Expose the database-only checks via `Makefile` and run them in `.github/workflows/foundation.yml` without service checkouts. Compare the Sprint 2 witness before reseeding.

## Phase 3: User Story 1 — Register and Sign In (P1)

**Goal**: A Keycloak registration and sign-in yields one durable consumer profile.

**Independent test**: Register and sign in with valid details in under five minutes, sign in again and confirm the same single local profile. Check invalid credentials, incomplete or duplicate registration, and concurrent first requests.

- [X] T015 [P] [US1] Define the `GET /api/v1/me` contract checks in `services/price-crawler-v2-backend/internal/httpapi/profile_test.go` for status, response fields, roles and unusable identity claims.
- [X] T016 [P] [US1] Add the Go integration login helper in `services/price-crawler-v2-backend/tests/integration/keycloak_test.go`. Provision disposable accounts through the isolated Keycloak Admin API with fixture-only credentials. Restrict hosted form submission to the configured Keycloak origin, intercept the configured SPA callback with a cookie jar, verify OAuth state and exchange the code with the S256 PKCE verifier. Keep tokens in memory and omit credentials and tokens from logs.
- [X] T017 [US1] Add real-session profile checks against the running API in `services/price-crawler-v2-backend/tests/integration/profile_test.go` using the Go login helper. Verify first and concurrent access provision one profile in MongoDB and repeat sign-in returns the same profile ID.
- [X] T018 [P] [US1] Validate access-token signature, configured issuer, API audience, expiry and optional not-before in `services/price-crawler-v2-backend/internal/identity/verifier.go` using the configured signing algorithm and fixed realm JWKS URL. Fail closed when no trusted key is available.
- [X] T019 [P] [US1] Implement MongoDB profile lookup and insert in `services/price-crawler-v2-backend/internal/profile/store.go` with “`_id`, unique nonblank `keycloak_subject`, nonblank `name` and `email`, timestamps. Name and email come from trusted identity claims.” Re-read on a duplicate-subject race. Keep the original local ID and avoid persisting roles or passwords.
- [X] T020 [US1] Expose `GET /api/v1/me` in `services/price-crawler-v2-backend/internal/httpapi/profile.go`. Verify the token and require an approved role before provisioning a profile. Return `{id, name, email, roles}` using the current token for roles. Reuse provisioning on authorized entrepreneur routes when they are added.
- [X] T021 [US1] Wire hosted registration/sign-in, in-memory token refresh and profile load into `services/price-crawler-v2-frontend/src/auth/session.ts` and `services/price-crawler-v2-frontend/src/App.tsx`. Show retry when profile load fails, and return to sign-in when the session cannot refresh.
- [X] T022 [US1] Perform the timed manual hosted registration and sign-in checkpoint in `specs/002-user-access-monitoring/quickstart.md`. Record elapsed time against the five-minute target, verify repeat sign-in returns the same profile ID and confirm exactly one stored profile. Record the actual results in `specs/002-user-access-monitoring/delivery-evidence.md` before the US2 checkpoint.

## Phase 4: User Story 2 — Protect Access by Role and Owner (P1)

**Goal**: Protected routes enforce the token-derived role and use only the verified local owner.

**Independent test**: Check visitor denial and successful own-profile reads for all four roles on the live `GET /api/v1/me` endpoint. Verify console promotion takes effect after fresh sign-in. Exercise middleware with test-only routes inside the Go test process. Check selector and owner permissions against the live CRUD routes in Phase 5.

- [X] T023 [P] [US2] Add authorization contract checks for missing/invalid credentials, insufficient roles, valid promotion and distinct owners in `services/price-crawler-v2-backend/internal/httpapi/authorization_test.go`. Mount any test-only route inside the Go test process. Use controlled inputs and assert denial without returning private fields. In `services/price-crawler-v2-backend/internal/identity/verifier_test.go` cover expired, wrong-issuer and wrong-audience tokens with controlled fixtures.
- [X] T024 [P] [US2] Use the live `GET /api/v1/me` in `services/price-crawler-v2-backend/tests/integration/authorization_test.go` to check missing and malformed credentials, own-profile access for all project roles and promotion followed by fresh login. Use fixture-only admin authority for automated promotion. Defer selector and owner assertions to the US3 API integration task.
- [X] T025 [US2] Enforce trusted role allowlisting and required permissions server-side in `services/price-crawler-v2-backend/internal/identity/middleware.go`. Attach the local owner from the verified subject for authorized requests. Return `401` with Bearer challenge or `403` as specified. An operational role alone grants no monitoring access.
- [X] T026 [P] [US2] Add role-aware navigation and private route guards in `services/price-crawler-v2-frontend/src/auth/guards.tsx`. Offer sign-in to visitors and show access denial for authenticated users without the required role.
- [X] T027 [US2] Run the US2 role and promotion checkpoint using `specs/002-user-access-monitoring/quickstart.md`. Confirm each project role can read its own profile. Verify hosted self-registration grants only consumer, app `admin` alone has no console authority, and authorized console promotion takes effect after fresh sign-in with the same profile. Record actual outcomes in `specs/002-user-access-monitoring/delivery-evidence.md`.

## Phase 5: User Story 3 — Manage Personal Monitorings (P1)

**Goal**: Entrepreneurs manage their own persisted monitorings of existing canonical products.

**Independent test**: Use two entrepreneur accounts and a seeded product. Create, list, read, activate/deactivate and delete through the interface. Verify two owners can track the same product, duplicates for one owner fail even when inactive, and cross-owner reads and writes leave records unchanged.

- [X] T028 [P] [US3] Define REST contract cases for the product selector and all CRUD methods under `services/price-crawler-v2-backend/internal/monitoring/handlers/`, including sorting, status and payloads, bad IDs/bodies, empty lists and non-disclosing missing responses. Verify a valid first create can provision its owner, an unknown product returns `404` and a profile provisioning outage returns `503` without a monitoring write.
- [X] T029 [P] [US3] Define real-storage integration checks in `services/price-crawler-v2-backend/tests/integration/monitoring_test.go` against the running API with real Keycloak sessions and targeted MongoDB assertions for references, concurrent duplicate writes, owner isolation across list/detail/update/delete, activation, deletion and recreation with a new ID. Exercise the selector and CRUD permission matrix for visitors and all four project roles, including consumer denial and successful entrepreneur access.
- [X] T030 [P] [US3] Implement canonical product lookup and read-only selector in `services/price-crawler-v2-backend/internal/monitoring/repositories/products.go` against “`_id`, normalized title, optional brand/model/GTIN, variant, packaging and timestamps per Sprint 2.” Keep the existing validator and return selector display fields in contract order.
- [X] T031 [P] [US3] Implement MongoDB monitoring persistence in `services/price-crawler-v2-backend/internal/monitoring/repositories/monitorings.go` with “`_id`, `owner_id` referencing the authenticated local profile, `product_id` referencing a canonical product, boolean `active`, timestamps. Unique `(owner_id, product_id)` across both activation states.” Use BSON ObjectIds and dates, owner filters on every operation and atomic filtered updates/deletes.
- [X] T032 [US3] Enforce reference checks and lifecycle in `services/price-crawler-v2-backend/internal/monitoring/services/monitoring.go`. “Create active. Change only activation and modification time. Delete the owner-scoped record and free the pair for recreation with a new ID.” Keep owner, product and any shared history intact, and preserve the future rule/notification/audit boundary in the model.
- [X] T033 [US3] Wire entrepreneur-only selector and CRUD routes in `services/price-crawler-v2-backend/internal/httpapi/monitoring.go` and implement the handlers in `services/price-crawler-v2-backend/internal/monitoring/handlers/monitoring.go`. Accept only contract request fields, serialize IDs as hex and timestamps as UTC ISO 8601, and handle duplicate, missing or inaccessible records and dependency errors per contract.
- [X] T034 [US3] Implement the selector, list, detail, activation and confirmed deletion views in `services/price-crawler-v2-frontend/src/monitorings/MonitoringPage.tsx` and `services/price-crawler-v2-frontend/src/monitorings/api.ts`. Show empty, busy and error states, retain inactive records in the list, and reload after an uncertain write.
- [X] T035 [US3] Validate browser CRUD and the two-owner role matrix against running services, using `specs/002-user-access-monitoring/quickstart.md` and recording outcomes in `specs/002-user-access-monitoring/delivery-evidence.md`.

## Phase 6: User Story 4 — Demonstrate the Connected Local System (P2)

**Goal**: A teammate can run the stack and verify real reads, writes and restart persistence.

**Independent test**: Follow the clean setup, register and create or update a monitoring, then stop and start the stack without init or seed. Confirm the same identity, role, profile and monitoring values, plus persisted deletion and retained shared product.

- [ ] T036 [P] [US4] Define and automate restart and dependency recovery checks in `tests/integration/stack-lifecycle.sh` for MongoDB and Keycloak storage, failed dependency operations and repeat access without duplicate profiles or records. Use only isolated test resources.
- [ ] T037 [US4] Wire the Sprint 2 regression and the host backend command `go test -count=1 -tags=integration ./tests/integration` into `make test-integration` in `Makefile`. Use `tests/integration/stack-lifecycle.sh` for isolated setup and cleanup under the [runner contract](plan.md#go-integration-runner). Use the shared `INTEGRATION_TEST_` settings and a unique `price-crawler-integration-<run-id>` Compose project. Configure distinct loopback API, Keycloak and MongoDB ports and set the test issuer before realm bootstrap. Init and seed only the isolated MongoDB after readiness, including its restricted app account. Start Keycloak, its PostgreSQL store and the API from the shared manifest, wait for readiness and supply the per-run connections and fixture settings to the Go test process. Run without the frontend container and propagate suite failures.
- [ ] T038 [US4] Update developer setup, service checkout references and commands in `README.md`, `docs/local-development.md` and `docs/repositories.md`. Verify clean setup and staged startup from `specs/002-user-access-monitoring/quickstart.md`.

## Final Phase: Polish and Cross-Cutting Checks

- [ ] T039 Audit tracked file names and contents in `services/price-crawler-v2-backend/` and `services/price-crawler-v2-frontend/` for numbered sprint labels in source, tests, fixtures and documentation, including UI copy, comments, configuration and READMEs. Replace milestone-specific names with capability names, update references and preserve behavior and existing spec links. Keep milestone labels and delivery evidence in the specification artifacts. Repeat the scan in both repositories to verify the cleanup before generating contracts and running the final checks.
- [ ] T040 [P] Generate the Swaggo contract for readiness, profile, selector and monitoring routes in `services/price-crawler-v2-backend/docs/swagger.json`. Add validation and drift checks alongside lint/tests in `services/price-crawler-v2-backend/.github/workflows/validate.yml`.
- [ ] T041 [P] Confirm locked frontend install, lint and build through `services/price-crawler-v2-frontend/.github/workflows/validate.yml`.
- [ ] T042 Add `make test` in `Makefile` to run component tests, lint, frontend build checks and generated contract validation without starting the integrated stack.
- [ ] T043 Run the full acceptance workflow, `make test` and `make test-integration`. In `specs/002-user-access-monitoring/delivery-evidence.md` confirm shared tooling names describe capabilities rather than sprint numbers, map all six obligations to actual outcomes and cross-reference SC-001–SC-006. Record dates, exact revisions and repository links, teammate reproduction, redacted observations, bugs, fixes and remaining gaps. Record pre-board feedback if received and identify its absence otherwise. Leave obligations with missing or failed evidence open.

## Dependencies and Execution Order

```mermaid
flowchart LR
  S[Setup] --> F[Foundation]
  F --> U1[US1 Registration and login]
  U1 --> U2[US2 Role and owner controls]
  U2 --> U3[US3 Monitoring CRUD]
  U3 --> U4[US4 Local deployment and persistence]
  U4 --> A[Final checks and acceptance]
```

The foundation provides shared service wiring and persistence. US2 uses the identity and profile from US1. US3 uses US2 authorization and adds actual owner-scoped persistence. US4 validates the assembled system from clean setup and on restart. Complete the realm before the foundation startup checkpoint. Use the Go login helper before running live story integration tests. Complete the timed US1 browser checkpoint before the US2 checkpoint. Author tests before their corresponding behavior. Run each live suite against the completed slice using the foundation’s service targets and the backend Go test command. Use the combined Make integration target for final validation. Land shared router, realm and Makefile edits in dependency order.

## Parallel Examples

| Stage | Work that can proceed together |
| --- | --- |
| Setup and foundation | T002 and T003 pin separate manifests. After T005, T006–T009 cover separate configuration, database, backend and build files. |
| US1 | After the foundation, T015, T016, T018 and T019 can proceed together from the profile and identity contracts. T017 uses the login helper, and T020 integrates the backend results. |
| US2 | After US1, T023, T024 and T026 can proceed together while server authorization is prepared. Run T027 after T025 and T026. |
| US3 | After US2, T028–T031 can proceed together from the approved contracts and existing model. T032–T035 integrate and verify. |
| US4 | Prepare T036 from the lifecycle contract while the final US3 browser verification runs. Extend that helper for the host test runner in T037 after both are ready. |
| Final checks | Complete T039 before regenerating contracts or running final checks. T040 and T041 then cover separate CI repositories. T042 uses those checks and T043 collects outcomes. |

## Implementation Strategy

Deliver US1 first as a small, demonstrable registration and login slice. Add US2 before exposing monitoring operations, then complete US3 and verify owner isolation. Complete US4 plus the final checks for Sprint 3 acceptance. All six academic obligations require evidence.
