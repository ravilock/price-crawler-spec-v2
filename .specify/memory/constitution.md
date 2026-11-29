<!--
Sync Impact Report
Version: 1.1.0 to 1.2.0
Modified principles: none
Added principle: VII. Documentation and Specification Language
Removed sections: none
Impact: Spec Kit documents and analysis reports require an ASD-STE100 check.
Follow-up: confirm the original ratification date.
Follow-up: make the required linter available at the specified path.
Follow-up: remove this report before the amendment commit.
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

### VI. Readable and Maintainable Code

These rules apply to new and changed code in the coordination, backend and frontend
repositories, including tests and scripts and regardless of who authored the change.

- **Names.** Names MUST convey what a value represents or what an operation does. When
  the distinction matters, name the kind of value, such as `backend_checkout_dir` or
  `api_base_url`. Conventional short names are acceptable when their meaning is clear
  in the immediate scope.
- **Control flow and effects.** A reviewer MUST be able to trace the main path and
  relevant failure paths from the entry point. Make inputs, dependencies and material
  effects evident at the point of use or at the function boundary. In code that creates
  temporary resources, make ownership, cleanup and failure handling traceable together.
- **Complexity.** Use direct control flow and handle errors at a point where their effect
  is clear. Code MUST NOT introduce abstraction or configuration for hypothetical use
  cases, or split logic solely to satisfy a metric. Investigate applicable cyclomatic or
  cognitive complexity findings and resolve violations or document an approved exception.
  Each owning repository defines its tool settings and thresholds.
- **Comments and checks.** Implementation comments MUST add context, such as the reason
  for a constraint or a surprising behavior. When a comment only restates hard-to-read
  code, simplify the code. Changed code MUST follow the owning repository's language
  conventions and pass its applicable formatting, lint, and static analysis checks.
  Any new suppression MUST be narrowly scoped and explain why it is needed.

Guidance: [Google's code review guide](https://google.github.io/eng-practices/review/reviewer/looking-for.html),
[Go style guide](https://google.github.io/styleguide/go/guide.html), and
[project readability research](../../docs/research/code-readability.md).

### VII. Documentation and Specification Language (Non-Negotiable)

Authors MUST write prose in specifications, plans, tasks, and checklists in strict
ASD-STE100 Simplified Technical English. Instruction sentences MUST contain no more
than 20 words. Description sentences MUST contain no more than 25 words. Authors MUST
use active voice and simple tenses. Authors MUST use one term for each concept. Authors
MUST keep code blocks, file paths, and identifiers unchanged.

Before completing `/speckit.specify`, `/speckit.plan`, `/speckit.tasks`, or
`/speckit.analyze`, authors MUST operate the linter through the terminal. Authors MUST
operate this command for each generated file or report:

```sh
python3 ~/.codex/plugins/cache/simple-english/simple-english/2.1.2/evals/ste_lint.py <generated-file>
```

For `/speckit.analyze`, authors MUST save the report to a temporary file for this check.
Authors MUST rewrite flagged prose until the linter reports zero violations. Authors MUST
also examine instructional sentences against the 20-word limit. The linter uses the
25-word description limit by default. If the linter is unavailable, authors MUST report
the error and MUST NOT claim that the check passed. The linter does not guarantee
ASD-STE100 compliance. Authors MUST also examine the text against the standard.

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

Before handing off implementation, authors MUST inspect the changed code against Article VI
and record which applicable checks passed, failed, or could not run. The handoff MUST state
what changed and why. For a change that adds or changes control flow or side effects, it MUST
point reviewers to the entry point and relevant failure handling in a suggested reading order.
Reviewers MUST verify that these paths are traceable from the code itself and resolve material
readability findings before acceptance unless an exception is approved under Governance.

## Governance

This constitution governs development practices; authoritative specifications and ADRs
retain the changing business and technical decisions. When requirements conflict, record
the conflict and obtain a decision before implementing the affected behavior. Amendments
require a documented proposal, team approval, impact review and updates to affected
artifacts. Reviews MUST check compliance or document an approved exception and its reason.
Version amendments using semantic versioning: major for incompatible governance changes,
minor for new or materially expanded rules, and patch for clarifications.

**Version**: 1.2.0 | **Ratified**: TODO(RATIFICATION_DATE): confirm original adoption date | **Last Amended**: 2026-11-28
