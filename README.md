# Price Crawler — project coordination

This repository coordinates the local MongoDB foundation and the independently versioned backend and frontend scaffolds. Database setup does not require either application checkout.

Price Crawler aims to track and compare product prices while preserving each user’s monitoring ownership. The initial foundation uses MongoDB, Go and React/Vite/TypeScript.

Start with [local development](docs/local-development.md), [repository locations](docs/repositories.md), and the [initial data model](specs/001-project-foundation/data-model.md). Implementation tasks and acceptance status are in [the sprint plan](specs/001-project-foundation/tasks.md); actual validation is recorded in [foundation evidence](docs/sprints/evidence/sprint-02/foundation.md).

The six responsibility areas are database/operations, backend API, background worker, frontend, source feasibility, and project coordination/evidence. Contributor assignments are pending; no identities are implied by these areas.

Pull-request validation is defined in each owning repository; see the [sprint report](docs/sprints/sprint-02.md) for results and limitations. The application repositories and exact reviewed revisions are listed in [repository locations](docs/repositories.md).
