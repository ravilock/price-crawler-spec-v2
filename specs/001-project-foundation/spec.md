# Feature Specification: Sprint 2 — Project Foundation and Initial Database

**Feature Branch**: `main` (existing branch; no branch-creation hook configured)

**Created**: 2026-11-17

**Status**: Draft — validated for planning; implementation and sprint acceptance remain outstanding

**Input**: Specify simulated Sprint 2 only: establish the foundation in the existing repository, create and document the initial MongoDB structure for Sprint 3 monitoring CRUD, provide reproducible local setup and verification, record the repository URL and sprint evidence, and begin real-source feasibility investigation. Preserve approved decisions and defer detailed implementation decisions to planning.

## Clarifications

### Session 2026-11-17

- Q: Should the API and crawler share one Go module under `backend/`, alongside a separate `frontend/` directory? → A: Use one Go module with separate API and worker/scheduler entry points and shared internal packages, but place backend and frontend in independent Git/GitHub repositories named `price-crawler-v2-backend` and `price-crawler-v2-frontend`. Permit local checkouts at `./services/price-crawler-v2-backend` and `./services/price-crawler-v2-frontend`; ignore `./services/` in this repository.

- Q: Which repository should own the shared Docker Compose setup and instructions for running the project locally? → A: The current specification repository owns shared Docker Compose, database initialization and verification, and cross-repository local setup instructions. The backend and frontend repositories own their application source and build files.

- Q: Can Sprint 2 be accepted with unresolved real-source feasibility checks if the team records actual investigation evidence and follow-up actions? → A: Yes. Record dated investigation evidence, explicit risks, a responsible person and next actions for unresolved checks. Full feasibility validation remains mandatory before definitive adapter development.

- Q: Should Sprint 2 verify that sample monitorings reference existing owners and products, while leaving enforcement during application operations to Sprint 3? → A: Yes. Sprint 2 enforces required fields, types and uniqueness in the database and verifies sample references during setup checks. Sprint 3 application operations enforce reference existence, entrepreneur permissions and ownership. Sprint 2 does not require general-purpose tools to prevent orphaning through arbitrary direct database edits.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Prepare a Persistent Local Foundation (Priority: P1)

As a team member joining the project, I can locate the project areas and follow documented instructions to initialize and verify the database, so I can begin Sprint 3 from a reproducible foundation.

**Why this priority**: The academic database and repository deliverables must exist before application integration begins.

**Independent Test**: A team member follows the documentation from a clean checkout and fresh local data environment, inspects the structure, persists a sample, restarts the database and recovers that sample without private instructions. Database-only setup must work before application service checkouts are needed; instructions must also explain how to obtain the separate application repositories for scaffold inspection.

**Acceptance Scenarios**:

1. **Given** a checkout and documented prerequisites, **When** a team member follows the repository entry point, **Then** they can identify the backend/API, crawler responsibilities, frontend, local infrastructure, verification materials and technical documentation, with existing artifacts distinguished from future functionality. Backend and frontend must be independently versioned in their named repositories; local service checkouts must not appear as tracked content in this repository.
2. **Given** a fresh local environment, **When** documented initialization completes, **Then** the database contains the initial collections, indexes and validation rules described by the model, and inspection provides evidence of each.
3. **Given** a persisted valid sample linked to its owner and canonical product, **When** the database is stopped and started without deleting persistent storage, **Then** the same record, identifiers, activation value and references are recoverable without reseeding.
4. **Given** an initialized database containing the sample, **When** initialization is repeated, **Then** existing records remain intact, samples are not duplicated and required indexes and validators remain present.
5. **Given** an unavailable prerequisite or failed initialization, **When** verification is attempted, **Then** the instructions allow the team member to identify the failure and retry safely without reporting incomplete setup as successful.
6. **Given** compatible changes to a fixture name or activation and valid timestamps, **When** seed is repeated, **Then** it succeeds and preserves those values; **Given** a fixed fixture identity/reference collision, **When** seed preflight is performed, **Then** it fails visibly without modifying existing records or inserting missing fixtures.

---

### User Story 2 - Understand the Model for the First Functional Increment (Priority: P1)

As the developer of Sprint 3, I can understand and verify the initial model for local profiles, canonical products and personal monitorings, so monitoring CRUD can be built without redefining the approved domain.

**Why this priority**: A database that cannot represent the next sprint's principal flow does not satisfy this increment.

**Independent Test**: Review documented relationships against the approved model and inspect valid and invalid database fixtures without application endpoints or CRUD screens.

**Acceptance Scenarios**:

