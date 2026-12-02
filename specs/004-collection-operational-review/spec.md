# Feature Specification for Collection and Operational Review

Sprint 5 draft. Date 2026-12-01. Coordination branch `main`.

## User Scenarios & Testing

### User Story 1. Discover offers within approved limits (P1)

An Admin selects category or store-wide discovery for each source. This gives the manager new offers within the approved scope.

1. Select category discovery in the controlled store. The service registers only eligible URLs in the approved category.
2. Select store-wide discovery under a separate approval. The service registers eligible URLs across the approved store paths.
3. Submit repeated URLs and fill the active offer limit. The service adds no duplicates and continues collection for existing active offers.
4. Lower the limit from 100 to 80 with 90 active offers. All 90 stay on the collection schedule. At 80 active offers, the service denies registrations and reactivations. At 79, either action can use the available place.
5. Select a scope without approval. The service denies it before a store request. A manager can read scope but cannot change it.

### User Story 2. Collect and recover results (P2)

The manager can request collection and see its outcome. The service also collects on a schedule.

1. Use an approved source and a controlled clock. The service starts discovery daily and makes each active offer due every six hours.
2. Submit scheduled, discovered, and manual requests for the same offer. The service keeps one pending collection and prevents simultaneous collection for that offer.
3. Restart the service after it saves a request or a result. The service recovers the request and does not duplicate the saved result.
4. Return HTTP 429 and HTTP 503 without block evidence. The service defers retries under FR-006 and shows the retry time.
5. Return a block from the controlled store. The service shows the pause reason and sends no more requests until Admin clearance.
6. Cause five consecutive failed cycles. The service pauses the offer. A manager can reactivate it after review.

### User Story 3. Review identity and price (P3)

The manager can inspect uncertain matches and suspect prices. Visitors see approved results through the Sprint 4 public views.

1. Collect an offer with approved identifiers, variant, and package. The service can link it and publish a valid price that does not require review.
2. Supply conflicting or insufficient evidence. The service opens a review and keeps the new result out of public views.
3. Supply a price at least 20% lower than the applicable median. The service holds the observation for a decision.
4. Approve a current held observation, reject one, and approve an older or expired one. The service applies the publication rules in FR-010 and FR-011.

### Edge Cases

- Reject an unapproved redirect before the next request. Apply the domain budget to each permitted redirect.
- If identity evidence is insufficient, keep new offers private. A pause preserves published history.
- If a client loses its response, use the saved outcome. A status read causes no write or store request.
- If visible and structured stock data conflict, record `unknown` and keep the evidence. A failed collection does not change stock.

## Requirements

A canonical product identifies one exact variant and package. A package identifies the unit count and contents for each unit. A source is an approved store or a controlled store. A cycle includes the first collection attempt and its retries.

### Functional Requirements

