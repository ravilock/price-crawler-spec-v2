# Sprint 3 Delivery Evidence

## Phase 1 setup

On 2026-11-20, all three local Git roots matched the origins in the [repository inventory](../../docs/repositories.md) and contained their documented baseline revisions. The starting revisions were:

| Checkout | Starting revision |
| --- | --- |
| Coordination | `ce909a41c8dedd2271c734b5473d09266e6bfa14` |
| Backend | `39809312ce15383b2dd04d68b6fd569f8435458d` |
| Frontend | `d374d8ffee545ab96048737f258cfa872268ea35` |

Verified Go 1.26.11, Node 24.11.1, npm 11.19.1, GNU Make 4.4.1 and Docker Compose v5.1.4. Go and npm used temporary caches for the pinned toolchain versions.

Before renaming the manifest, the existing MongoDB 7.0.48 container was healthy. The database helper created and verified a synthetic profile and monitoring witness alongside the canonical product and Sprint 2 fixture records. The witness is stored locally at `artifacts/sprint-02-before-compose-rename.json` with mode `0600`. Before reseeding during migration validation, compare the retained data with:

```sh
bash scripts/db.sh assert-snapshot artifacts/sprint-02-before-compose-rename.json
```

The backend pinned Echo v5.4.7, the MongoDB Go driver v2.10.1, `golang-jwt/jwt` v5.3.1, and Swaggo v1.16.6. Module verification, compilation of the pinned runtime packages, `go test ./...`, and `go vet ./...` passed. The scaffold has no Go test files. `go tool swag --version` executed successfully and printed v1.16.4, the version string hard-coded in the verified v1.16.6 module.

The frontend pinned `keycloak-js` 26.2.5. The locked `npm ci`, lint, and build passed. npm reported that the existing ESLint 9.39.2 pin is out of support.

The renamed `docker-compose.yaml` was byte-for-byte identical to the original. Compose resolved the existing `price-crawler-v2` project, pinned MongoDB image, `price-crawler-v2_mongo_data` volume at `/data/db`, and administrator secret path. The retained local witness matched through the renamed manifest before any reseeding. The isolated `bash tests/integration/db-lifecycle.sh` suite passed fixture compatibility, schema and index verification, persistence across container recreation, and stop/start checks.

## Phase 2 foundation

On 2026-11-21, the starting revisions were coordination `b511a202dd3b5ce779742d1ede7291178596c781`, backend `37dadac58b9d7aa3fd68336175e0f5041742f2b7`, and frontend `c7866aaae5c9d7535484b86b211fafae0e12340d`. Validation used the Phase 2 working-tree changes, Go 1.26.11, Node 24.11.1, npm 11.19.1, GNU Make 4.4.1, and Docker Compose v5.1.4 on Linux.

- The retained Sprint 2 MongoDB witness matched before the isolated fixture runs and again after the stack tests. `make test-db` passed without service checkouts or application secrets. ShellCheck v0.9.0 passed all shell scripts used by the database CI workflow.
- `make setup` installed golangci-lint v2.15.0, Swaggo from the pinned Go module, and the Swagger validator v0.36.8. It installed the locked frontend dependencies and pulled the pinned service and base images. A rerun preserved configuration and password files byte-for-byte. `make build` built both application images.
- Repeated `make init-db` verified the same restricted application account. In the isolated run, the account could read profiles and products and received permission errors for profile updates and product deletes. An explicitly confirmed MongoDB reset removed only the isolated MongoDB volume. The Keycloak realm, identity database volume, fixture account, and assigned role survived.
- `make run-api` waited for MongoDB and Keycloak and left the frontend stopped. `make run-frontend` served the SPA fallback and proxied an `/api` request to Echo. `/readyz` returned generic HTTP 503 during isolated MongoDB and Keycloak outages and returned HTTP 200 after the stack restart. Database fixture verification passed after restart without reseeding.
- The realm validation rejected a deliberately disabled registration setting before starting the isolated API. Restoring it passed validation. A disposable user started with only the `end_user` application role and retained its account ID and assigned `entrepreneur` role after restart. A fresh import passed the `basic` scope subject-mapper check and served both hosted forms for authorization-code requests with S256 PKCE.
- Backend module verification, race tests, vet, and golangci-lint passed. The frontend locked install, lint, and build passed with the existing ESLint support warning.

## Phase 3 registration and sign-in

On 2026-11-21, verification used the working-tree changes on coordination `8ae7fc1f2ff64d816deb967b42e381da856c562b`, backend `d57e7a5674ed9517a9b1a7556df30bcd65e6854b`, and frontend `97f9465decab60222293000f94d2961bf2ae1f84`. The isolated Compose project used the pinned images and fresh MongoDB and Keycloak storage. The host used Go 1.26.11, Node 24.11.1, and npm 11.19.1. See the [repository inventory](../../docs/repositories.md) for checkout locations and origins.

