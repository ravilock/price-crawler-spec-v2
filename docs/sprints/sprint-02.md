# Sprint 2 delivery assessment

Report assembled 2026-11-18 by Codex (AI assistant); on 2026-11-19 the project user confirmed successful GitHub and database evidence checks and successful database reproduction by another team member. Execution dates and authors are identified in the linked evidence. **Sprint 2 acceptance is incomplete**: a teammate’s reported successful database reproduction lacks the details needed to assess the full independent criterion; the coordination Phase 7 changes are not yet published at report preparation and remote CI runs are pending. T019 was closed by explicit user waiver, which did not make SC-001 pass. No pre-board feedback was available or claimed.

The reviewed published revisions are coordination `8405a1476255b4c333973259202a0b711ab4c922`, backend `dd99550ed620b88948ce12e9be0dc8e3d8f86dbf`, and frontend `f016654015788b34d7cf025b843398d11099c92f`. Their actual SSH URLs and access checks are in [repository inventory](../repositories.md) and [provenance evidence](evidence/sprint-02/repositories.md). The coordination revision includes the previous report. After approval, Phase 7 component changes were pushed at backend `607d705ce614662e93f94d3336ec4ca026a4ca0e` and frontend `7afb661a28a585a3fbcec18bb22fb1b08524e348`. The coordination Phase 7 revision and remote runs require separate recording without self-reference. Other users' access is unverified.

## 1. Academic obligation: database created

**Status: local implementation and verification passed; independent reproduction reported, details pending.** Academic wording refers to a relational model; the professor-approved equivalent in [project §8](../../price-crawler.md) is MongoDB collections/documents, references, indexes and validators. The initial model comprises `user_profiles`, `product_identities` and `monitorings`; the [implemented model](../data-model.md) maps fields, relationships and constraints. Later entities and authenticated application operations remain out of scope.

| Steps and expected result | Observed result and evidence |
| --- | --- |
| `bash scripts/db.sh up`, `status`, `init`, `seed`, `verify`: initialize three collections, strict validators and declared indexes; persist valid linked samples. | Passed locally on 2026-11-18 with MongoDB 7.0.48. [Model evidence](evidence/sprint-02/model.md) lists the actual inventory, validator checks and indexes, including `_id_`, unique subject, unique owner/product, and product-reference index. |
| Verify valid writes, optional identifier omission, sample references, cross-owner acceptance, duplicate subject and inactive-pair rejection, missing fields, invalid types and update rejection. | Passed; expected duplicates produced code 11000, validation errors code 121. Broken sample references were detected by verification, not enforced as foreign keys by MongoDB. See [model evidence](evidence/sprint-02/model.md). |
| Repeat init/seed after compatible edits, compare a witness, recreate container retaining volume, and compare before init/seed. | [Lifecycle evidence](evidence/sprint-02/foundation.md) records passing preservation, partial initialization retry, modified fixtures and unchanged restart witness; [fixture tests](evidence/sprint-02/model.md) record incompatible preflight rejection and no insert. The isolated test volume was cleaned up after verification. |
| A different team member reproduces the documented steps from clean checkouts and fresh storage. | On 2026-11-19 the user reported a different team member successfully reproduced the database setup. Run details and full acceptance scope remain unconfirmed. The earlier agent dry run omitted changed-fixture edits, scaffold builds and remote clones. See [reproduction evidence](evidence/sprint-02/reproduction.md). |

## 2. Academic obligation: organized GitHub project

**Status: implementation revisions accessible over the checking account's SSH; Phase 7 publication and independent access pending.** The coordination repository owns shared database setup and documentation; independently versioned backend and frontend own their scaffolds. Expected: actual GitHub revisions contain the reviewed structures and can be obtained by the reviewer. Observed: on 2026-11-18 `git ls-remote` returned the three local implementation SHAs as published `main` heads; no independent clone was performed. Refer to [repository evidence](evidence/sprint-02/repositories.md), [setup](../local-development.md), and [foundation build results](evidence/sprint-02/foundation.md). The prior report was subsequently published at `8405a1476255b4c333973259202a0b711ab4c922`; the current Phase 7 work is not included in the recorded heads.

