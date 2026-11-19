# Local Database Operations Contract

Status: planned interface for Sprint 2 implementation. Commands below do not exist yet. This contract covers local administration, not REST APIs or end-user authentication.

## Configuration and ownership

The current repository owns `compose.yaml`, `.env.example`, `scripts/db.sh` and `infra/mongodb/`. Commands resolve paths relative to this repository, independent of the caller's current directory. Read optional non-secret local configuration from ignored `.env`; do not execute it as arbitrary shell code. Compose project name is stable (`price-crawler-v2`), service name `mongodb`, named volume `mongo_data`, database `price_crawler`.

| Setting/material | Meaning |
| --- | --- |
| `MONGO_IMAGE` | Exact official mongo 7.0 patch plus immutable digest, committed in `.env.example`. No floating `latest`. |
| `MONGO_INITDB_ROOT_USERNAME` | Local administrative username; documented non-secret default `local_admin`. |
| `.secrets/mongo-root-password` | Nonempty ignored local secret file, mounted as Compose secret. No committed default password. |
| `MONGO_INITDB_ROOT_PASSWORD_FILE` | Container path `/run/secrets/mongo_root_password`, referencing that secret file. |
| `MONGO_DATABASE` | Fixed initial database name `price_crawler`; commands reject accidental alternate targets. |
| `artifacts/` | Ignored snapshots and raw verification output; retained evidence is curated into the sprint documentation. |

Mount schema/seed/verification scripts read-only into the database container. Shell operations authenticate using a helper reading the mounted secret. Do not place passwords in printed command arguments, logs or committed files. These credentials administer local MongoDB; they are not Keycloak credentials or application users. The user later added host port 27017 publication on all interfaces; the isolated test harness disables it in its temporary copy. Future application services join the shared Compose network when implemented.

Healthcheck performs an authenticated ping. Up/start waits for readiness with a bounded 120-second deadline, then fails nonzero if unavailable. Container running status alone is not success. Changing bootstrap credentials after initialization does not update the stored account: diagnose credential mismatch without automatically erasing storage.

## Command interface

Invoke `bash scripts/db.sh ACTION [ARGUMENT]` from the coordination checkout. All output identifies the action and result without secrets. Exit code 0 means that action succeeded; 1 means an operational/verification failure; 2 means invalid input, missing configuration or unsupported action. Catch expected negative-write failures specifically; unrelated errors must fail verification.

| Action | Preconditions | Result and side effects |
| --- | --- | --- |
| `up` | Docker/Compose available, pinned image and secret configured. | Create/start mongodb, retain named volume, wait for readiness. No schema initialization or seeding. |
| `status` | Docker available. | Display container/readiness status and actual server, mongosh and Compose versions; fail if unhealthy/unreachable. |
| `init` | Ready authenticated database. | Create missing collections, reconcile validators and ensure named indexes from data-model.md. Never seed or drop data. Fail on incompatible index definitions or dirty data; report reconciliation/validation failure, not success. |
| `seed` | Initialized database. | Preflight against Data Model / Fixture compatibility and reseeding rules, then insert missing fixtures with insert-only upserts. Preserve compatible edits and timestamps; fail on fixed-identity/reference or reserved-key collisions without repair. |
| `verify` | Initialized and seeded database. | Inspect actual schemas/indexes, validate sample references, exercise valid and expected-invalid writes with run-scoped temporary data, and record outcomes. Clean only this run's temporary records. No hidden init/seed. |
| `snapshot PATH` | Initialized/seeded database; writable output under ignored artifacts/. | Insert a run-specific synthetic owner/monitoring referencing a sample product, record those linked documents in canonical Extended JSON at PATH. Use a new path; reject accidental overwrite. |
| `assert-snapshot PATH` | Ready database and existing readable snapshot. | Compare the exact persisted linked documents with PATH; fail on missing or altered content. Read-only; never initialize, seed or repair. |
| `stop` | Existing container. | Stop MongoDB without deleting container or storage. |
| `start` | Existing container. | Start existing container and wait for readiness without init/seed. |
| `down` | Compose project exists. | Remove project containers/network while retaining the named volume. No `--volumes` option. |
| `reset --confirm price_crawler` | Explicit destructive invocation and exact confirmation argument. | Separately documented removal of this project's MongoDB volume. Must never be invoked by up/init/seed/verify or persistence checks. |

For `init`, create a collection with its validator if absent; for an existing collection, inspect and apply the expected validator using an explicit alteration. Check existing records against the schema before reporting success, since changing a validator alone does not validate them retroactively. Reapplying matching indexes succeeds; conflicting definitions/data fail without automatic deletion. A failed partial init is safe to retry after diagnosed correction.

For `verify`, retain a structured per-case summary including actual error category for rejected writes, collection/index definitions and fixture-reference results. Do not accept “any error” as expected validation. Include required-field/type cases across all three collections and an invalid update as well as inserts. Verify duplicate-pair rejection when inactive and cross-owner acceptance without altering persistent demonstration records.

Fixture compatibility follows [the explicit data-model rules](../data-model.md#fixture-compatibility-and-reseeding-rules): schema-valid name/email, normalized-title and activation edits are preserved; manifest identity/reference fields remain fixed. Existing valid timestamps are retained, with modification time no earlier than creation time. Preflight all manifest records before insertion; on incompatibility return exit code 1 with record/field identifiers and no fixture writes. Later operational failures may leave only newly inserted records and must be reported as incomplete, safely retryable work. Verification must cover preservation of compatible edits and rejection of identity/reference collisions using isolated records, without modifying demonstration data to its defaults.

## Restart evidence protocol

1. Initialize/seed and verify once.
2. Run `snapshot` to create fresh, run-specific records and save exact content outside the database.
3. Run `down`, retaining `mongo_data`, then `up`; alternatively exercise stop/start as an additional check.
4. Before any `init` or `seed`, run `assert-snapshot` and capture its result.
5. Run verification again and record database version, volume identity, dates and commands.

An empty volume, missing witness or changed content is failure. Reseeding after restart cannot substitute for persistence. A reset or any volume removal invalidates that run's persistence evidence.

## Application interfaces

No HTTP endpoints, authentication contracts or monitoring CRUD contracts are introduced in Sprint 2. Future API remains Go + Echo at `/api/v1`, with Swaggo-generated OpenAPI validated in CI. The backend API and worker share the same module and internal domain rules, but this database administration interface is not the future application's persistence interface.
