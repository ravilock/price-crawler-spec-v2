# Tasks: Sprint 2 — Project Foundation and Initial Database

**Input**: [spec.md](spec.md), [plan.md](plan.md), [research.md](research.md), [data-model.md](data-model.md), [contracts/](contracts/) and [quickstart.md](quickstart.md).
**Prerequisites**: Approved four clarifications and resolved CHK027/CHK035; constitution and requirements-quality checklists reviewed. Their checked state is not implementation evidence.
**Tests**: Included because FR-007–FR-010 and the acceptance scenarios explicitly require database verification, failure checks, rerun preservation and restart evidence. Scaffold checks use build/vet/lint, not bespoke tests of placeholder text. No application CRUD/authentication tests are introduced.
**Organization**: Shared setup/foundation first, then one phase per prioritized user story, followed by cross-cutting CI/review. There are 36 tasks: US1 9, US2 4, US3 5, US4 4, and shared/final work 14. All task markers begin unchecked. Explicit dependencies take precedence over numeric order: T019 follows T023, and CI tasks may start at their stated prerequisite gates.

## Format: `[ID] [P?] [Story] Description`

- `[P]` identifies tasks with disjoint files that may proceed together after their stated prerequisites. It does not authorize concurrent mutations of the same database, source probing outside its budget, or automatic agent delegation.
- `[US1]`–`[US4]` correspond to the specification's stories. Setup, foundational and final tasks have no story label.
- Paths are relative to the coordination repository root unless explicitly under an independent checkout. Feature references resolve relative to this file.

## Path Conventions and Inspected Baseline

- Coordination repository: shared `compose.yaml`, `scripts/`, `infra/`, `docs/` and this feature's design artifacts.
- Backend: independent Git root `services/price-crawler-v2-backend/`, observed configured origin `git@github.com:ravilock/price-crawler-v2-backend.git`.
- Frontend: independent Git root `services/price-crawler-v2-frontend/`, observed configured origin `git@github.com:ravilock/price-crawler-v2-frontend.git`.
- Both application checkouts exist and currently contain title-only READMEs; their observed clean local status and configured remotes are not proof of remote accessibility or publication. Preserve them; do not recreate/overwrite their Git histories.
- `services/` is currently untracked in the coordination repository and its root `.gitignore` is absent. Add the agreed ignore boundary before any staging. Do not introduce Git submodules.
- New files below are implementation targets, not artifacts created by task generation. Added per-collection schema files and integration scripts organize the already-approved initialization/verification responsibilities without creating application features.

## Phase 1: Setup (Shared Infrastructure)

**Purpose**: Preserve repository boundaries and resolve reproducible execution inputs.

- [X] T001 Add `/services/`, `/.env`, `/.secrets/` and `/artifacts/` exclusions in `.gitignore`, preserving any intervening edits; inspect existing application Git roots without staging their contents, and create planned `infra/mongodb/`, `scripts/`, `tests/integration/` and documentation directories only as needed.
- [X] T002 Inventory actual coordination/backend/frontend origins and current commit identifiers in `docs/repositories.md`; preserve the existing independent service checkouts and record remote accessibility/publication as unverified until T030 rather than inventing repository locations or completed evidence.
- [X] T003 Resolve an available exact MongoDB patch/image digest, Go 1.26.11 and an exact Node 24/npm patch baseline from `research.md`, recording available versions and documented compatibility adjustments in `.env.example` and `docs/local-development.md`; keep example settings non-secret and distinguish selected versions from successfully tested versions. MongoDB 7.0 supersedes the original 8.0 choice per the user's 2026-11-18 decision.

**Checkpoint**: Application source cannot accidentally enter the coordination Git index; actual repository and version inputs are recorded.

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: Provide the common local database environment and shared entity structures used by the first two stories. Complete this phase before story implementation.

