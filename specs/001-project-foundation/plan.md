# Implementation Plan: Sprint 2 — Project Foundation and Initial Database

**Branch**: `main` | **Date**: 2026-11-17 | **Spec**: [spec.md](spec.md)

**Input**: Clarified Sprint 2 specification and the approved architecture in price-crawler.md §8. The setup helper returned feature identifier `001-project-foundation` as `BRANCH`; the actual Git branch remains `main`. No branch was created by this workflow.

## Summary

Deliver an initial, reproducible MongoDB foundation for Sprint 3 monitoring CRUD, an initial scaffold in two independently versioned application repositories, and truthful academic evidence. This repository owns shared Compose, database tooling, model documentation and cross-repository setup. The backend repository owns one Go module with API and worker/scheduler entry points; the frontend repository owns one React/Vite/TypeScript application.

Use three collections, strict validators, named uniqueness indexes, explicit rerunnable initialization, separate insert-only fixture seeding and verification. Prove persistence through a run-specific sample recovered after container recreation without initialization or reseeding. Perform the initial real-source investigation as implementation work, preserving failed/unresolved findings. This planning workflow does not perform that investigation or claim database acceptance.

## Technical Context

**Language/Version**: Bash and mongosh JavaScript for database operations; Go 1.26.11 baseline for the backend scaffold; Node 24 LTS for the frontend scaffold. Pin an available exact Node patch when implementing and record it. React 19.3.1, Vite 8.3.8 and TypeScript 7.0.2 are the researched starter baseline; retain exact resolved dependencies and npm lockfile. See [research.md](research.md) for sources and version policy.

**Primary Dependencies**: Docker Engine/Desktop with Compose v2 supporting `up --wait`; official `mongo` 7.0 image, resolved to an exact patch and digest at implementation; bundled mongosh. The user selected 7.0 on 2026-11-18 after the 8.0 image could not run on the local kernel. Backend/frontend build tooling stays in its owning repository. Echo and Swaggo are approved API dependencies; Recharts, RabbitMQ and Keycloak remain approved future dependencies and do not authorize feature implementation now.

**Storage**: Standalone MongoDB, application database `price_crawler`, named volume `mongo_data` mounted at `/data/db`; collections `user_profiles`, `product_identities`, `monitorings`. No replica set, transactions, message broker or identity database is needed for Sprint 2 acceptance.

**Testing**: Container-backed database inspection, positive/negative write checks, sample-reference checks, rerun preservation and restart persistence. Backend build/vet for scaffold commands; frontend locked install/build/template lint. No tests merely asserting placeholder text or duplicating a directory tree. Include an isolated deterministic partial-initialization recovery scenario with a preserved sentinel and complete structure inspection after retry. An independent team member follows the corrected full quickstart only after the negative and fixture-compatibility suites pass (T023 → T019), recording the actual result. Pull requests validate coordination shell tooling and database suites through `.github/workflows/foundation.yml`; component-owned `validate.yml` workflows cover backend formatting/vet/build and frontend locked installation/lint/build. Resolve and pin workflow/tool dependencies during implementation; use isolated CI environments, temporary credentials and sanitized evidence, with no application checkouts needed by coordination CI. OpenAPI validation is explicitly deferred until an API contract exists. Record actual remote workflow outcomes or pending status rather than treating workflow files as proof of passing checks.

**Target Platform**: Local Linux containers through Docker Compose, Bash host tooling, Git; no production deployment. Database operations run inside its container. The user later added host port 27017 publication on all interfaces; the isolated test copy disables that publication.

**Project Type**: Coordination/documentation repository plus independent backend and frontend Git/GitHub repositories, locally checked out under ignored `services/`.

**Performance Goals**: Reliable, deterministic setup at demonstration scale; no unsupported latency, throughput or uptime promises. Real-source probes are sequential per domain with at least ten seconds between starts and stricter source limits taking precedence.

**Constraints**: No application authentication, API database connection, monitoring CRUD, complete crawler, discovery engine, dashboards or notifications. Preserve Keycloak ownership of credentials/roles and future token signature/issuer/audience/expiry checks. Infrastructure database credentials are separate from end-user authentication. No committed secrets, invented remote URLs, source findings or runtime results.

**Scale/Scope**: Three collections; seed two synthetic profiles, two canonical products and two monitorings by different owners of the same product. At least one investigated real source/category. Future 100-offer source limits and serial/parallel experiments are compatibility context only.

## Constitution Check

*Gate evaluated before research and re-evaluated after design. PASS means design compliance, not completed runtime acceptance.*