- **SC-001, timed browser checkpoint.** The interactive Chromium walkthrough took **14.0 seconds** from opening hosted registration to rendering the first profile with the `end_user` role. Keycloak rejected invalid credentials, incomplete registration, and a duplicate registration. Sign-in after `make stop-all` and `make run-all` returned the same profile ID using the retained volumes. A read-only MongoDB query matched that ID to exactly one record for the subject and found no profile for the rejected account. The browser also retried a blocked profile request successfully. Advancing the browser clock exercised token refresh, and a blocked refresh returned the page to sign-in.
- **Live API and storage.** `go test -count=1 -race -tags=integration ./tests/integration` passed against real Keycloak, Echo, and MongoDB. Both a single first request and eight concurrent first requests returned one durable profile per account, and a fresh sign-in returned the same ID. The initial fixture assertion exposed Keycloak's email lowercasing. The passing run used lowercase fixture addresses.
- **Component checks.** Backend module verification, `go test -race ./...`, integration-tagged vet and lint, frontend lint and production build, and the Compose image builds passed.

## Phase 4 role and owner controls

On 2026-11-21, verification used the working-tree changes on coordination `897b8ee5dc221b146d3639926618548b74071a12`, backend `b4e300ecfc3f4ec7be3a1cb7f542c7ab51e1e30e`, and frontend `661cb715a53923aa8e2c725c6818529cfd3907b3`. The checks used a separate Compose project with fresh storage, loopback bindings, and disposable Keycloak accounts. See the [repository inventory](../../docs/repositories.md) for origins.