## Functional requirements

Status describes evidence available at report time; pending delivery dependencies are not implied to pass.

| Requirement | Status and evidence |
| --- | --- |
| FR-001 | Local structure and published implementation heads observed; reviewer access pending. [Repositories](../repositories.md), [foundation](evidence/sprint-02/foundation.md). |
| FR-002 | Entry point and setup exist; contributor assignments remain pending and publication of Phase 7 revisions is pending. [README](../../README.md), [setup](../local-development.md), [repositories](../repositories.md). |
| FR-003 | Local MongoDB creation and approved documentary equivalence evidenced in obligation 1. |
| FR-004 | Initial entities and constraints documented and inspected: [model](../data-model.md), [verification](evidence/sprint-02/model.md). |
| FR-005 | Identity and owner/product uniqueness, inactive duplicates and cross-owner acceptance verified: [model evidence](evidence/sprint-02/model.md). |
| FR-006 | Product identity, optional identifiers, variant and packaging documented and validated: [model](../data-model.md), [model evidence](evidence/sprint-02/model.md). |
| FR-007 | Actual validators, indexes and valid/invalid writes verified: [model evidence](evidence/sprint-02/model.md). |
| FR-008 | Sample reference verification observed; application authorization and general reference enforcement remain future work: [model](../data-model.md), [model evidence](evidence/sprint-02/model.md). |
| FR-009 | Local setup, preservation and recovery tests passed; independent reproduction details remain pending: [foundation](evidence/sprint-02/foundation.md), [reproduction](evidence/sprint-02/reproduction.md). |
| FR-010 | Fixtures, constraints, reruns and restart witness verified locally: [foundation](evidence/sprint-02/foundation.md), [model](evidence/sprint-02/model.md). |
| FR-011 | Four future operations and deletion/retention boundaries reviewed in [model](../data-model.md); no CRUD implementation claimed. |
| FR-012 | Eight dimensions investigated with actual findings and caveats: [source investigation](../research/real-source-feasibility.md). |
| FR-013 | Bounded source investigation and user assessment recorded; operational source approval and source-owner license are not established: [policy](../research/evidence/sprint-02/access-policy.md). |
| FR-014 | This report assembles available evidence; publication of coordination Phase 7 changes, remote CI and independent reproduction details remain pending. |
| FR-015 | Acceptance remains incomplete, as recorded above and in the limitations below. |

## Success criteria

| Criterion | Status | Evidence |
| --- | --- | --- |
| SC-001 | **Unverified** | Teammate database reproduction reported; exact scope and run details pending. [Report, waiver and dry run](evidence/sprint-02/reproduction.md). |
| SC-002 | **Passed locally** | Three collections, documented validators and indexes inspected: [model](evidence/sprint-02/model.md). |
| SC-003 | **Passed locally** | All six required categories: [model](evidence/sprint-02/model.md). |
| SC-004 | **Passed locally** | Restart witness and rerun preservation: [foundation](evidence/sprint-02/foundation.md). |
| SC-005 | **Reviewed** | Four operations and later lifecycle boundaries: [model](../data-model.md), [model evidence](evidence/sprint-02/model.md). |
| SC-006 | **Pending** | This report maps both obligations and known gaps; publication of Phase 7 changes and final workflow revisions remain pending. |
| SC-007 | **Investigation recorded** | All eight dimensions have outcomes; identity provenance and operational approval have caveats: [source matrix](../research/real-source-feasibility.md). |

## Failures, corrections and retests

The MongoDB 8.0.38 selection failed to start on the observed Linux kernel; MongoDB 7.0.48 was selected by the user and later passed the local suites. The frontend initial lock failed on a TypeScript 7 peer dependency conflict; TypeScript 6.0.3 was selected. Its first build lacked Vite CSS declarations; after correction, locked install, build and lint passed. Backend build initially could not write the sandboxed default cache; build and vet passed with a temporary writable cache. The frontend Docker build was restarted after pinning npm; the final build passed. Details, versions and Docker results are in [foundation evidence](evidence/sprint-02/foundation.md). The earlier frontend audit reported 11 high development dependency advisories and zero production vulnerabilities. The 2026-11-19 locked install reported zero vulnerabilities; npm warned that the pinned ESLint version is unsupported. See [application CI evidence](evidence/sprint-02/application-ci.md).