1. **Given** the model and valid fixtures, **When** the reviewer follows a monitoring's relationships, **Then** it refers to one local owner and one existing canonical product, has explicit activation and mutable-record timestamps, and represents neither an offer nor a group.
2. **Given** a monitored owner/product pair, **When** a duplicate is inserted, including when the first monitoring is inactive, **Then** uniqueness enforcement rejects it; **When** a different owner monitors that product, **Then** the valid record is accepted.
3. **Given** a profile with an external identity subject, **When** another profile with that subject is inserted, **Then** uniqueness enforcement rejects it.
4. **Given** documented required fields and types, **When** representative records omit required values or use invalid types, including non-boolean activation, **Then** database validation rejects them and evidence identifies the violated constraint.
5. **Given** the initial model, **When** the reviewer traces Sprint 3 creation, owner-scoped listing/detail, activation changes and deletion, **Then** the data and indexes support those operations; documentation identifies ownership and relationship checks belonging to Sprint 3 rather than claiming authenticated enforcement today.
6. **Given** the project-wide model and ADR 0001, **When** compatibility is reviewed, **Then** canonical identity, personal ownership and future observation/review/publication separation are preserved, with later entities explicitly deferred rather than required upfront.

---

### User Story 3 - Establish Initial Real-Source Feasibility Evidence (Priority: P2)

As the team responsible for collection, I can review an initial investigation of a real source, so access, discovery and extraction risks are visible before developing the definitive adapter.

**Why this priority**: A real integration is mandatory; discovering infeasibility late threatens later increments.

**Independent Test**: Review a dated investigation with actual URLs, attempts and results, extraction evidence or explicit failures, access-policy assessment and unresolved risks. No production adapter is needed.

**Acceptance Scenarios**:

1. **Given** a candidate and bounded category, **When** investigation is recorded, **Then** actual source/category/product/discovery URLs, dates, methods and outcomes cover HTTP access, BRL price, payment condition, availability, product identity, discovery and fixture acquisition without browser rendering.
2. **Given** access-policy material, **When** assessment is recorded, **Then** it identifies checked robots.txt, applicable terms and limits, records the Admin evaluation or pending status, and distinguishes a candidate from an approved domain.
3. **Given** blocking, conflicting availability or an inconclusive check, **When** findings are reviewed, **Then** evidence and uncertainty are preserved with a next action and responsible party; the team neither claims approval nor bypasses restrictions.
4. **Given** no viable candidate yet, **When** Sprint 2 evidence is assembled, **Then** failed investigations and continuing research are visible; definitive adapter work remains dependent on feasibility and later real integration cannot be replaced by mock evidence.

---

### User Story 4 - Review the Academic Sprint Delivery (Priority: P2)

As an academic reviewer, I can trace each Sprint 2 obligation to actual artifacts and verification results, so I can assess delivered work and remaining limitations.

**Why this priority**: A simulated sprint is a verifiable milestone, not a fictional calendar or a claim based on plans alone.

**Independent Test**: Follow report references and reconcile each obligation with the repository at the identified revision.

**Acceptance Scenarios**:

1. **Given** the report, **When** requirement mappings are followed, **Then** both numbered academic requirements have status and concrete evidence: the initial database/model and the organized specification, backend and frontend repositories with their actual URLs and corresponding revisions.
2. **Given** recorded verification, **When** provenance is checked, **Then** real dates, commands or demonstration steps, outcomes, limitations and the corresponding commit identify actual work, including initialization, validators, indexes and restart persistence.
3. **Given** an unperformed test, unverified remote accessibility or unresolved source check, **When** the report is read, **Then** the gap is explicitly marked and cannot be mistaken for passing evidence.

### Edge Cases

