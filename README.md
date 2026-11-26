# Price Crawler — project coordination

This repository coordinates the local MongoDB, Keycloak, API and frontend stack across independently versioned repositories. Database setup does not require either application checkout.

Price Crawler aims to track and compare product prices while preserving each user’s monitoring ownership. The initial foundation uses MongoDB, Go and React/Vite/TypeScript.

Start with [local development](docs/local-development.md), [repository locations](docs/repositories.md), and the [initial data model](specs/001-project-foundation/data-model.md). Current implementation tasks and acceptance status are in [the access and monitoring plan](specs/002-user-access-monitoring/tasks.md); actual validation is recorded in [delivery evidence](specs/002-user-access-monitoring/delivery-evidence.md).

The six responsibility areas are database/operations, backend API, background worker, frontend, source feasibility, and project coordination/evidence. Contributor assignments are pending; no identities are implied by these areas.

Pull-request validation is defined in each owning repository; see the [sprint report](docs/sprints/sprint-02.md) for results and limitations. The application repositories and exact reviewed revisions are listed in [repository locations](docs/repositories.md).

Run `make setup`, `make build`, `make run-db`, `make init-db`, `make seed-db`, and `make run-all` for a fresh stack. Use `make run-api` and `make run-frontend` for staged startup; `make stop-all` retains data. Run `make test-integration` for isolated database and API integration checks. See [local development](docs/local-development.md) for prerequisites, credentials and restart instructions.
