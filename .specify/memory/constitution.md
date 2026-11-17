<!--
Sync Impact Report
Version: unversioned scaffold → 1.0.0
Modified principles: scaffold placeholders replaced by project principles
Added sections: Architecture and Domain Constraints; Development and Evidence
Removed sections: none
Follow-up: confirm the original ratification date; remove this report before commit.
-->
# Price Crawler Constitution

## Core Principles

### I. Working, Persistent Flows
Each delivered capability MUST work end to end through the relevant interface, API and
persistent data, including integration with other modules where required. Demonstrations
MUST distinguish implemented behavior from prototypes and planned work.

### II. Verification Proportionate to Risk
Changes MUST include appropriate automated tests and verification of relevant business
rules, persistence, failures and integration boundaries. Tests MUST cover authorization
and ownership for protected resources. Results and unresolved failures MUST be recorded
truthfully; fixtures and mocks do not replace required real-source evidence.

### III. Security and Ownership
The backend MUST validate identity and enforce roles and ownership on every protected
operation. Personal data MUST remain inaccessible to other owners. Secrets MUST NOT be
committed, and access to external sources MUST follow the approved collection policy.

### IV. Reproducible Operation
The system MUST be runnable locally with Docker Compose and documented setup, including
required services, configuration and reproducible demonstration data. Documentation and
API contracts MUST reflect the implemented system.

### V. Incremental, Evidence-Based Delivery
Plans MUST deliver coherent increments within the authorized sprint scope. Future sprint
requirements constrain design and inform the roadmap; they do not authorize early
implementation. Sprint evidence MUST describe actual work, tests, results and outstanding
issues without claiming unperformed work.

## Architecture and Domain Constraints

The approved stack and domain rules are defined in [price-crawler.md](../../price-crawler.md),
[GLOSSARY.md](../../GLOSSARY.md), and [ADRs](../../docs/adr/). Academic requirements are
in [requisitos.md](../../requisitos.md) and
[requisitos-por-sprint.md](../../requisitos-por-sprint.md). Business details belong in the
specification, not duplicated here.

Use one modular backend, including API and worker responsibilities, and one frontend for
all profiles, consistent with the approved deployment components. Preserve approved stack
and domain decisions, including the separation of observations from publication. Surface
conflicts between documents or proposed changes for resolution rather than silently
changing an approved decision.

## Development and Evidence

Specifications and plans MUST identify the current authorized scope, dependencies,
acceptance criteria and relevant future constraints. Reviewers MUST check integration,
persistence, permissions, tests and reproducibility appropriate to each change. Record
limitations and changes to scope alongside the evidence for the affected sprint.

## Governance

This constitution governs development practices; authoritative specifications and ADRs
retain the changing business and technical decisions. When requirements conflict, record
the conflict and obtain a decision before implementing the affected behavior. Amendments
require a documented proposal, team approval, impact review and updates to affected
artifacts. Reviews MUST check compliance or document an approved exception and its reason.
Version amendments using semantic versioning: major for incompatible governance changes,
minor for new or materially expanded rules, and patch for clarifications.

**Version**: 1.0.0 | **Ratified**: TODO(RATIFICATION_DATE): confirm original adoption date | **Last Amended**: 2026-11-17