- A normal restart retains storage. Destructive reset is a separate documented operation and cannot serve as persistence evidence.
- Interrupted or repeated setup must not silently erase data, duplicate fixtures or report an incomplete structure as initialized.
- Two owners may monitor the same product; one owner cannot create duplicates by changing activation.
- A well-typed reference can still point to a missing document. Sprint 2 setup checks must detect broken sample references; arbitrary direct edits are not protected by application integrity checks until Sprint 3.
- A product may lack GTIN. Do not invent identifiers or require every optional identifier; sample identity must still distinguish variant and packaging.
- Synthetic profiles and products are demonstration data, not evidence of authentication, source approval or real collection.
- HTTP access alone does not establish feasibility if extraction, discovery or policy checks fail.
- Contradictory visible/structured availability is unknown, not evidence of availability or a collection failure.
- A configured remote proves configuration only; accessibility and publication of the delivered revision need separate evidence.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001 — Existing-repository foundation**: Establish a clear initial structure across this existing specification repository and independent Git/GitHub repositories `price-crawler-v2-backend` and `price-crawler-v2-frontend`, preserving approved documentation and tooling. The backend repository must contain one Go module with separate API and worker/scheduler entry points and shared internal packages; the frontend repository must contain the single frontend application. Permit independent local checkouts under `./services/price-crawler-v2-backend` and `./services/price-crawler-v2-frontend`, with `./services/` ignored by this repository rather than tracked as application source or Git submodules. Document the locations and responsibilities of the modular backend/API and separate crawler component, single frontend, local infrastructure, tests/fixtures and technical materials. Scaffold only what establishes that structure; a runnable full application is not required in Sprint 2.
- **FR-002 — Repository entry point**: Provide an entry point documenting project name, problem/objective, approved technologies, prerequisites, initial structure, local database configuration/commands, verification, team identification and the actual URLs and checkout instructions for all three repositories. Record missing or uncreated service remotes as pending rather than inventing URLs. Distinguish available setup from future services/functionality. Do not commit secrets.
- **FR-003 — Approved persistence**: Create the initial application database using MongoDB. Map academic references to relational tables and keys to collections, documents, references, indexes and validations under the professor's approval recorded in price-crawler.md §8. Do not reopen the database-family decision.
- **FR-004 — Bounded initial model**: Create persisted structures representing `UserProfile`, `ProductIdentity` and `Monitoring`, sufficient for Sprint 3. Document each entity's purpose, attributes, required/optional values, types, identifiers, timestamps, relationships, cardinalities, validation constraints and indexes, mapping logical entities to initial collections. Physical layout and exact field/index definitions belong to planning.
- **FR-005 — Identity and ownership**: Profiles must have a local identifier, unique `keycloak_subject`, name and email consistent with §9. Each monitoring must identify exactly one owner and one canonical product and contain explicit activation and creation/update timestamps. Enforce one monitoring per owner/product pair, including inactive records, while permitting different owners to monitor the same product. Introduce neither password storage nor organization/workspace entities.
- **FR-006 — Canonical identity**: Canonical products must accommodate normalized title, brand, MPN/model, GTIN when present and distinguishing variant/packaging as defined in §§4 and 9. Document required identity information and optional identifiers without fabricating values. Keep products distinct from offers; monitoring fixtures must require neither live collection nor published prices nor entrepreneur-created products.
- **FR-007 — Actual constraints and indexes**: Initialization must create documented collections, validators for required values/types and indexes enforcing unique external identity subjects and unique monitoring owner/product pairs. Index coverage must support owner-scoped monitoring lookup and canonical-product reference lookup needed by Sprint 3. Verify actual definitions, valid writes and rejection of duplicate subjects, duplicate monitoring pairs, missing required values and invalid types. Exact index design is a planning decision.
- **FR-008 — Integrity boundary**: Document reference resolution, ownership and orphan prevention with this explicit boundary: Sprint 2 database rules enforce required fields, types and uniqueness, and setup verification checks that sample owner/product references resolve; Sprint 3 application operations enforce reference existence, entrepreneur permissions and ownership. General-purpose tools to reject dangling references or prevent orphaning through arbitrary direct database edits are not required in Sprint 2. Storing identifiers alone must not be represented as guaranteeing reference existence or entrepreneur permissions. Verify valid sample relationships; defer application authentication, authorization and CRUD enforcement to Sprint 3.
- **FR-009 — Reproducible setup**: Provide documented local setup using the approved Docker Compose execution approach so another member can initialize from a clean checkout, configure without versioned secrets, inspect readiness and verify structure. Reinitialization must preserve records and avoid duplicate fixtures. Reseeding must preserve compatible field edits and existing timestamps, including changed names and activation; fixed fixture identity/reference conflicts must fail visibly without overwriting, relinking or deleting records. The data model defines the exact compatibility boundary. Cover normal stop/start, safe retry and separately identified destructive reset. The current specification repository owns shared Compose configuration, database initialization/verification materials and cross-repository setup instructions. Backend and frontend repositories own their application source and build files. Instructions must identify the required service checkout locations and the corresponding revisions needed to reproduce the delivered increment. Sprint 2 database initialization and verification must remain usable without running the future application services. Full-stack service operation belongs to later increments.
- **FR-010 — Recoverable samples and verification**: Provide reproducible, clearly labeled sample profiles, products and monitorings, and verify their relationships. Record checks demonstrating valid persistence, FR-007 rejection cases, acceptance of a different owner for the same product, safe reinitialization and recovery of an unchanged sample after restart without reseeding. Verification must not depend on application endpoints or screens.
- **FR-011 — Future compatibility**: Explain how the model supports Sprint 3 creation, listing/detail, activation changes and deletion of owner-scoped monitorings. Preserve the later deletion contract: end associated rules and future triggers while retaining issued notifications, historical identification and audit, without removing catalog or price history; recreation starts new rules/evaluation state. These are compatibility constraints, not Sprint 2 features. Do not require alert, group, offer, observation, job or audit collections now merely because they appear in the final model.
- **FR-012 — Initial source investigation**: Perform and document an initial investigation of at least one real candidate against every §3.1 dimension: HTTP access; BRL price/payment/availability/identity extraction; discovery through sitemap or bounded category listing; robots.txt/terms/limits and Admin assessment; obtainable fixtures and a minimal real collection without browser rendering. Mark each dimension supported, failed or unresolved with dated evidence and limitations. Fixture and minimal collection attempts must record actual outcomes. Kalunga and RoboCore are unapproved candidates, not mandatory selections. Every unresolved item needs a next action and responsible party. Full feasibility requires support for all dimensions; failed investigation does not waive continued research or later real integration.
- **FR-013 — Source policy**: Follow §3.2 during investigation: conservative source limits, at most one simultaneous request per domain and at least ten seconds between starts unless stricter source rules apply. Blocks/CAPTCHA require pause and assessment. Identify source/category/sample URLs, methods, evidence locations, discrepancies and the Admin decision or pending review. Do not implement a production adapter, scheduler or automatic discovery for this sprint.
- **FR-014 — Sprint report**: Produce a report mapping both numbered academic Sprint 2 obligations to actual artifacts/evidence, recording the approved documentary equivalent of relational modeling. Also trace reproducibility, validators/indexes, restart persistence, Sprint 3 compatibility and source investigation to their outcomes. Include actual URLs and corresponding commit references for the specification, backend and frontend repositories, real execution dates, tests/steps and results, bugs, corrections/retests, remaining limitations and justified scope changes. Record pre-board feedback only if actually received; otherwise state that none was available. Label unperformed work pending with follow-up, never fabricated results.
- **FR-015 — Honest acceptance**: Do not declare Sprint 2 delivered from this specification alone. Acceptance requires the structure, database, model and evidence above. Record unresolved risks and impacts; incomplete database acceptance checks cannot be marked passed. Source feasibility may remain unresolved at this early research milestone only when actual investigation and follow-up are recorded; definitive adapter development still requires resolved feasibility.