- [X] T004 Define only the `mongodb` service in `compose.yaml` using the pinned image, database `price_crawler`, stable project name `price-crawler-v2`, named `mongo_data` volume at `/data/db`, read-only script mounts, ignored local password file through Compose secrets and an authenticated healthcheck; initially publish no host port and require no application checkout or future services (the user later added port 27017 publication).
- [X] T005 Implement credential-safe MongoDB connection handling in `infra/mongodb/bootstrap.js` and the configuration/lifecycle foundation in `scripts/db.sh`: parse non-secret local settings without evaluating arbitrary shell code, provide `up`, `status`, `stop`, `start`, `down`, enforce the 120-second readiness bound and contract exit codes, preserve volumes, and implement only explicitly confirmed `reset --confirm price_crawler` as the separate destructive path; never print credentials or automatically rotate/reset existing storage.
- [X] T006 [P] Define the `user_profiles` validator in `infra/mongodb/schemas/user-profile.js`: require `_id` as objectId, `keycloak_subject`, `name`, `email` as strings, and `created_at`/`updated_at` as dates; preserve the exact rules “Local stable identity; built-in unique index.”, “Nonblank, case-sensitive external subject; unique.”, “Nonblank display name.”, “Nonblank contact value; no unique index or email-verification claim.”, “Initial creation time.” and “Last modification time.”; use strict/error validation and reject undeclared fields, without introducing passwords, roles or organization data.
- [X] T007 [P] Define the `product_identities` validator in `infra/mongodb/schemas/product-identity.js`: require objectId `_id` (“Shared canonical product identity.”), string `title_normalized` (“Nonblank title; fixture writer trims, collapses whitespace and lowercases consistently. This does not establish identity matching.”), date `created_at`/`updated_at` (“Creation time.” / “Last modification time.”), and object `variant`/`packaging`; preserve optional string `brand`/`model` (“Nonblank when known.” / “Nonblank model/MPN when known.”), optional string `gtin` (“Preserve leading zeros; digits only with length 8, 12, 13 or 14 when supplied. Checksum/semantic identity verification belongs to catalogue/matching work, not this structural rule.”), variant rule “Required nonblank `description` string describing the specific variant, including an explicit standard variant when applicable.” and packaging rule “Required nonblank `description` string and BSON int `unit_count` ≥1. Description identifies relevant content/presentation; unit count alone is not package equivalence.”; use strict/error validation, declare nested fields and reject undeclared fields without adding prices/offers or automatic matching.
- [X] T008 [P] Define the `monitorings` validator in `infra/mongodb/schemas/monitoring.js`: require objectId `_id`, `owner_id`, `product_id`, boolean `active` and date `created_at`/`updated_at`; preserve “Monitoring identity.”, “Reference to exactly one `user_profiles._id`.”, “Reference to exactly one `product_identities._id`.”, “Explicit true/false; strings and numbers rejected.”, “Creation time.” and “Last modification time.”; use strict/error validation, reject undeclared fields and leave reference existence/entrepreneur authorization to sample checks and later application operations.
- [X] T009 [P] Define exact index specifications in `infra/mongodb/indexes.js`: retain each built-in `_id_`; add unique `uq_user_profiles_subject` on `{keycloak_subject: 1}`, unique `uq_monitorings_owner_product` on `{owner_id: 1, product_id: 1}` with “No partial filter or activation in the key.”, and nonunique `ix_monitorings_product` on `{product_id: 1}`; preserve “Use default simple/case-sensitive index semantics.” and “No TTL indexes”, without unique email/GTIN/title assumptions.
- [X] T010 Integrate T006–T009 into rerunnable `infra/mongodb/init.js` and its `init` dispatch in `scripts/db.sh`: apply “Dates are required, not strings.”, “Required text is a nonempty, non-whitespace string.” and “Optional fields are omitted when unknown, not stored as empty strings, fabricated values or null.”; declare `_id` and nested properties with `additionalProperties: false`, create missing collections, explicitly reconcile existing validators, inspect existing data before reporting success, and fail on conflicting indexes/data without drops, seed writes or destructive repair.

**Checkpoint**: Three shared entity structures, credential-safe connectivity and explicit initialization exist. This phase does not deliver authenticated application persistence.

## Phase 3: User Story 1 — Prepare a Persistent Local Foundation (Priority: P1) — MVP

**Goal**: Another member can initialize the local database, inspect the scaffold, preserve existing data on rerun and recover the same sample after restart.

**Independent Test**: From a clean checkout/fresh local storage, follow the documented setup without private instructions; initialize and inspect three collections, seed once, prove preservation on repeated setup and recover a run-specific witness after container recreation before init/seed. Inspect/build application scaffolds through their independent repositories.

### Verification Definition

