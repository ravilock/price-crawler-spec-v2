# Sprint 2 Validation Quickstart

Status: runnable acceptance guide. The local foundation and model checks have been executed; see [foundation evidence](../../docs/sprints/evidence/sprint-02/foundation.md) and [model evidence](../../docs/sprints/evidence/sprint-02/model.md). Independent teammate reproduction remains pending. Retain actual outcomes; this guide itself is not proof of a run.

## Prerequisites

- Coordination repository checkout with implemented Sprint 2 artifacts.
- Git, Bash, Docker Engine/Desktop, Compose v2 supporting `up --wait`, and OpenSSL to generate a local credential. Host mongosh is unnecessary.
- For independent scaffold checks: the actual service repository URLs, recorded revisions, Go 1.26.11 and the exact recorded Node 24 patch/npm version. See [research.md](research.md) for version baselines.
- Docker image download access on first setup and a documented free disk/memory environment. Record actual environment limitations rather than assume a particular machine has passed.

Run commands from the coordination repository root. The [operations contract](contracts/local-database.md) defines exact command behavior and the [data model](data-model.md) defines expected fields/indexes.

## 1. Prepare local configuration

On a fresh checkout only, without overwriting existing local configuration or credentials:

```bash
cp .env.example .env
mkdir -p .secrets artifacts
chmod 700 .secrets
umask 077
openssl rand -hex 32 > .secrets/mongo-root-password
chmod 444 .secrets/mongo-root-password
```

The secret directory restricts host access; its file must be readable by MongoDB's unprivileged container user when mounted by local Compose. The implemented example must contain the resolved exact MongoDB patch/digest, non-secret username and database setting. Keep `.env`, `.secrets/`, `services/` and `artifacts/` ignored. Do not generate a new password on an existing database and expect it to rotate the stored credential. Capture tool versions without printing secrets.

## 2. Initialize and inspect the database

```bash
bash scripts/db.sh up
bash scripts/db.sh status
bash scripts/db.sh init
bash scripts/db.sh seed
bash scripts/db.sh verify
```

Expected: authenticated readiness; `price_crawler` with the three collections; strict/error validators and exact named indexes; valid fixtures with resolvable owner/product references. Verification passes valid writes, cross-owner monitoring, duplicate subject rejection, duplicate pair rejection including inactive records, missing values, wrong types and invalid updates. It distinguishes expected validator/unique errors from infrastructure failures.

Record actual output and environment/version information. No backend/frontend checkout or process may be required for these commands.

## 3. Verify rerun preservation

```bash
bash scripts/db.sh snapshot artifacts/rerun-before.json
bash scripts/db.sh init
bash scripts/db.sh seed
bash scripts/db.sh assert-snapshot artifacts/rerun-before.json
bash scripts/db.sh verify
```

Expected: existing fixture identifiers/content/timestamps and the run-specific witness remain unchanged; fixture counts do not grow on repeated seed, and validators/indexes still match. Compare before/after fixture inventories as part of verification. An unexpected change caused by rerun, an identity/reference collision or a duplicate is failure, not justification to drop the database. Compatible changes made before the snapshot are preserved and are not compared against original seed defaults. Include a schema-valid synthetic profile name change and monitoring activation change before the snapshot, then require successful seed with unchanged snapshot content and timestamps. Assess fixed-identity/reference collision rejection separately using isolated verification records; do not corrupt the persistent demonstration records. See [fixture compatibility rules](data-model.md#fixture-compatibility-and-reseeding-rules).

## 4. Prove persistence without reseeding

Use a new snapshot path for each run:

```bash
bash scripts/db.sh snapshot artifacts/restart-before.json
bash scripts/db.sh down
bash scripts/db.sh up
bash scripts/db.sh assert-snapshot artifacts/restart-before.json
bash scripts/db.sh verify
```

Expected: the same run-specific profile, monitoring and referenced product survive container recreation with identical identifiers, activation, timestamps and references. Record retained volume identity and commands. Do not run init/seed or remove volumes between snapshot and comparison. `down` here never removes persistent storage. Optionally repeat using `stop`/`start` to exercise ordinary restart separately.

If snapshot comparison fails, preserve the failure evidence and diagnose; do not reseed and call it a pass. Destructive reset is a separate documented operation outside this acceptance sequence.

## 5. Verify failures and recovery

On a clean uninitialized environment, missing local secrets must produce a nonzero, actionable configuration failure. With the database stopped, verification must fail visibly rather than report success or seed data. Restart and repeat verification. The lifecycle harness must also include a deterministic partial-initialization recovery scenario in an isolated test environment: one expected collection contains a valid sentinel while other required structures are absent. Initialization and a repeated retry must complete the expected collections/validators/indexes without changing the sentinel. Record these outcomes; reinitialization must safely complete or identify any remaining conflict without deleting records. Do not deliberately corrupt a teammate's existing environment.

## 6. Obtain and verify independent application scaffolds

Use actual URLs/revisions recorded in the implemented `docs/repositories.md`. Set the variables below from that record; names alone do not establish URLs. Commands intentionally fail if values are missing:

```bash
mkdir -p services
git clone "${BACKEND_REPOSITORY_URL:?set the verified backend URL}" services/price-crawler-v2-backend
git clone "${FRONTEND_REPOSITORY_URL:?set the verified frontend URL}" services/price-crawler-v2-frontend
git -C services/price-crawler-v2-backend checkout --detach "${BACKEND_REVISION:?set the recorded commit}"
git -C services/price-crawler-v2-frontend checkout --detach "${FRONTEND_REVISION:?set the recorded commit}"
git check-ignore services/price-crawler-v2-backend/ services/price-crawler-v2-frontend/
```

If local checkouts already exist, inspect their remote and revision instead of cloning over them. Each must have an independent Git root. The coordination Git index must contain no application files or submodule entries under `services/`.

In the backend checkout, run:

```bash
go build ./cmd/api ./cmd/worker
go vet ./...
```

In the frontend checkout, run:

```bash
npm ci
npm run build
npm run lint
```

Expected: the backend has one module and two buildable scaffold commands with documented shared `internal/` ownership; the frontend is a buildable React/Vite/TypeScript shell. No monitoring features, database connection, authentication, live collection, charts or dashboards are claimed. Verify each repository-owned Dockerfile builds using its documented target and version pins; do not wire application stubs into the database-only Compose acceptance path.

## 7. Complete source and academic evidence

Perform the initial source investigation using [the evidence contract](contracts/delivery-evidence.md). Record actual HTTP/policy/discovery/extraction attempts, per-domain timing, artifacts and Admin assessment status. All dimensions need an explicit outcome; unresolved feasibility needs a responsible person and next action. This guide does not approve a candidate or prove access.

Have one team member other than the setup author reproduce steps 1–4 from a clean checkout/fresh local volume and inspect step 6. Record performer/date/environment, observed results and any documentation fixes. Build `docs/sprints/sprint-02.md` with both academic mappings, retained sanitized evidence, actual repository URLs/revisions, tests and limitations. Missing GitHub artifacts, failed database checks or absent independent reproduction must remain visible rather than be marked passed.

Stop local services when finished using `bash scripts/db.sh stop` or `down`; retain the volume for ordinary later work.