All functional requirements above are mandatory Sprint 2 outcomes unless explicitly labeled as future compatibility constraints.

### Key Entities *(include if feature involves data)*

| Entity | Meaning and initial information | Relationships and constraints |
| --- | --- | --- |
| `UserProfile` | Local representation of an externally managed identity; local identifier, unique external subject, name/email, mutable-record timestamps. | May own multiple monitorings. A synthetic fixture does not implement account creation or role authorization. |
| `ProductIdentity` | Shared canonical identity, including normalized title, brand, model/MPN, optional GTIN, variant and packaging. | May be referenced by many owners' monitorings. Represents neither a store page nor an interchangeable substitute. |
| `Monitoring` | An entrepreneur's personal tracking of one canonical product; identifier, owner/product references, activation and mutable-record timestamps. | Exactly one owner and product; unique owner/product pair. Future rules attach independently of interest groups. |

These are logical entities, not a mandated one-collection-per-entity layout. Planning must make persisted representation and enforceable constraints explicit. Remaining §9 entities are compatibility context: ADR 0001 observation/review/publication separation, unique normalized offer URLs, prices as integer BRL cents, original collection times, preserved normalized history and future idempotency must remain possible without building their structures now.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: One team member other than the setup author can locate all six responsibility areas in Story 1 and complete documented initialization/verification from a clean checkout without undocumented assistance. Their actual result and documentation corrections are recorded.
- **SC-002**: All three initial logical entities have documented attributes, relationships and constraints; inspection evidence confirms 100% of documented initial collections, indexes and validation rules exist.
- **SC-003**: Recorded verification passes all six categories: valid sample persistence, different owners tracking the same product, duplicate-subject rejection, duplicate owner/product rejection, missing-required-value rejection and invalid-type rejection. Description alone is not passing evidence.
- **SC-004**: At least one persisted sample is recovered with unchanged identity, activation and references after one stop/start without reseeding; one repeated initialization preserves data without duplicates.
- **SC-005**: All four planned monitoring operations trace to initial data/relationship support, and review records no unresolved contradiction with approved ownership, canonical identity or future deletion/publication rules.
- **SC-006**: Both academic requirements have evidence-backed status entries, alongside the actual repository URLs, corresponding revisions and real verification dates; every unperformed check or known limitation is identified.
- **SC-007**: At least one real-source investigation records an evidence-backed supported/failed/unresolved result for every §3.1 dimension; every unresolved item has a next action and responsible party, and no candidate is represented as approved without an actual decision.