## Scope decisions and document reconciliation

The user approved separate backend and frontend repositories, with one backend module for API/worker, ignored local service checkouts, and shared Compose/database ownership in this coordination repository. Source feasibility may remain unresolved with evidence, ownership and follow-up; reference existence and authorization during application operations belong to Sprint 3. These decisions do not change the approved stack or domain boundaries.

The [plan's reconciliation register](../../specs/001-project-foundation/plan.md#documentation-reconciliation-register) sets the following target dispositions:

| Target | Disposition |
| --- | --- |
| `price-crawler.md` §8 and §12.2 | Architecture/ownership and actual URL/revision obligations already aligned; preserve. |
| `README.md` | Entry point, purpose, technologies and responsibility map reviewed and updated. |
| `docs/local-development.md` | Database-only and component setup reviewed; stale test/version claims reconciled and host port exposure documented. |
| `docs/repositories.md` | Implementation origins, SHAs and SSH checks recorded; prior report revision added. Record Phase 7 revisions after publication. |
| Backend README | Single module, entry points and builds reviewed; shared setup link and CI scope added. |
| Frontend README | Frontend and build instructions reviewed; shared setup link and CI scope added. |
| This sprint report | Boundary, local validation, pending remote runs and acceptance reviewed; record final revisions and remote outcomes after publication. |
| Constitution, glossary, ADR 0001, `price-crawler.md` §§1/9 | Reviewed for this boundary: no change to governance, domain or observation/publication separation required. |
| `requisitos.md`, `requisitos-por-sprint.md` | Reviewed: preserve academic wording; map it here rather than rewriting it. |

## Remaining limitations and follow-up

| Issue | Owner / next action |
| --- | --- |
| A teammate successfully reproduced the database setup according to the user; SC-001 remains unverified pending the run details and full criterion scope. | Project team: record performer, date, environment, revisions, steps, results and corrections, and establish whether the complete criterion was exercised. |
| Coordination Phase 7 revision not yet published at report preparation; teammate access to each repository untested. | Repository maintainer: review, commit and push when authorized, verify revisions and access; update evidence without circular claims. |
| Remote CI workflows have not run. | Project team: after publication, run the workflows and record actual URLs, revisions and outcomes; see [foundation CI](evidence/sprint-02/foundation-ci.md) and [application CI](evidence/sprint-02/application-ci.md). |
| Pinned ESLint version is unsupported; dependency audit results can change. | Frontend maintainer: review a supported compatible ESLint update and rerun lint, build and audit. |
| Source-owner license and source-specific limits not established; identity provenance has caveats. | Ravi Menezes: obtain packaging/manufacturer confirmation and reassess policy and permitted use before definitive adapter work; see [source matrix](../research/real-source-feasibility.md). User approval covered academic research, not operational approval. |
| Contributor assignments and pre-board feedback absent. | Project team: add actual identities and feedback when available. |

Phase 7 locally reran the combined database suite, shell lint, backend formatting/vet/build and frontend locked install/lint/build. Details and remote-run status are recorded in [foundation CI](evidence/sprint-02/foundation-ci.md) and [application CI](evidence/sprint-02/application-ci.md). Final publication and remote workflow outcomes remain pending.

## Phase 7 final review

Reviewed the quickstart scenarios against the retained local database, scaffold and source evidence. The combined isolated suite passed after the shell changes; backend and frontend scaffold checks passed with pinned toolchains. The coordination index contains no service source or submodules, both independent service checkouts remain ignored, and a scan of tracked and nonignored files in all three repositories found no common private-key, GitHub token or AWS access-key patterns. This scan does not prove the absence of all possible secrets. The application entry points remain labeled scaffolds. The user-added MongoDB host port is documented; the test harness disables publication in its temporary copy.

All three Actions workflows are authored; backend and frontend revisions have been pushed, while the coordination revision and remote workflow results remain pending. The acceptance decision remains incomplete for the gaps above; this local review does not claim a GitHub Actions pass.
