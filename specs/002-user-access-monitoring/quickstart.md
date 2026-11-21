# Sprint 3 Local Validation Guide

These are acceptance instructions for the planned implementation. The Make targets become runnable once the implementation is present in the recorded checkouts.

## Start from documented inputs

1. Obtain the coordination, backend and frontend checkouts at the three tested revisions. Place the service checkouts under `services/` as described in the [repository inventory](../../docs/repositories.md). Install GNU Make, Docker Engine, Compose and the Go, Node and npm versions from the [local setup](../../docs/local-development.md).
2. Run the targets below from the coordination checkout. Follow any setup prompts for missing local configuration. Use the same Compose project, volume and credentials for an existing Sprint 2 database. On a migration run, verify a recorded Sprint 2 data witness after startup and before seeding.
3. After startup, use the bootstrapped Keycloak realm and administrator. Prepare two entrepreneurs by promoting separate accounts in Keycloak. Also prepare manager and administrator accounts that lack the entrepreneur role for the access matrix.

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

1. **Connection and registration.** Open the documented frontend URL, register with valid details in Keycloak, and sign in. Record elapsed time from registration start through first access. Verify the profile through the application and record a sanitized persistence witness for one subject and profile ID. Repeat sign-in and confirm the same profile ID and one record. Verify incomplete/duplicate registration and invalid credentials produce clear failures.
2. **Roles.** Test visitor, consumer, entrepreneur, manager and administrator sessions against the [access matrix](contracts/api.md). Verify console promotion takes effect after fresh sign-in and preserves the profile ID. Verify API denial of missing, invalid, wrong-issuer, wrong-audience and expired credentials with controlled integration test inputs. Check that an app role alone provides no console authority.
3. **CRUD.** As entrepreneur A, select a canonical product, create a monitoring, open list and detail, deactivate and reactivate. The inactive pair still rejects duplicate creation. As entrepreneur B, create a monitoring for the same product. Verify each can list only their own and receives the standard missing response when attempting to read, update or delete the other's record. Verify concurrent duplicate creation, invalid product ID, absent product, invalid activation and failed writes leave valid data intact.
4. **Persistence and local execution.** Record a retained profile ID, retained monitoring ID and changed activation, deleted monitoring ID, and shared product ID. Restart using the full Compose stack before inspecting the witnesses, without initializing or seeding between observations:

   ```sh
   make stop-all
   make run-all
   ```

   Sign in again and confirm Keycloak accounts and roles persisted, the same profile and changed monitoring return, the deleted monitoring remains absent, and the shared product and other owner's record remain available. Recreate the deleted owner/product pair and check it receives a fresh ID. Exercise database and login dependency outages on an isolated stack, then verify recovery and absence of duplicates.
5. **Repeatability and evidence.** Ask a teammate to repeat the clean setup and demo from the recorded revisions. Run `make test` for component and contract checks and `make test-integration` for the isolated Sprint 2 database regression and Sprint 3 integration checks. Record the run date, environment, exact three source revisions, commands, outcomes, redacted evidence, bugs, retests and unresolved items. Map results to all six obligations. Record pre-board feedback if received and identify its absence otherwise.

See the [browser flow](contracts/ui.md) and [data model](data-model.md) for expected behavior. A pending or failed mandatory check keeps the corresponding obligation open.