- [X] T011 [US1] Define the database lifecycle acceptance harness in `tests/integration/db-lifecycle.sh` from `contracts/local-database.md` and quickstart steps 1–5 before implementing story-specific seed/snapshot behavior: assert actionable missing-config/unready-database failures, repeated setup preservation, changed-name/activation preservation, unchanged restart witness and volume retention; use isolated test records/configuration and never reset an existing teammate database. Include a deterministic partial-initialization case in an isolated test environment: prepare one expected collection with a valid sentinel record while leaving other required structures absent, run initialization, inspect all completed collections/validators/indexes, confirm the sentinel is unchanged, and repeat initialization to prove safe retry without destructive repair.

### Implementation

- [X] T012 [US1] Implement `infra/mongodb/seed.js` with a fixed manifest of two profiles, two products and two different-owner monitorings of the first product; preserve fixture rules “Fixture subjects visibly use `fixture:` prefix and identify no real Keycloak account.” and “Fixtures use reserved example addresses.”; implement Data Model / Fixture compatibility and reseeding rules exactly, including fixed identity/reference fields, schema-valid compatible edits, “Existing `created_at` and `updated_at` values are preserved for all entities and are not compared to generated seed timestamps; they must remain valid dates with `updated_at` no earlier than `created_at`.” and “A preflight incompatibility causes no fixture writes.”; use insert-only upserts, report later partial insertion failures safely and touch neither unrelated records nor persistence witnesses.
- [X] T013 [US1] Implement run-specific witness creation and canonical Extended JSON capture/comparison in `infra/mongodb/persistence.js`, covering the linked profile, monitoring and product; require a new ignored snapshot path, reject overwrite, missing records or altered content, and make comparison read-only with no hidden initialization, seed or repair.
- [X] T014 [US1] Complete `seed`, `snapshot`, `assert-snapshot` and core `verify` dispatch in `scripts/db.sh` and implement collection/validator/index inspection, valid writes, sample references and fixture inventory in `infra/mongodb/verify.js`; wire T011–T013 to contract exit codes and credential-safe output while reserving the full negative/compatibility suite for US2.
- [X] T015 [P] [US1] Build on the existing backend checkout in `services/price-crawler-v2-backend/go.mod`, `cmd/api/main.go`, `cmd/worker/main.go`, `internal/README.md`, `testdata/README.md`, `Dockerfile`, `.dockerignore` and `README.md`: use one module derived from the confirmed backend origin, pinned Go, separate clearly labeled scaffold commands, shared private-package ownership and API/worker build targets; add no application database connection, HTTP feature routes, authentication, scheduler behavior or crawler implementation.
- [X] T016 [P] [US1] Build the approved React/Vite/TypeScript starter in the existing `services/price-crawler-v2-frontend/` checkout, including `package.json`, `package-lock.json`, `index.html`, `src/`, `public/`, TypeScript/Vite configuration, `Dockerfile`, `.dockerignore` and `README.md`; pin the researched baseline and exact Node/npm version, provide build/lint commands and a clearly labeled starter shell without product features or API calls.
- [X] T017 [US1] Complete the coordination entry point in `README.md` and runnable instructions in `docs/local-development.md`: include actual team information when available, prerequisite/version/secret handling, database-only setup independent of app checkouts, independent repository acquisition and builds, six responsibility areas, ordinary restart/retry versus destructive reset, and links to model/provenance/evidence; treat missing identities as pending rather than invented.
- [X] T018 [US1] Run `tests/integration/db-lifecycle.sh`, backend build/vet, frontend locked install/build/lint and both repository-owned Dockerfile build checks; record actual dates, versions, commands, snapshots, retained volume identity and failures/corrections in `docs/sprints/evidence/sprint-02/foundation.md`, retaining sanitized evidence rather than references to ignored local artifacts alone.
- [X] T019 [US1] Reproduction: user waived the independent human requirement and authorized closure on 2026-11-18 based on the agent dry run in `docs/sprints/evidence/sprint-02/reproduction.md`. The dry run omitted changed-fixture edits, scaffold builds, and remote-clone verification; a teammate subsequently reproduced the database successfully as reported by the user on 2026-11-19; run details and full SC-001 scope remain unverified.