## Assumptions

### Inspected Baseline and Sources

Inspection on 2026-11-17 found a clean working tree on `main`, with project specification, academic requirements, glossary, one ADR, constitution and Spec Kit configuration/templates/scripts. No application source, dependency manifests, local database setup, schema initialization, sample-data verification, sprint report or source-investigation artifacts were found. The README contains only the repository name. Existing documents/tooling are inputs, not evidence of completed Sprint 2 delivery.

The configured `origin` is `git@github.com:ravilock/price-crawler-spec-v2.git` for fetch and push. This is the observed repository address; accessibility and publication of deliverables were not checked during specification. Implementation must record the delivered revision and access evidence rather than infer publication from configuration.

Authoritative inputs:

- [Approved project specification](../../price-crawler.md), particularly §§3.1–3.2, 4, 6, 8, 9 and 12.
- [Academic sprint requirements](../../requisitos-por-sprint.md), Sprint 2; Sprint 3 provides compatibility context only.
- [Glossary](../../GLOSSARY.md) and [ADR 0001](../../docs/adr/0001-separar-observacao-e-publicacao.md).
- [Constitution](../../.specify/memory/constitution.md), version 1.0.0. Its original ratification date remains an existing governance TODO and is not invented here.

### Scope and Dependencies

- This invocation creates one English Sprint 2 specification and its separate quality checklist. The scaffold, database, model documentation, investigation and sprint report are subsequent implementation deliverables, not artifacts claimed as completed by specification authoring.
- The approved §8 stack remains binding. The clarified repository names, local checkout paths and shared backend module boundary are binding. Planning selects remaining paths, field representations, collection layout, exact indexes/validators, initialization mechanism, versions and verification tooling within that stack.
- Initial persistence covers profiles, canonical products and monitorings. Sample profiles stand in for future authenticated entrepreneurs; operationally prepared products support Sprint 3 before collection exists.
- Authentication/registration, live identity integration, promotions, application database connection, monitoring CRUD/API/UI, full crawler, queue/scheduler, automatic discovery, dashboards, application reports and notifications are excluded. The Sprint 2 academic report and research probes are included.
- The final Compose topology and remaining §9 entities are future context. Require working local database setup, not runnable placeholders for every final service or the complete final schema.
- Reproduction assumes a team member can obtain the checkout, documented prerequisites and local configuration. Missing team identification or operational access discovered during implementation must be recorded, not invented.

### Material Uncertainties and Decision Boundaries

- **Repository boundary (resolved)**: Backend and frontend have separate Git/GitHub repositories; API and crawler remain together within the backend repository, preserving the approved same-repository relationship between those components. This explicitly revises the earlier assumption that application source would be tracked in the current specification repository. This accepted user clarification governs repository ownership; the specific documentation updates and reviewed no-change targets are listed in Plan / Documentation Reconciliation Register. Project architecture wording is aligned now; runnable setup instructions and repository evidence remain implementation deliverables. The current repository owns shared Compose, database initialization/verification and cross-repository setup instructions; service repositories own application source and build files. New repository URLs and existence are not established by naming them.

- **Source-validation timing (resolved)**: §12 starts research early, while §3.1 requires feasibility before the definitive adapter. Sprint 2 acceptance permits unresolved feasibility checks only with actual dated investigation evidence across all dimensions, explicit risks, a responsible person and next actions. Full feasibility must be resolved before definitive adapter work. This does not waive full validation or pull the adapter into Sprint 2.
- **Initial versus final model (bounded by approved scope)**: Academic wording references the previously presented model, but §8 approves documentary equivalents and §12 limits Sprint 2 to the first flow. Require the first increment's structures and compatibility review, not every final collection. Any request for further mandatory initial entities must be surfaced as a scope decision.
- **Relationship guarantees (resolved)**: Sprint 2 database rules enforce required fields, types and uniqueness; setup checks verify sample reference existence. Sprint 3 application operations enforce reference existence, entrepreneur permissions and ownership. Arbitrary direct database edits are not guaranteed to preserve cross-record integrity in this increment, and general-purpose orphan-prevention tools are excluded.