| Principle/gate | Before research | After design and verification obligations |
| --- | --- | --- |
| I. Working, Persistent Flows | PASS: Sprint 2 scope is database setup, not application flows. | PASS: quickstart requires actual initialization, validators/indexes, sample references and persistence; application integration remains Sprint 3. |
| II. Verification Proportionate to Risk | PASS: persistence and schema changes require integration verification. | PASS: negative cases, rerun checks, restart witness and independent reproduction are specified; real-source evidence remains separate from fixtures. |
| III. Security and Ownership | PASS: no protected application operations introduced. | PASS: local database access uses ignored credentials; personal fixture ownership is explicit; authenticated ownership/reference checks deferred to Sprint 3. |
| IV. Reproducible Operation | PASS: Compose and shared setup stay in this repository. | PASS: database-only setup needs no application checkouts; versions, local secrets, revisions and commands are documented. |
| V. Incremental, Evidence-Based Delivery | PASS: approved Sprint 2 boundaries retained. | PASS: three initial entities only; later services/contracts are not implemented; report records actual work and gaps. |
| Architecture/domain consistency | PASS: user clarified separate app repositories; API and crawler stay together in one backend module. | PASS: one backend, one frontend, approved stack, no organization model, no price stored on products/monitorings; observation/publication separation preserved. |

No constitutional exception is required. The four accepted clarifications are binding. The constitution's existing ratification-date TODO is not a Sprint 2 implementation blocker and is not assigned an invented date.

## Project Structure

### Documentation (this feature)

```text
specs/001-project-foundation/
├── spec.md
├── plan.md
├── research.md
├── data-model.md
├── quickstart.md
├── tasks.md             # generated by the task workflow
├── checklists/requirements.md
└── contracts/
    ├── local-database.md
    └── delivery-evidence.md
```

The implementation breakdown is in [tasks.md](tasks.md): 36 tasks (US1 9, US2 4, US3 5, US4 4, shared/final 14). Explicit prerequisites govern the cross-story T023 → T019 ordering; task numbering preserves story grouping. T033/T034 add proportionate CI, and T035/T036 perform final reconciliation/review.

### Source Code (repository root)

The following is the planned implementation layout, not a claim these files exist:

```text
.github/workflows/foundation.yml      # coordination pull-request lint/database suites
compose.yaml                         # Sprint 2: mongodb only
.env.example                         # non-secret settings and version pins
.gitignore                           # services/, .env, .secrets/, artifacts/
scripts/db.sh                        # documented database command interface
infra/mongodb/
├── bootstrap.js                      # authenticated shell connection helper
├── init.js                           # collection/validator/index reconciliation
├── seed.js                           # demonstration fixtures; insert-only upserts
├── verify.js                         # actual structure and behavior checks
└── persistence.js                    # write/snapshot and compare run-specific witness
docs/
├── data-model.md                      # implemented model; refer back to design
├── local-development.md              # setup and independent checkout ownership
├── repositories.md                   # actual remote URLs and revision manifest
├── research/real-source-feasibility.md
└── sprints/sprint-02.md               # academic report and curated evidence
artifacts/                            # ignored raw verification output; curate before reporting
.secrets/                             # ignored local database credentials
services/                             # ignored; neither submodules nor copied tracked source
├── price-crawler-v2-backend/           # independent Git/GitHub repository
│   ├── .github/workflows/validate.yml # backend pull-request checks
│   ├── go.mod
│   ├── cmd/api/main.go
│   ├── cmd/worker/main.go             # crawler + scheduler boundary
│   ├── internal/README.md            # shared private-package boundary
│   ├── testdata/README.md
│   ├── Dockerfile                    # separate api/worker build targets
│   ├── .dockerignore
│   └── README.md
└── price-crawler-v2-frontend/          # independent Git/GitHub repository
    ├── .github/workflows/validate.yml # frontend pull-request checks
    ├── package.json
    ├── package-lock.json
    ├── index.html
    ├── src/
    ├── public/
    ├── tsconfig*.json
    ├── vite.config.ts
    ├── Dockerfile
    ├── .dockerignore
    └── README.md
```

**Structure Decision**: Backend commands share one module and future domain/persistence code through `internal/`; do not prebuild empty controller/service/repository hierarchies. Scheduler responsibility lives with the worker entry point; no extra module is needed. Go command stubs must clearly identify scaffold status and must not expose pretend functional endpoints or collection loops. Frontend is a buildable starter shell without product features. Service build files belong to their repositories, but neither service is required by the initial database Compose file. Full final topology (API/frontend/worker, RabbitMQ, Keycloak plus its persistence, mock-store) is documented as deferred.

Confirm real service GitHub locations before choosing a public Go module import path. Repository names do not establish owner, URL, existence, permissions or publication. Implementation may create/clone repositories when authorized and accessible; otherwise report the missing GitHub artifacts as a delivery blocker rather than marking FR-001/FR-014 complete. Record immutable revisions for all three repositories in `docs/repositories.md`; ignored checkouts alone cannot be academic publication evidence. Follow the explicit Documentation Reconciliation Register below; the accepted user clarification is the authority for repository ownership.

### Documentation Reconciliation Register

Authority: the user-approved repository and infrastructure ownership answers recorded in Spec / Clarifications. They refine repository placement without changing the approved technology stack, domain rules or final deployment components.

