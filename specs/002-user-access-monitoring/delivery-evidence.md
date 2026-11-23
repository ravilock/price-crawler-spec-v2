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
