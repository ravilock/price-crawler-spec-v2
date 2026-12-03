# Local development inputs

The repository selects Go 1.26.11 and Node 24.11.1 with asdf via `.tool-versions`. Install them with `asdf install`; Install npm 11.19.1 separately; Node 24.11.1 bundles npm 11.6.2. Go 1.26.11 was installed with asdf and its download checksum verified. The backend and frontend build checks are recorded in the foundation evidence.

The selected MongoDB image uses the `mongo:7.0.48` tag. MongoDB 8.0.38 did not start on Linux 6.19.14 due to a [kernel incompatibility](https://jira.mongodb.org/browse/SERVER-121912). An isolated Compose project started MongoDB 7.0.48 on that kernel. Its healthcheck passed with valid credentials and rejected invalid credentials. The foundation and model evidence records the lifecycle and model checks.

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

`down` removes the MongoDB container and retains its volume. `stop` and `start` retain both. Compare snapshots before seeding or initializing again. If comparison fails, investigate before proceeding. The separate destructive `bash scripts/db.sh reset --confirm price_crawler` removes the selected project's MongoDB volume and its data. `make test-db` uses a temporary Compose project, an automatically assigned loopback port, and its own volume. It runs the fixture compatibility suite and cleans up its project.

## Application checkouts

Acquire the two independent repositories using their origins in [repositories.md](repositories.md). The local `services/` directory is ignored by the coordination repository. Keep existing independent checkouts and set `BACKEND_DIR` and `FRONTEND_DIR` in `.env` if they use other paths. The defaults are:

```sh
git clone git@github.com:ravilock/price-crawler-v2-backend.git services/backend
git clone git@github.com:ravilock/price-crawler-v2-frontend.git services/frontend
```

The frontend uses TypeScript 6.0.3 with typescript-eslint 8.73.0. The researched TypeScript 7.0.2 version conflicts with the available typescript-eslint peer dependency. See the [Sprint 2 foundation evidence](sprints/evidence/sprint-02/foundation.md) and [model evidence](sprints/evidence/sprint-02/model.md) for earlier runtime and database checks.

## API-only development

The API targets need the backend checkout only. They do not need a frontend checkout or Node.

1. Run `make setup-api`. This installs the backend Go tools and pulls the API images.
2. Run `make build-api`.
3. Run `make run-db`, `make init-db`, and `make verify-db`.
4. Run `make run-api`. This starts Keycloak, checks its setup, and starts the API.
5. Run `make test-api`. This runs the Go tests, lint, and the Swagger contract check.

The default API address is `http://127.0.0.1:8082`. The public readiness route is `/readyz/public`. The combined `/readyz` route also checks Keycloak.

`make test-db` runs the database lifecycle test. `make test-integration` runs that test and starts a temporary stack for the Go integration suite. `make test-e2e` starts the stack with the broker and two worker containers. It runs the controlled end-to-end collection test through the real API and broker. None of these targets needs a frontend checkout.

## Catalog source configuration

Only a project Admin with local MongoDB administrative access applies a live source policy.
Keep the independent approval record in `.secrets/catalog-source-approval.json`.
Keep the proposed policy in a separate local file.
Run `make configure-catalog-sources SOURCE_FILE=<approved-local-file>`.
A denied request makes no policy change.
[Catalog source policy](catalog-source-policy.md).

## Upgrade with retained storage

1. Start the existing database with `make run-db`.
2. Run `make init-db` with the existing credentials.
3. Run `make init-db` again.
4. Run `make verify-db`.

The upgrade keeps documents, indexes, credentials, and the existing application account.
The command adds the Sprint 4 and Sprint 5 catalog permissions to an exact earlier role.
It stops on a custom grant and reports the difference.
A partial setup or an unexpected index fails the check.
[Backend quickstart](../specs/003-catalog-comparison/quickstart.md).

## Scheduled collection and worker

The stack adds a broker, a worker, and a cron service.
The worker consumes the shared queue and recovers saved jobs every ten seconds.
The cron service starts two one-shot scans on `*/5 * * * *` in UTC.
The scans are `scan-discovery` and `scan-offers`.
The scans save an intent and send only its job ID.
The worker uses the same image as the cron service.

Run one scan by hand:

```sh
docker compose exec -T worker /worker scan-discovery
docker compose exec -T worker /worker scan-offers
```

For a Kubernetes demo, use two CronJobs.
Use the worker image and the schedule `*/5 * * * *`.
Use the time zone `Etc/UTC`.
Use the concurrency policy `Forbid`.
The [validation guide](../specs/004-collection-operational-review/quickstart.md) gives the CronJob settings, the start-now commands, and the separate approved live walkthrough.

## Start the local foundation

With the pinned Go, Node, and npm versions selected, install GNU Make, Docker Engine with Compose, Bash, OpenSSL, and Python 3. Run from the coordination checkout:

```sh
make setup
make build
make run-db
make init-db
make seed-db
make verify-db
make run-all
```

`make setup` prepares missing local files and installs dependencies and CLI tools. It preserves existing password files, and it requires the original credentials when storage already exists. `make init-db` uses the MongoDB administrator credential to apply the existing schema and provision a restricted application account when `.secrets/mongo-app-password` is present. For an existing database with a recorded witness, run `bash scripts/db.sh assert-snapshot artifacts/sprint-02-before-compose-rename.json` after `make run-db` and before seeding.

Use `make run-api` to start the API and its dependencies, then `make run-frontend` for the browser. The default frontend, Keycloak, and API URLs are `http://127.0.0.1:8080`, `http://127.0.0.1:8081`, and `http://127.0.0.1:8082`. The API readiness endpoint is `/readyz`. `make stop-all` stops the stack and retains the MongoDB and identity data. Use `COMPOSE_PROJECT_NAME` and the host port settings in `.env` to select a separate workspace and bindings.

## Keycloak administration and existing realms

Open `http://127.0.0.1:8081/admin/` and sign into the `master` realm with `KEYCLOAK_ADMIN_USERNAME` and the password stored in `.secrets/keycloak-admin-password`. This account has console authority. The application client role `admin` grants only application permissions. Use a console administrator to open **Users → Role mapping → Assign role → Client roles**. Select the desired role from the `price-crawler-api` client, using the search or pagination controls to find it, then choose **Assign**.

On fresh identity storage Keycloak imports `infra/keycloak/price-crawler-realm.json`. The startup check reads the existing realm settings and reports any differences before the API or frontend starts. Use the `price-crawler` realm in the admin console to correct the reported settings:

- Under **Realm settings**, enable user registration, use email as username, disallow duplicate emails, and select RS256. Require first name, last name, and email for users under **User profile**.
- Under **Clients**, configure `price-crawler-spa` as a public client with standard flow and S256 PKCE. Disable implicit flow, direct access grants, and service accounts. Set the exact frontend origin and its `/` callback as the web origin and redirect URI. Keep `basic`, `profile`, `email`, and `roles` as default scopes with their access-token mappers. The `basic` scope supplies the stable `sub` claim. Add an Audience mapper to the SPA's dedicated scope with `price-crawler-api` as the included client audience and access-token inclusion enabled.
- For `price-crawler-api`, grant no login flows or service account and keep the client bearer-only. Define `end_user`, `entrepreneur`, `manager`, and `admin` as client roles. Under **Realm roles**, assign only `end_user` from the API client to `default-roles-price-crawler`. Review **Groups → Default groups** for any default assignments that could add roles.

Use `make check-realm` to verify a correction. Existing accounts and individual role assignments stay in PostgreSQL across restarts.

## Isolated integration checks

Run `make test-integration` from the coordination checkout. It runs the database regression and starts a separate Compose project for MongoDB, Keycloak, PostgreSQL and the API, then runs the backend Go integration suite on the host. The runner selects loopback ports, creates temporary credentials and removes its containers, volumes and credentials on exit. It does not start the frontend or use the development database. Port conflicts or readiness failures fail the run; rerun after resolving the conflict. Docker daemon access, the backend checkout, Go, Python and OpenSSL are required.

The lifecycle test stops dependencies and restarts the isolated stack without reinitializing storage. It checks recovery, retained identity and monitoring data, deletion and duplicate protection. For the browser-based clean setup and persistence demonstration, follow the [validation guide](../specs/002-user-access-monitoring/quickstart.md); automated checks do not replace that checkpoint.

## Continuous integration

Each repository runs its own checks on GitHub Actions.

The coordination workflow `.github/workflows/foundation.yml` runs five parallel jobs.
The jobs are shellcheck, database, unit, integration, and e2e.
The unit, integration, and e2e jobs check out the backend repository into `services/backend`.
The unit job installs the pinned lint and Swagger tools, then runs `make test-api`.
The integration job runs `make test-integration`.
The e2e job runs `make test-e2e`.

The backend workflow `.github/workflows/validate.yml` runs three parallel jobs.
The validate job runs formatting, vet, build, unit tests, lint, and the contract check.
The integration and e2e jobs check out the coordination repository and run its stack against the current backend checkout.
Set the `CI_REPO_TOKEN` repository secret when the other repository is private. The default token reads a public repository.

The cross-repository jobs select the other revision.
Set the `BACKEND_REF` or `COORDINATION_REF` repository variable to a branch, tag, or commit.
The default value is `main`.
The e2e job fails when the named test does not run. A missing test cannot pass the job.
The coordination e2e job needs the backend test file. Merge the backend change before the coordination change. Otherwise set `BACKEND_REF` to the compatible backend revision.

