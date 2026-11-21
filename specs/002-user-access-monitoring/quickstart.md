# Sprint 3 Local Validation Guide

These are acceptance instructions for the planned implementation. The Make targets become runnable once the implementation is present in the recorded checkouts.

## Start from documented inputs

1. Obtain the coordination, backend and frontend checkouts at the three tested revisions. Place the service checkouts under `services/` as described in the [repository inventory](../../docs/repositories.md). Install GNU Make, Docker Engine, Compose and the Go, Node and npm versions from the [local setup](../../docs/local-development.md).
2. Run the targets below from the coordination checkout. Follow any setup prompts for missing local configuration. Use the same Compose project, volume and credentials for an existing Sprint 2 database. On a migration run, verify a recorded Sprint 2 data witness after startup and before seeding.
3. Fresh identity storage imports the complete Keycloak realm. If startup reports a mismatch in an existing realm, follow the documented administrator corrections in the Keycloak console while retaining its accounts and role assignments. Prepare two entrepreneurs by promoting separate accounts in the console. Also prepare manager and administrator accounts that lack the entrepreneur role for the access matrix.

```sh
make setup
make build
make run-db
make init-db
make seed-db
make verify-db
make run-all
```

Use the database fixtures for canonical products and actual Keycloak registration for identity tests. To bring up the API and frontend in stages, use `make run-api` followed by `make run-frontend` in place of `make run-all`. See the [local command contract](plan.md#local-command-contract) for expected behavior.

## Demonstrate the six Sprint 3 obligations

1. **Connection and registration.** Open the documented frontend URL, register with valid details in the hosted Keycloak form, and sign in. As the US1 checkpoint, record elapsed time from registration start through first access and verify it is under five minutes. Record a sanitized persistence witness for one subject and profile ID. Repeat sign-in, confirm the same profile ID and exactly one stored profile, and record the result before the US2 checkpoint. Verify incomplete or duplicate registration and invalid credentials produce clear failures.
2. **Roles.** At the US2 checkpoint, call `GET /api/v1/me` as a visitor and as each project role. Verify visitor denial and successful reads of each authenticated user's own profile. Verify console promotion takes effect after fresh sign-in and preserves the profile ID. Check that an app role alone provides no console authority. Check selector and monitoring permissions with the live US3 routes in the next step.
3. **CRUD.** As entrepreneur A, select a canonical product, create a monitoring, open list and detail, deactivate and reactivate. The inactive pair still rejects duplicate creation. As entrepreneur B, create a monitoring for the same product. Verify each can list only their own and receives the standard missing response when attempting to read, update or delete the other's record. Verify concurrent duplicate creation, invalid product ID, absent product, invalid activation and failed writes leave valid data intact.
4. **Persistence and local execution.** Record a retained profile ID, retained monitoring ID and changed activation, deleted monitoring ID, and shared product ID. Restart using the full Compose stack before inspecting the witnesses, without initializing or seeding between observations:

   ```sh
   make stop-all
   make run-all
   ```

   Sign in again and confirm Keycloak accounts and roles persisted, the same profile and changed monitoring return, the deleted monitoring remains absent, and the shared product and other owner's record remain available. Recreate the deleted owner/product pair and check it receives a fresh ID. Exercise database and login dependency outages on an isolated stack, then verify recovery and absence of duplicates.
5. **Repeatability and evidence.** Ask a teammate to repeat the clean setup and demo from the recorded revisions. Run `make test` for component and contract checks, including controlled verifier tests for expired, wrong-issuer and wrong-audience tokens. Run `make test-integration` for the Sprint 2 regression and the Go suite against an isolated API, Keycloak and MongoDB stack. The suite signs in with disposable Keycloak users and checks missing and malformed credentials, role changes, owner isolation, CRUD rules, and restart persistence. Record the run date, environment, exact three source revisions, commands, outcomes, redacted evidence, bugs, retests and unresolved items. Map results to all six obligations in `delivery-evidence.md` within this feature directory. Record pre-board feedback if received and identify its absence otherwise.

See the [browser flow](contracts/ui.md) and [data model](data-model.md) for expected behavior. A pending or failed mandatory check keeps the corresponding obligation open.

The integration target supplies `INTEGRATION_TEST_` settings to the host Go runner from its own isolated stack. Use the [runner contract](plan.md#go-integration-runner) when diagnosing connection or issuer failures.