**Checkpoint**: T018 provides the first demonstrable local foundation and scaffold evidence. Full negative/compatibility verification completes in US2; independent reproduction T019 must wait for T023. T019 was closed by user waiver; SC-001 remains unverified pending details of the subsequently reported teammate reproduction and confirmation of its full scope. This demonstration alone is not full Sprint 2 academic acceptance.

## Phase 4: User Story 2 — Understand the Model for the First Functional Increment (Priority: P1)

**Goal**: The initial model is documented and demonstrably supports Sprint 3 without changing approved ownership, identity or lifecycle rules.

**Independent Test**: Review the documented model and actual structures, then assess valid/invalid database fixtures without application endpoints or screens; demonstrate every required rejection and preserve the correct enforcement boundary.

### Verification Definition

- [X] T020 [P] [US2] Extend `infra/mongodb/verify.js` with required-field/type and undeclared-field rejection across all three collections, an invalid update, duplicate subject rejection, duplicate owner/product rejection including inactive records, cross-owner acceptance, valid optional-identifier omission and broken-sample-reference detection; assert specific validation/uniqueness categories, fail on unrelated errors and clean only this run's temporary records.
- [X] T021 [P] [US2] Add seed compatibility verification in `tests/integration/fixture-rerun.sh` using run-scoped test manifests/records in the same three collections: preserve compatible name/email/title/activation edits and timestamps, reject invalid timestamps/schema, fixed-field mismatches, missing references and reserved-key collisions, and prove preflight failure inserts nothing; do not alter the real demonstration manifest/fixtures or introduce general orphan-prevention tools.

### Documentation and Integration

- [X] T022 [P] [US2] Produce implemented-model documentation in `docs/data-model.md` from the actual schema/index definitions and design, mapping logical entities to collections, all fields/types/optionality, cardinalities, named indexes and fixture rules; explain sample versus application enforcement and trace Sprint 3 create/list-detail/activation/delete operations plus later rule termination, retained notification/history/audit and new identity on recreation, preserving ADR 0001 without implementing future collections.
- [X] T023 [US2] Run the completed `verify` command and `tests/integration/fixture-rerun.sh` after T012/T014, T018 and T020–T022; record actual collection/index definitions, all six SC-003 categories, insert/update errors, compatibility outcomes and reference/lifecycle review in `docs/sprints/evidence/sprint-02/model.md`, correcting/retesting failures and keeping full database contract acceptance pending until these pass.

**Checkpoint**: The first increment's persistence/model contract is supported by actual evidence, including the resolved CHK027 rules. No authenticated CRUD functionality is claimed.

## Phase 5: User Story 3 — Establish Initial Real-Source Feasibility Evidence (Priority: P2)

**Goal**: At least one candidate/category has a truthful, dated investigation across all project §3.1 feasibility dimensions, with unresolved risks visible before definitive adapter development.

**Independent Test**: Review actual URLs, policy assessment, HTTP/extraction/discovery/fixture evidence or recorded failures, Admin status and responsible follow-up for each unresolved dimension. No production adapter or approval is assumed.

### Evidence Definition and Investigation

- [X] T024 [US3] Establish the investigation matrix and attribution in `docs/research/real-source-feasibility.md` using `contracts/delivery-evidence.md`: choose an actual bounded candidate/category, enumerate all eight evidence dimensions and define supported/failed/unresolved outcomes, artifact provenance, dates, researcher and risk-owner/next-action fields without pre-filling successful findings.
- [X] T025 [US3] Investigate actual robots.txt, applicable terms, domain/redirect policies and source limits before product probing; retain dated, sanitized access-policy observations in `docs/research/evidence/sprint-02/access-policy.md` and record actual Admin assessment or explicitly pending review in `docs/research/real-source-feasibility.md`; pause blocked/prohibited investigation rather than infer approval.
- [X] T026 [US3] Perform only policy-permitted plain-HTTP product probes, one request stream per domain with at least ten seconds between starts and stricter rules/Retry-After taking precedence; record actual URLs/redirects, statuses, public BRL cash/Pix price in integer cents, payment condition, visible/structured availability conflicts and product identity/variant/packaging in `docs/research/evidence/sprint-02/http-extraction.md`; preserve failures and pause on CAPTCHA/blocking without bypass or browser-rendering substitution.
- [X] T027 [US3] Investigate a real sitemap or bounded category listing and attempt sanitized fixture acquisition/minimal real extraction without building an automatic crawler; record actual discovered page-link evidence, provenance/sharing restrictions and permitted fixture locations or explicit failed/unresolved outcomes in `docs/research/evidence/sprint-02/discovery-fixtures.md`, keeping this request stream within T026's domain budget.
- [X] T028 [US3] Complete every matrix dimension in `docs/research/real-source-feasibility.md` from T025–T027, preserving unknown availability and missing/conflicting identifiers; record an actual feasible verdict only when supported, otherwise document each risk's impact, responsible person, next action and definitive-adapter feasibility gate while explaining why unresolved research does not waive later real integration.

