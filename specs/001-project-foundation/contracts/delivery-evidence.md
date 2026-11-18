# Sprint 2 Delivery and Evidence Contract

This is the required content of future deliverables, not a completed sprint report or source investigation.

## Cross-repository provenance

`docs/repositories.md` must identify the coordination repository and application repositories named `price-crawler-v2-backend` and `price-crawler-v2-frontend`. For each, record actual fetch/browse URL, immutable commit, branch/tag where useful, access/publication verification date and result, responsibility and clone/setup instructions. Record missing artifacts as pending; never construct unverified URLs from repository names. The observed coordination origin is `git@github.com:ravilock/price-crawler-spec-v2.git`; this observation does not verify remote accessibility.

Application checkouts belong at `services/price-crawler-v2-backend` and `services/price-crawler-v2-frontend`, independently versioned and ignored by the coordination repository. Do not add Git submodules. Build files and lockfiles are tracked in the owning application repository. Ignored local folders alone are insufficient evidence of GitHub delivery. The backend Go module path must match the confirmed backend location.

Repository revisions plus exact tool/image pins reproduce the delivered increment; application builds remain separate from database-only setup. The README names contributors using actual team information; missing identities are recorded for completion rather than fabricated.

## Academic report

`docs/sprints/sprint-02.md` must contain:

- Real execution/report dates, authors and the actual revisions of all delivered repositories.
- Numbered mappings for academic Sprint 2 requirement 1 (database created/model implemented) and requirement 2 (organized GitHub project/link documented). Explain the professor-approved collection/document/reference/index/validation equivalent of relational terms using project §8, without reopening the decision.
- For each requirement: delivered/pending/failed status, actual artifact locations, steps/commands, expected result, observed result and evidence reference.
- Explicit results for collection inventory, validators, indexes, valid and invalid writes, sample references, duplicate subject/pair checks including inactive records, cross-owner acceptance, repeat initialization/seed preservation and restart recovery without reseeding.
- Actual independent reproduction: performer, environment/versions, dates, commands, result and corrections. If not performed, record pending; do not mark SC-001 satisfied.
- Initial real-source findings and remaining risks, linked to the investigation record below.
- Bugs, corrections and retest outcomes; unresolved limitations with owner and next action; justified scope changes. Include the accepted separate-repository clarification and the target-by-target disposition from Plan / Documentation Reconciliation Register, including reviewed no-change documents and any pending implementation documentation.
- Pre-board feedback only if received; otherwise explicitly state none was available. Include a milestone acceptance decision that does not mark missing database evidence as passing.

Raw local artifacts may remain ignored, but report references must resolve to retained, sanitized evidence in the repository or an actual accessible evidence location. Capture command results and screenshots only from execution. Remove credentials and unrelated personal data before retaining evidence. Clearly distinguish expected outcomes in this design from observed implementation results.

## Initial real-source investigation

`docs/research/real-source-feasibility.md` contains source name, bounded category, actual product/category/discovery/policy URLs, dates, researcher, method/tool versions and evidence locations. Neither candidate listed in project §3.1 is approved by this plan. A source's public page existing is not feasibility evidence.

For each dimension below, record `supported`, `failed` or `unresolved`, the observed outcome and artifact/failure evidence. Every unresolved/failed risk needs impact, responsible person and next action:

| Dimension | Required observation |
| --- | --- |
| Access policy | Actual robots.txt, applicable terms and source limits; record Admin assessment/decision or explicitly pending review. Absence of a prohibition is not approval. |
| Plain HTTP | Status/redirect chain and response content sufficient for extraction without browser rendering; record block/CAPTCHA and stop if encountered. |
| BRL price | Actual amount and extracted integer cents, including evidence distinguishing public cash/Pix price from installments, coupons, clubs, freight and login-only prices. |
| Payment condition | Evidence for the selected public cash condition, not an inferred condition from an unlabeled number. |
| Availability | Visible and structured evidence compared; disagreement remains `unknown` with both preserved. |
| Product identity | Actual title/brand/model/GTIN when present plus distinguishing variant and packaging; missing/conflicting attributes recorded honestly. |
| Discovery | At least one actual sitemap or bounded category listing and evidence of product-page links; no production discovery engine required. |
| Fixtures/minimal collection | Actual HTTP fixture acquisition and one minimal real extraction attempt, with source/date/provenance and observed result; failed or blocked attempts remain failed/unresolved. |

Check policies before product probing, keep a single coordinated request stream per domain, wait at least ten seconds between request starts and respect stricter rules/Retry-After. Inspect redirects before following; do not probe unassessed redirected domains automatically. Do not bypass CAPTCHA, WAF or rate limits. Research probes are separate from an approved active `DomainConfig`; no source configuration collection or production adapter is required now.

Fixtures must omit cookies, session tokens and unrelated personal data. Retain only needed extraction evidence with provenance and an explicit retention/access location; record restrictions on fixture sharing. Mock data must be labeled and never substitute for real evidence.

Sprint 2 may be accepted with unresolved source feasibility only if actual investigation covers all dimensions and records risks, owners and follow-up. A fully feasible verdict requires supported evidence and the required access assessment. Definitive adapter development remains blocked until feasibility is established, and later real integration remains mandatory.
