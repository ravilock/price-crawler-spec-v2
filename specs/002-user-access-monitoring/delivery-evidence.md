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