**Checkpoint**: Actual initial investigation is evidenced. Sprint 2 may retain unresolved source feasibility under the accepted clarification; missing investigation itself is not passing evidence.

## Phase 6: User Story 4 — Review the Academic Sprint Delivery (Priority: P2)

**Goal**: A reviewer can map both academic obligations and supplemental Sprint 2 acceptance criteria to accessible artifacts, actual revisions and honest results.

**Independent Test**: Follow report references and reconcile the initial database/model and distributed GitHub structure against delivered revisions, distinguishing expected design from observed results and identifying all missing evidence.

### Report Contract and Evidence Assembly

- [X] T029 [US4] Define the report's two numbered academic mappings and evidence slots in `docs/sprints/sprint-02.md` before consolidation, following `contracts/delivery-evidence.md`; include the professor-approved document/collection/reference/index/validation equivalent of relational wording, real-date/author/revision fields, test/failure/correction/retest fields, limitations, scope changes and pre-board-feedback status, initially pending wherever no actual evidence exists.
- [X] T030 [US4] Verify actual accessibility/publication and the delivered scaffold revisions of all three repositories, finalize `docs/repositories.md`, and retain sanitized provenance evidence in `docs/sprints/evidence/sprint-02/repositories.md`; record reviewed implementation SHAs and report/evidence provenance without circular self-referencing commit claims, and leave missing publication pending rather than treating configured remotes or ignored local folders as delivery.
- [X] T031 [US4] Consolidate actual foundation, model, reproduction, source and repository evidence into `docs/sprints/sprint-02.md`, mapping every FR-001–FR-015 and SC-001–SC-007 to its status/artifacts/results, preserving failed/unperformed cases and citing the exact target dispositions in Plan / Documentation Reconciliation Register rather than repeating vague reconciliation instructions.
- [X] T032 [US4] Complete the academic acceptance assessment in `docs/sprints/sprint-02.md`: require the initial database evidence, actual GitHub artifacts and independent reproduction for their respective criteria; distinguish an evidence-backed unresolved source risk from missing investigation, record bugs/retests and real or absent pre-board feedback, and mark Sprint 2 incomplete wherever a mandatory deliverable remains unmet.

**Checkpoint**: Report completeness is assessable independently of whether the milestone is accepted; a truthful incomplete report does not turn missing implementation evidence into passed criteria.

## Phase 7: Polish & Cross-Cutting Concerns

**Purpose**: Add proportionate pull-request validation and keep the final increment internally consistent and inspectable without broadening scope. CI authoring/runs may start once the relevant implementation/verification prerequisites are complete; final reconciliation and review follow evidence assembly.

- [X] T033 [P] Add pull-request validation in `.github/workflows/foundation.yml` after T018/T023, covering shell lint and the database lifecycle, constraint and fixture-compatibility suites through the same local command contract; generate temporary credentials on an isolated runner, pin workflow/tool dependencies, retain sanitized failure output, require no application checkout and no live-store probes, and record actual workflow outcomes or pending status in `docs/sprints/evidence/sprint-02/foundation-ci.md`.
- [X] T034 [P] Add repository-owned pull-request workflows in `services/price-crawler-v2-backend/.github/workflows/validate.yml` and `services/price-crawler-v2-frontend/.github/workflows/validate.yml` after T015/T016/T018, covering backend formatting/vet/build and frontend locked installation/lint/build with the recorded toolchain versions; pin workflow dependencies, retain actual results or pending status in `docs/sprints/evidence/sprint-02/application-ci.md`, explicitly defer OpenAPI validation until an API contract exists, and never claim nonexistent application tests passed.
- [X] T035 Reconcile `README.md`, `price-crawler.md` §§8/12.2, `docs/local-development.md`, `docs/repositories.md`, both service `README.md` files and `docs/sprints/sprint-02.md` against Plan / Documentation Reconciliation Register; preserve the already-aligned architecture text, record reviewed no-change constitution/glossary/ADR/academic documents, remove stale placeholders and validate retained evidence links without inventing URLs or results.
- [X] T036 Review the delivered increment against `specs/001-project-foundation/quickstart.md` and record final relevant check outcomes in `docs/sprints/sprint-02.md`; rerun affected checks only when changes/failures warrant them, inspect all three repositories for accidental secrets, tracked service copies/submodules and out-of-scope features, and retain unresolved limitations/task state instead of claiming full completion. Include actual T033/T034 workflow outcomes, recheck the final acceptance decision and update reviewed repository revisions if CI/documentation changes occurred after T030; workflow creation alone is not evidence of a passing remote run.

