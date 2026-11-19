# Local development inputs

The repository selects Go 1.26.11 and Node 24.11.1 with asdf via `.tool-versions`. Install them with `asdf install`; Install npm 11.19.1 separately; Node 24.11.1 bundles npm 11.6.2. Go 1.26.11 was installed with asdf and its download checksum verified. The backend and frontend build checks are recorded in the foundation evidence.

The selected MongoDB image is `mongo:7.0.48@sha256:884c055bff8b7144ca44830d01826facd3083b33c4dea44b94a1476c62de3c32`. On 2026-11-18, registry metadata identified the exact version and multi-platform index digest. The user selected MongoDB 7 after the previously selected 8.0.38 refused to start on Linux 6.19.14 due to the [MongoDB kernel incompatibility](https://jira.mongodb.org/browse/SERVER-121912). On that kernel an isolated Compose project started 7.0.48, passed the authenticated healthcheck, and rejected a healthcheck using an invalid username. The subsequent full lifecycle and model checks are recorded in the foundation and model evidence.

On 2026-11-18, a temporary copy of the lifecycle script using a separate Compose project passed `up`, `status`, `stop`, `start`, and `down`/`up`; a test witness survived container recreation. Status failed while stopped, and an explicitly confirmed reset removed only the isolated test volume. Shell checks also covered rejected reset arguments, a missing secret, an alternate database name, and a configuration injection attempt. The later fixture and lifecycle acceptance suites passed; see the retained evidence.

On 2026-11-18, initialization against a separate MongoDB 7.0.48 test volume created the three collections, validators and indexes, succeeded on rerun and recovered from a partially initialized state while retaining a sentinel. It rejected an invalid insert, invalid existing data, a conflicting named index and duplicate values preventing unique index creation; the conflicting data and index were preserved. The later fixture and lifecycle acceptance results are retained separately.

The researched Go and Node major baselines need no compatibility adjustment at this stage. See [repository inventory](repositories.md) for the independent checkouts. Database setup instructions follow below. `.env.example` contains no secrets.

## Database setup

Requires Docker Engine, Compose, Bash and OpenSSL. From the coordination checkout, on a fresh environment only:

```sh
cp .env.example .env
mkdir -p .secrets artifacts
chmod 700 .secrets
umask 077
openssl rand -hex 32 > .secrets/mongo-root-password
chmod 444 .secrets/mongo-root-password
bash scripts/db.sh up
bash scripts/db.sh init
bash scripts/db.sh seed
bash scripts/db.sh verify
```

The credential is local database administration material, not an application user. Never replace it to rotate an existing database: the stored credential will remain unchanged. Compose publishes MongoDB on host port 27017 on all host interfaces. Access requires the local database credentials; use a host firewall or restrict the Compose binding if access from other machines is not intended. Run `bash scripts/db.sh status` to inspect readiness and versions.

## Rerun and restart

Use a new path below ignored `artifacts/` for each snapshot. Snapshots create synthetic witness records and include the demonstration fixtures; preserve them as local data.

```sh
bash scripts/db.sh snapshot artifacts/before-rerun.json
bash scripts/db.sh init
bash scripts/db.sh seed
bash scripts/db.sh assert-snapshot artifacts/before-rerun.json
bash scripts/db.sh snapshot artifacts/before-restart.json
bash scripts/db.sh down
bash scripts/db.sh up
bash scripts/db.sh assert-snapshot artifacts/before-restart.json
bash scripts/db.sh verify
```

`down` retains the volume; `stop` and `start` retain the container and volume. Do not seed or initialize between restart and comparison. If comparison fails, investigate without resetting data. The separate destructive `bash scripts/db.sh reset --confirm price_crawler` removes the local volume and all its data; use only when deliberately discarding it. The isolated acceptance harness `bash tests/integration/db-lifecycle.sh` uses a separate temporary Compose project, disables host port publishing in its temporary copy, runs the fixture compatibility suite, and removes only its own volume.

## Application checkouts

Acquire the two independent repositories using their actual origins in [repositories.md](repositories.md); inspect an existing checkout before cloning. The local `services/` directory is ignored by this coordination repository. Use the recorded revisions for published scaffolds; later workflow changes remain local until reviewed and published.

```sh
git clone git@github.com:ravilock/price-crawler-v2-backend.git services/price-crawler-v2-backend
git clone git@github.com:ravilock/price-crawler-v2-frontend.git services/price-crawler-v2-frontend
cd services/price-crawler-v2-backend
go build ./cmd/api ./cmd/worker
go vet ./...
cd ../price-crawler-v2-frontend
npm ci
npm run build
npm run lint
```

See each checkout's README for Docker builds. The researched TypeScript 7.0.2 baseline conflicts with the available `typescript-eslint` peer dependency; the scaffold selects TypeScript 6.0.3 with typescript-eslint 8.73.0 instead. Runtime/build evidence and outstanding limitations are recorded in [foundation evidence](sprints/evidence/sprint-02/foundation.md). Full negative database verification passed as recorded in [model evidence](sprints/evidence/sprint-02/model.md); this foundation does not claim authenticated CRUD or complete sprint acceptance.