| Target | Required disposition | Timing/evidence |
| --- | --- | --- |
| `price-crawler.md` §8 architecture table and repository-ownership paragraph | Name the backend as the shared API/crawler repository; distinguish the independent frontend and this coordination repository; document ignored local checkouts and shared setup ownership. | Aligned during resolution of CHK035; no repository existence/publication implied. |
| `price-crawler.md` §12.2 README obligation | Require actual URLs/revisions for all three repositories and distinguish shared versus component setup documentation. | Aligned during resolution of CHK035. |
| Coordination `README.md` | Replace its title-only baseline with project entry point, repository responsibility map, local checkout paths and links to shared setup/model/evidence. | Implementation deliverable; actual URLs and runnable commands only when available. |
| `docs/local-development.md` | Document database-only setup without app checkouts, separate repository acquisition/revisions, shared Compose ownership and component-owned builds. | New implementation document; no completed setup claimed now. |
| `docs/repositories.md` | Record all three actual remotes, immutable revisions and access/publication evidence. | New implementation document; unknown values stay pending. |
| Backend `services/price-crawler-v2-backend/README.md` | Explain the single module, API/worker entry points, shared internals and repository-owned build commands; link to coordination setup. | Implementation in the independent backend repository. |
| Frontend `services/price-crawler-v2-frontend/README.md` | Explain the single frontend, repository-owned build commands and coordination setup location. | Implementation in the independent frontend repository. |
| `docs/sprints/sprint-02.md` | Record the accepted boundary change, affected documents, actual delivered revisions and remaining gaps. | Implementation evidence; follow the delivery-evidence contract. |
| `.specify/memory/constitution.md` / Architecture and Domain Constraints | Reviewed: no change. One modular backend with API/worker and one frontend remain intact; separate Git repositories do not change that architecture. | No governance amendment or ratification-date change required. |
| `GLOSSARY.md`, `docs/adr/0001-separar-observacao-e-publicacao.md`, `price-crawler.md` §§1 and 9 | Reviewed: no change for this decision. Application/domain identity, logical model and observation/publication separation are independent of repository placement. | Preserve approved domain content. |
| `requisitos.md`, `requisitos-por-sprint.md` | Reviewed: no change. Preserve academic wording; the sprint report maps the distributed repository evidence to it. | Do not rewrite academic requirements. |

## Phase 0 — Research Decisions

Completed design research is in [research.md](research.md). It resolves initialization lifecycle, schema/index semantics, persistence verification, repository/build boundaries, version policy and research evidence handling. Primary documentation was consulted; this is technical design research, not evidence that a candidate store works.

No blocking design clarification remains. Exact available image/Node patches and digests are resolved and committed during implementation, before reproducibility can pass. Unknown service URLs, contributor names and Admin evaluation identities are real delivery inputs, not values to invent.

## Phase 1 — Design and Validation

- [data-model.md](data-model.md) defines exact initial field types, required values, relationships, validators, indexes, sample boundaries and future lifecycle compatibility.
- [contracts/local-database.md](contracts/local-database.md) defines the local operational interface and error behavior. This sprint exposes no REST endpoints, so it generates no monitoring API/OpenAPI contract. Future `/api/v1` contracts remain generated with Swaggo when implemented and validated in CI.
- [contracts/delivery-evidence.md](contracts/delivery-evidence.md) defines cross-repository provenance, academic report fields and source investigation evidence.
- [quickstart.md](quickstart.md) provides commands to validate the future implementation, explicitly labeled unexecuted.

Implementation order: establish repository/configuration boundaries and exact version pins; implement collection initialization; add separate fixtures and verification; prove rerun and persistence behavior; create/build service scaffolds in their own repositories; investigate a real source under policy; obtain independent reproduction and curate the report. This is sequencing guidance, not a generated task list.

| Requirements | Planned validation/evidence |
| --- | --- |
| FR-001–FR-003 | Independent repository checks, README/model review, ignored service paths, actual remotes and revisions. |
| FR-004–FR-008 | Three-collection inventory, strict validators, named indexes, duplicate/invalid rejection, fixture reference checks; no implied cross-document or role enforcement. |
| FR-009–FR-010 | Fresh setup, rerun without data loss, run-specific restart witness, missing-secret/unready-database failure, deterministic partial-initialization recovery and independent teammate execution after full verification. |
| FR-011 | Model review traces all four future monitoring operations and deletion/recreation contract without implementing them. |
| FR-012–FR-013 | Dated source matrix, HTTP artifacts or failures, payment/identity/stock/discovery checks, terms/robots/limits, Admin status and risk follow-up. |
| FR-014–FR-015 | Two academic requirement mappings, actual evidence, all repository revisions, limitations and truthful acceptance decision. |

Post-design constitution gate: PASS. Runtime verification, pull-request workflow outcomes, source investigation and GitHub publication are still implementation deliverables. No application code, containers, migrations, task list or later-sprint specification is generated by this plan.