## Dependencies & Execution Order

### Phase Dependencies

1. Setup: T001 → T002 → T003.
2. Foundation: T004 → T005; then T006/T007/T008/T009 are independent file work; T010 integrates all four.
3. Every story starts after T001–T010. Shared entities are foundational because both P1 stories require them; no API/authentication framework is a hidden prerequisite.
4. US1 and US2 can overlap after foundation under the task dependencies below. US3 is independent of US1/US2 database execution. US4 can prepare the report contract early, but consolidation depends on all stories' actual evidence.
5. CI tasks T033/T034 may begin when their specific prerequisites are complete, independently of source investigation and human reproduction. T035–T036 follow evidence assembly and the CI task outcomes or explicit pending records; missing required validation prevents a complete final acceptance decision. Pending external/human steps remain pending even when independent tasks continue.

### Story and Task Graph

```mermaid
flowchart TD
    S[Setup T001–T003] --> F[Foundation T004–T010]
    F --> U1[US1 implementation and demonstration T011–T018]
    F --> U2[US2 authoring T020–T022]
    U1 --> V[US2 complete verification T023]
    U2 --> V
    V --> I[US1 independent reproduction T019]
    F --> U3[US3 T024–T028]
    F --> R[US4 report definition T029]
    V --> CI1[Foundation CI T033]
    U1 --> CI2[Application CI T034]
    I --> C[US4 provenance and consolidation T030–T032]
    V --> C
    U3 --> C
    R --> C
    CI1 --> C
    CI2 --> C
    C --> P[Final reconciliation and review T035–T036]
```

Specific dependencies beyond the graph:

- T011 is authored before the US1 behaviors it exercises. T012 and T013 depend on the common initialized structures. T014 integrates T011–T013; T018 runs after T014–T017, and T019 follows corrected setup/build documentation, T018 and successful T023; it must not reproduce a partial `verify` implementation.
- T015 and T016 are independent after foundation/T002–T003 and may run alongside database implementation. Their build checks in T018 require the owning files and locks to be complete.
- T020–T022 are separate-file work; author the T020/T021 verification cases before completing their story integration. T021 relies on T012's reusable seed/preflight routines, using injected run-scoped test manifests rather than changing the production manifest. T023 requires T012/T014, successful T018 and T020–T022. T019 then follows successful T023. Database-mutating acceptance runs in T018/T019/T023 are serialized.
- T024 → T025 → T026 → T027 → T028. If policy blocks later probing, record the actual blocked/failed/unresolved dimensions instead of making prohibited requests; follow-up remains required. All source requests share one domain budget.
- T029 may follow foundation while implementation proceeds. T030 needs actual delivered scaffold/build artifacts and available revisions; T031 needs T018/T019/T023/T028/T030/T033/T034 results or explicit pending outcomes; T032 then assesses whether Sprint 2 is complete.
- T033 follows T018/T023; T034 follows T015/T016/T018. They may run in parallel in separate repositories/runners and write separate evidence files. Their workflow outcomes feed T031 and final acceptance. T035 → T036; new fixes that affect evidence require targeted retesting and report/revision updates.

### Parallel Opportunities

`[P]` marks T006, T007, T008, T009, T015, T016, T020, T021, T022, T033 and T034. Respect prerequisites and never mistake independent file authoring for concurrent database test execution. Do not dispatch multiple writers to `scripts/db.sh`, `infra/mongodb/verify.js`, `docs/repositories.md` or `docs/sprints/sprint-02.md` at the same time.