- **SC-002, live profile matrix.** `go test -count=1 -race -tags=integration ./tests/integration` passed against Keycloak, Echo, and MongoDB. Missing and malformed credentials received HTTP 401 with the Bearer challenge. Each of `end_user`, `entrepreneur`, `manager`, and `admin` alone received HTTP 200 with its own distinct profile and expected role. A token issued before fixture promotion continued to show only `end_user`. Fresh sign-in returned both roles with the same profile ID. First-access and concurrent profile provisioning also passed.
- **Authorization and component checks.** `go test -race ./...`, integration-tagged vet and golangci-lint, frontend lint and production build, and the Compose image builds passed. The test-only Go route confirmed HTTP 403 for consumer, manager, and administrator roles alone, and distinct local owner IDs for two entrepreneurs despite conflicting owner IDs supplied by the caller. Signed fixtures for expired tokens and tokens with the wrong issuer or audience were rejected.
- **SC-002, Chromium walkthrough.** A visitor following a direct monitoring link saw a sign-in prompt. Hosted self-registration granted only `end_user` and the browser denied monitoring access on the direct route and after history navigation. A separate account with only the app `admin` role could load its profile and was denied both the monitoring view and the Keycloak console. An authorized administrator used the Keycloak console's **Assign role → Client roles** picker to add `entrepreneur` to the self-registered account. Fresh hosted sign-in returned the same profile ID with both roles, and the Monitorings navigation and guarded view became available. Early walkthrough attempts stalled on the role picker's menu and pagination. The rerun passed after adjusting the browser steps, and the [local instructions](../../docs/local-development.md#keycloak-administration-and-existing-realms) now describe the actual picker.
- **Remaining SC-002 coverage.** Phase 5 will verify the selector and monitoring CRUD role matrix and cross-owner denial against the live monitoring routes.

## Phase 5 personal monitorings

On 2026-11-22 local time, verification used working-tree changes on coordination `92701094d453be426e39492aacaba534fb2e2028`, backend `758245bce912741bf2799d7d23bfbe919e03752f`, and frontend `6709f0a392e3389da979156e0d41ccc658709a97`. The checks used an isolated Compose project, fresh MongoDB and Keycloak storage, separate loopback ports, seeded canonical products and disposable accounts. The MongoDB and API containers initially could not read the disposable bind-mounted passwords. The rerun made those files readable by the containers inside the private temporary directory. See the [repository inventory](../../docs/repositories.md) for origins.

- **SC-002, live role and ownership matrix.** `go test -count=1 -race -tags=integration ./tests/integration` passed against the running Keycloak, Echo and MongoDB services. The new suite first detected the missing selector route on the baseline API. Visitors and malformed credentials received HTTP 401 with a Bearer challenge on all six operations. The `end_user`, `manager` and `admin` roles alone received HTTP 403. Two entrepreneurs could create and list separate records for the same product. Foreign detail, activation and deletion returned the same HTTP 404 payload as an absent record and preserved the owner's data.
- **SC-003, live API and storage.** Eight concurrent first create requests for one subject and product produced one HTTP 201, seven HTTP 409 responses and one local profile. Read-only MongoDB assertions confirmed BSON ObjectId references and BSON dates. Checks covered the sorted selector and list, empty lists, both activation states, inactive duplicate rejection, invalid input, absent products, deletion, retention of the owner and shared product, and recreation with a new ID. The HTTP contract test also confirmed that a profile provisioning failure returns HTTP 503 before attempting a monitoring write.
- **SC-003, Chrome walkthrough.** Two isolated browser sessions signed in through hosted Keycloak. The walkthrough covered creating from the seeded selector, opening detail from the list, deactivating, seeing inactive records in the list, handling duplicate creation, canceling and confirming deletion, and recreating with a new ID. A second entrepreneur could track the same product but saw the unavailable state when opening the first owner's link. A visitor saw the sign-in prompt and a consumer was denied after signing in from the direct link. The browser test dropped a successful activation response and observed the warning and refreshed active state. The second owner's record remained available after deletion of the first owner's record.
- **Component checks.** Go 1.26.11 module verification, `go test -race ./...`, integration-tagged vet, golangci-lint 2.12.2, frontend lint and production build, and both Compose image builds passed. Normal full-stack restart persistence remains open under SC-004.

On 2026-11-23 local time, the Phase 5 review revision reorganized the backend monitoring code by handler, request, response, assembler, model, service and repository. Echo binding and validator v10 enforce the existing request contract, and token verification and profile authorization run in separate Echo middleware. On the revised working tree, backend race tests, integration-tagged vet and lint, the API image build, the live Keycloak and MongoDB suite with the race detector, and the two-owner Chrome walkthrough passed.

## Phase 6 connected local system

On 2026-11-24, validation used working-tree changes on coordination `51f87f2d9e8746361fedcfe9417e8e1c55fa1dd8`, backend `e6a8f5b1ad1258c714be123682be3761b96fcf03`, and frontend `632bff3d09c4bfa8d8c94519caff67202b84b06e`.

- `make test-integration` passed the isolated database regression and the host Go integration suite, including MongoDB write failure and recovery, identity outage, and restart persistence of the account, role, profile and monitoring. The test checked deletion, product retention and duplicate prevention; the runner removed its isolated containers, volumes, image and temporary credentials.
- A fresh temporary coordination workspace using the service checkouts and pinned tool versions passed `make setup`, `make build`, `make run-db`, `make init-db`, `make seed-db`, `make verify-db`, staged `make run-api` and `make run-frontend`, then `make stop-all` and `make run-all` without reseeding. All services reached healthy status; temporary containers and volumes were removed. The initial setup attempt detected the host's npm 11.6.2 mismatch; the passing run used npm 11.19.1 installed under `/tmp`.
- This validates automated and service-startup checkpoints only. The teammate reproduction and full acceptance evidence remain part of the final phase.

## Final validation in progress

On 2026-11-26, checks used working-tree changes on [coordination](https://github.com/ravilock/price-crawler-spec-v2) `cbc089d70a54ddf76b84fc380ed0d628782c62eb`, [backend](https://github.com/ravilock/price-crawler-v2-backend) `fb8163ed8521e5d269e64bc80e0240fe2f851dbd`, and [frontend](https://github.com/ravilock/price-crawler-v2-frontend) `632bff3d09c4bfa8d8c94519caff67202b84b06e`. These revisions do not include the uncommitted final-phase changes.

- A tracked filename and content scan in both service repositories found no numbered sprint labels. Shared integration commands and test settings use capability names.
- The existing frontend workflow's locked install, lint, and build passed. npm reported that ESLint 9.39.2 is out of support.
- `make test` passed using the pinned tools installed in a temporary directory and writable temporary caches. It ran backend unit tests and lint, Swagger regeneration, drift comparison and validation, and frontend lint and build. Swaggo emitted its existing warning that the repository root has no Go files while successfully generating the contract.
- `make test-integration` passed the isolated database regression and host Go suite against fresh MongoDB, Keycloak, PostgreSQL and API services. The test project and its volumes were removed.
- **Obligation 1, database connection (SC-004):** Phase 6 automated checks retrieved a profile and changed monitoring after restart, confirmed deletion and retained the shared product. The user subsequently reported that the final browser restart demonstration passed.
- **Obligations 2 and 3, login and registration (SC-001):** Phase 3 records the timed hosted flow and stable single profile. The user subsequently reported that the final reproduction passed with Ravi as the teammate.
- **Obligation 4, role controls (SC-002):** Phases 4 and 5 record role, promotion, and ownership checks. The user subsequently reported that the final acceptance checks passed.
- **Obligation 5, monitoring CRUD (SC-003):** Phase 5 records the browser and API lifecycle with two owners. The user subsequently reported that the final acceptance walkthrough passed.
- **Obligation 6, local deployment (SC-005, SC-006):** Phase 6 records clean staged startup and restart. The user identified Ravi as the teammate and reported that the reproduction passed. No pre-board feedback was reported in this run.

On 2026-11-26, the user reported that the remaining validation passed smoothly, identified Ravi as the teammate, and confirmed review of the previously provided validation instructions. This is the user-reported outcome. The report did not specify the exact revisions used for Ravi’s reproduction, registration time, or individual observations, so those details remain unrecorded. The revisions above identify the earlier automated checks and cannot be assumed to identify Ravi’s environment.