- FR-001. An Admin must select the discovery scope for each source. Only approved domains, entry pages, paths, queries, and redirects can receive requests.
- FR-002. The service must discover automatically by category or across approved store paths. It must deduplicate normalized URLs across discovery and manual intake.
- FR-003. The initial active offer limit is 100 per source. The Admin can set the limit. If the Admin lowers the limit, the new limit applies immediately. The service must keep collecting existing active offers. The service must deny new registrations and reactivations at or above the limit.
- FR-004. Each domain must allow one simultaneous request and initially at least ten seconds between request starts. Stricter source limits apply. Discovery, manual requests, scheduled collection, retries, and redirects share the budget across API and workers.
- FR-005. The service must schedule daily discovery and collection every six hours. A manual collection cycle sets the next due time to six hours after its start. It must save the intent before sending a job and recover work after restart. It must save the result before acknowledging delivery. Duplicate requests and redelivery must preserve one result for each cycle.
- FR-006. The service must allow up to three retries after the first attempt for timeouts, HTTP 5xx, and rate limits. The pause rule in FR-007 takes precedence. If FR-007 permits retries, treat HTTP 429 and HTTP 503 as temporary errors. Use exponential backoff with jitter. Jitter adds a small random delay. Start a retry only after the backoff, `Retry-After`, and the domain budget all permit it. Invalid URLs, HTTP 404, and parser errors end the cycle without immediate retry.
- FR-007. HTTP 403, CAPTCHA, an explicit block, or a stricter source policy must pause store requests for the source. The source must stay paused until an Admin reviews and clears the block. The service must count failures once per closed cycle and pause the offer after five consecutive failed cycles. A valid collection resets the count. A manager or Admin can reactivate an offer after review. A pause preserves history and price expiry.
- FR-008. Automatic matching must require a valid GTIN or exact normalized brand and model or MPN. It also requires agreement on variant and package. Store SKU and title similarity can give suggestions. The manager or Admin must review conflicting or insufficient evidence. A current approved link requires evidence of the exact identity. The service must keep prior decisions and allow one current approved link per offer.
- FR-009. The service must keep immutable observations apart from decisions. An observation records facts from one collection. It must keep the original collection time. It must save all valid observations, including those with an unchanged price. Raw evidence expires after 30 days. The service must retain normalized facts and audit records.
- FR-010. The service must hold a candidate price at least 20% less than the median. Use the last five to seven valid published prices of the same offer. If fewer than five exist, the rule does not apply. Exclude held, rejected, and candidate observations. An operator must record a reason for approval or rejection. Approval keeps the original collection time. If an observation expires or is older than the current publication, the decision must not replace the current publication. An expired approved result requires a new collection.
- FR-011. Sprint 4 public catalog, comparison, and history must use approved links and published observations. An eligible price uses BRL integer cents and a public cash price, including Pix. Exclude shipping, installments, coupons, and prices for members, subscribers, or signed-in users. Prices expire after 24 hours. Current comparison also requires `available` stock. A newer publication with `unavailable` or `unknown` stock removes eligibility. Show all ties. If no price qualifies, show that result. Public reads exclude held and rejected observations and private evidence.
- FR-012. The API and workers must log category discovery, store-wide discovery, and product retrieval in JSON. Include source, domain, operation, request ID, time, outcome, and duration. If these values are available, include job and offer IDs, HTTP status, and destination host. Record redirects, denials, blocks, and retry times. Exclude tokens, cookies, credentials, raw pages, and sensitive query values.
- FR-013. The service must enforce roles for source policy, collection status, review, and reactivation. It must record actor, action, entity, time, and before and after values for policy, limits, links, and review changes. Preserve monitoring ownership. Errors must give safe messages and tell the operator what action is possible.
- FR-014. The team must supply a documented API handoff and test the backend with persistent services. The frontend partner must supply the frontend revision and browser evidence for acceptance.
- FR-015. The team must record each approved rule change and its reason. It must record functional tests, defects, fixes, retests, and actions for unresolved defects.
- FR-016. The backend refactor must preserve existing routes, successful responses, business behavior, stored data, and authorization. It must apply the project standards to catalog, monitoring, and profile. It must use a common safe error shape and preserve published codes, statuses, headers, and permitted details. The refactor itself requires no database migration. [Backend standards](../../docs/refactor-backend-standards.md).

### Key Entities

| Entity | Purpose |
| --- | --- |
| Source policy | Admin approval, discovery scope, access limits, and block state |
| Offer and product | Normalized sale URL and shared product identity |
| Match decision | Evidence, current link, and operator history |
| Collection intent and cycle | Saved work, delivery, attempts, timing, and outcome |
| Observation and review | Original collection facts and separate decisions |
| Publication | Reference to an observation that public views can use |
| Audit record | Actor, action, entity, time, and changes |

## Success Criteria

### Measurable Outcomes