### Parallel Example: User Story 1

After foundation: T015 backend scaffold and T016 frontend scaffold can proceed together, alongside sequential T011–T014 database work. They affect independent Git repositories. T018 waits for all required files and documentation; independent reproduction T019 waits additionally for T023.

### Parallel Example: User Story 2

After T012/T014 provide seed/core verification integration: T020 can extend `infra/mongodb/verify.js`, T021 can author `tests/integration/fixture-rerun.sh`, and T022 can document `docs/data-model.md` in parallel. T023 executes the completed suites serially against shared local data after T018; T019 may proceed only once T023 passes.

### Parallel Example: User Story 3

While T025 handles the policy evidence for the selected domain, US1/US2 may proceed on local work. Within US3, keep network probes sequential; after responses are captured, a separate reader may examine identity/payment or discovery evidence without issuing additional uncoordinated requests. One writer owns the final investigation record in T028.

### Parallel Example: User Story 4

T029 can define the report while US1–US3 produce separate evidence files. Once T030 records revisions, a reviewer may inspect model/source evidence while the report author performs T031; any findings return to that single report writer. Report consolidation itself is not parallelized across competing writers.

### Parallel Example: CI and Final Review

After T018/T023, T033 can add coordination CI while T034 adds component CI in the independent service repositories. They use separate runner environments and evidence files. Never run these suites concurrently against the same local development database. T035/T036 consolidate their actual outcomes without claiming remote runs that have not occurred.

## Requirement and Contract Coverage

| Requirement/contract | Primary tasks |
| --- | --- |
| FR-001–FR-003: structure, entry point, approved persistence | T001–T005, T015–T017, T022, T030, T035 |
| FR-004–FR-008: bounded model, identity, constraints and integrity | T006–T010, T012, T020–T023 |
| FR-009–FR-010: reproducibility, modified fixtures and persistence | T004–T005, T010–T014, T017–T021, T023 |
| FR-011: Sprint 3/future compatibility | T022, T035 |
| FR-012–FR-013: actual initial source investigation and limits | T024–T028 |
| FR-014–FR-015: truthful academic report and acceptance | T018–T019, T023, T028–T036 |
| Local database command contract | T004–T014, T020–T023 |
| Delivery evidence contract | T002, T018–T019, T023–T036 |
| SC-001 / SC-002 / SC-003 / SC-004 | T019 / T023 / T023 / T018 |
| SC-005 / SC-006 / SC-007 | T022–T023 / T030–T032, T036 / T028 |
| Project §12.1 pull-request validation | T033–T034; final outcome/revision review in T036. OpenAPI validation is deferred until an API contract exists. |

## Implementation Strategy

### MVP First

Complete setup and shared foundation, then T011–T018 for the first demonstrable environment. US2 authoring can proceed concurrently; T023 completes the P1 model/constraint verification, then T019 provides independent reproduction. Do not describe the earlier demonstration as independently accepted US1. Do not declare Sprint 2 accepted from the MVP alone: initial source research, real GitHub evidence, independent reproduction and the report remain mandatory.

### Incremental Delivery

1. Establish repository boundaries and shared schemas without introducing application features.
2. Deliver a working local foundation and run-specific persistence demonstration (T011–T018).
3. Complete model documentation and negative/compatibility verification (T020–T023), then independent reproduction (T019).
4. Conduct source investigation early alongside local work; preserve unresolved findings under the accepted feasibility boundary (US3).
5. Add proportionate CI once its prerequisites pass, assemble actual evidence and assess the milestone (US4), then reconcile final revisions/documentation and validation outcomes (T035–T036).

### External Inputs and Completion Discipline

Actual GitHub accessibility/permissions, exact downloadable pins, contributor/reviewer identities and Admin evaluation are delivery inputs. Continue independent work when an input is unavailable, record its impact, and leave the corresponding task unchecked. Do not impersonate the independent reviewer or Admin, invent source findings, or replace publication evidence with local Git configuration.

The task list authorizes no later-sprint feature design or implementation. Infrastructure database credentials are distinct from Keycloak application authentication. Preserve MongoDB approval, terminology, ownership rules and observation/publication separation. Mark implementation tasks complete only after the relevant code/document/evidence work exists; custom requirements-quality checklist markers retain their separate reviewer-owned lifecycle.