| Criterion | Sprint 5 obligation | Acceptance evidence | Result |
| --- | --- | --- | --- |
| SC-001 | Complete second module | Show both controlled discovery modes. Show one separate live walkthrough within the approved scope from discovery to public reads. Show a controlled review in the browser. Record the revisions for all three repositories. | Pending |
| SC-002 | Database integration | Show create, read, and update for policy, jobs, and review. Show that restart preserves identities, original times, decisions, and public history. Show zero duplicate observations after redelivery. | Pending |
| SC-003 | Business rule updates | Record every approved rule change with its prior behavior, new behavior, approval reference, reason, and test. Show that the limits and identity rules pass. | Pending |
| SC-004 | Functional tests | Record results for all three stories, access roles, ownership, errors, and logs. Show that backend refactor tests preserve the Sprint 4 contract. Include both discovery modes, persistence, public regression, and browser results. | Pending |
| SC-005 | Bug fixes and retests | Record each defect, its cause, fix revision, and retest result. Record the owner and action for each open defect. Resolve defects that prevent acceptance. | Pending |

## Assumptions

- Use the recorded RoboCore 3D printing approval `robocore-3d-2026-12-01` only within its recorded scope. It covers 206 product URLs and same-domain redirects. It gives a ten-second interval, a 100-offer limit, 30-day evidence retention, and Admin review after a block. Make sure that each live discovery entry page falls within the approval before use. Obtain a separate Admin approval before a live store-wide crawl.
- The controlled store supplies both discovery tests. The live walkthrough supplies separate evidence. Sprint 4 evidence supplies the baseline.
- The frontend partner owns browser work. Sprint 6 owns monitoring notifications and groups. Sprint 7 owns dashboards, reports, broad search, and filters. The asynchronous read model stays future work.
- Preserve configurable worker concurrency and independent domain budgets for the later serial versus parallel experiment.

## Baseline and rule changes

The coordination checkout is `7c58f51`. The backend checkout is `5776d65`. Sprint 4 evidence records manual intake, single-offer collection, hold decisions, status recovery, and public API tests. The backend worker is a scaffold. The coordination Compose file has no RabbitMQ or worker service. Sprint 4 browser evidence stays pending. [Sprint 4 evidence](../003-catalog-comparison/delivery-evidence.md).

| Rule | Baseline and Sprint 5 change | Reason and approval basis |
| --- | --- | --- |
| Scope | Add both discovery modes to manual category intake. | Discover new offers while the Admin controls access. [Project rules](../../price-crawler.md#3-fontes-e-descoberta) |
| Collection | Add durable scheduled and manual jobs to single-offer collection. | Recover after service interruptions and share domain limits. [Project rules](../../price-crawler.md#7-fila-agendamento-e-falhas) |
| Retry and block rules | Sprint 4 paused on HTTP 429 and on HTTP 503 with `Retry-After`. Sprint 5 retries ordinary throttling and temporary errors under FR-006 and FR-007. | Temporary errors can clear after the required wait. Blocks still require Admin review. [Decision record](delivery-evidence.md#approved-decisions) |
| Lower offer limit | Apply the lower limit immediately. Continue collection for existing active offers. Deny registrations and reactivations at or above the limit. | The limit controls admission and preserves collection for existing active offers. [Decision record](delivery-evidence.md#approved-decisions) |
| Identity | Sprint 4 link checks compare identifiers. Sprint 5 decisions also require variant and package evidence. | Prevent comparison of different variants or packages. [Baseline contract](../003-catalog-comparison/contracts/api.md) and [project rules](../../price-crawler.md#4-catálogo-e-identidade) |
| Publication | Add operator decisions for held observations. Keep original times and prevent replacement by older results. | Keep suspect prices private and preserve the order of public results. [Project rules](../../price-crawler.md#52-observação-coletada-e-preço-publicado) |
| Store logs | Add structured store logs to the API and workers. | Give operators enough data to diagnose access and collection problems. [Project rules](../../price-crawler.md#10-observabilidade-e-auditoria) |

The project rules and the Sprint 5 request supply the scope for these changes. Test evidence stays pending. [Sprint obligations](../../requisitos-por-sprint.md#entregas-obrigatórias---sprint-5) and [academic requirements](../../requisitos.md).
