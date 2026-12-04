# Feature Specification for Operations and Acceptance

Feature branch `sprint-7-planning`. Date 2026-12-04. Status Draft.

This feature defines two acceptance milestones for Price Crawler. Sprint 7 gives visitors better catalog queries and gives operators a summary of collection and review activity. Sprint 8 shows that the three modules work together for each role.

## User Scenarios & Testing

### User Story 1. Find an offer and read price history (P1, Sprint 7)

A visitor finds a product and compares its current offers with its published history. The catalog shows enough price information to help the visitor select a product.

Independent test. Use a catalog with offers from different stores. Include fresh, expired, unavailable, and unpublished observations. Put a matching product beyond the first 2,000 products in the default order.

1. Search separately by title, brand, model, and GTIN. A GTIN identifies a product on a bar code. Each search finds the applicable product, including a match beyond the old search limit.
2. Set the brand, store, and availability filters. Sort by best price. The results match the filters across pages. The catalog shows the same best price as the comparison under the same conditions.
3. Open the price report for one product and select one offer. Apply the period, store, and availability filters. Each result shows its original collection time and published values.
4. Open a product with no eligible offer. The catalog gives no best price. The report can still show published history.
5. Open a product with accented Portuguese text. The app shows the accents in the product name and Portuguese labels for generated variant and packaging descriptions.

### User Story 2. Find and diagnose an operations problem (P1, Sprint 7)

A manager or admin uses the dashboard to find an offer, a failed collection, or a pending review. The operator can open the applicable record directly.

Independent test. Save offers, collection jobs, and reviews for two domains. A job is a record of work for the worker. Include more records than one page can show.

1. Open the dashboard as a manager or admin. Compare the four counts with the saved records. Select a domain and a status. Open each applicable detail list. Each list contains the records for the selected count and filters.
2. Search offers by title and URL. Search products by title, brand, model, and GTIN. The first page and the subsequent pages use the same query.
3. Open the jobs list. Find a saved job by its domain and status. Open its details from the list. The job remains available after a new browser session starts.
4. Do a source change, a limit change, a catalog change, a link change, a review decision, and an alert rule change. Each applicable audit record identifies the change and its actor.
5. Send a permitted request and a denied request. Cause a request error and a worker retry. Each completed request or job attempt has one summary with its actual result. The summary contains the applicable identifiers and no credentials.

### User Story 3. Complete the visitor and entrepreneur journeys (P1, Sprint 8)

A visitor can compare prices in the public catalog. An entrepreneur uses the same catalog to monitor a product and read the alert for a price change.

Independent test. Use two entrepreneur accounts and a product with controlled price observations. Use the browser and direct API calls for the access tests.

1. Find a product without signing in. Open its comparison, its published history, and the store link. Return to the catalog through the app.
2. Sign in as an entrepreneur. Create a monitoring, configure a rule, and add a product to a private interest group. Publish a price that meets the rule. The owner receives one notification.
3. Open the list of notifications and the detail page. Both name the product and the store for the offer that triggered the alert. Mark the notification as read. Restart the API. The notification still shows as read.
4. Sign in as the second entrepreneur. Try the first account's protected links and API requests. The system denies access to the first account's monitorings, rules, groups, and notifications.

### User Story 4. Complete the manager and admin journeys (P1, Sprint 8)

A manager can register an offer URL and review its evidence. An admin can approve a source and set its limits. These actions support the same public catalog that visitors use.

Independent test. Use one approved live source for discovery and collection. Use controlled data for repeatable identity, anomaly, and permissions tests.

1. Configure an approved source and its limits as an admin. Start discovery and collect one offer from the live source. Record the source, the result, and the revisions for the demonstration.
2. Register an offer URL as a manager. Open an identity review and an anomaly review. Read the available evidence before making a decision. The app shows current prices and history according to the publication rules.
3. Open a review that has incomplete saved evidence. The review remains available. The preview shows the evidence that exists.
4. Try an admin action as a manager. Try operations routes as a visitor, a consumer, and an entrepreneur. The system denies each request. The same users can still open the public catalog.

### Edge Cases

- Search and filters can return zero results. The page shows an empty state. A query error shows an error state.
- A failed collection does not renew the last published price or change the product availability. An expired price cannot become the best current price.
- A pending or rejected observation cannot enter public history. A published observation that enters history only cannot replace a newer current price.
- A retry can produce a second job attempt. Each attempt has its own summary. A retry cannot create a duplicate notification or audit record for the same change.
- An older notification can have no available label. It remains readable and keeps its existing links and read state.

## Requirements

### Functional Requirements

#### Sprint 7

| ID | Requirement |
| --- | --- |
| FR-701 | The operations dashboard must show counts of fresh offers, expired offers, failed collections, and pending reviews from saved records. The system must restrict access to managers and admins. The dashboard must support domain and status filters. Each count must open its detail list with the applicable filters. |
| FR-702 | Visitors must be able to read a published history report for a product or offer. They must be able to filter it by period, store, and availability. Each entry must show the original collection time, store, availability, and any price and payment condition. The report must distinguish history from current prices. |
| FR-703 | The public catalog API must search by title, brand, model, and GTIN across the catalog. It must filter by brand, store, and availability before it selects a page. It must keep the default title order and offer ascending best price order. Products without an eligible price must appear last in best price order. |
| FR-704 | Each catalog result must give `bestPrice`, `eligibleOfferCount`, and `offerCount`. The best price and eligible offer count must use the comparison rules for published offers. The total offer count must use publicly visible offers for that product. If no offer qualifies, the system must give no best price. |
| FR-705 | Product text must keep Portuguese accents from collection to catalog reads. The system must give Portuguese labels for generated variant and packaging descriptions. The team must correct affected saved display text where the original value is known. The correction must preserve product identities and offer links. |
| FR-706 | Managers and admins must be able to search offers by title or URL and filter them by domain and status. They must be able to search products by title, brand, model, or GTIN. The API must apply each query before it selects a page. Existing review type and status filters must remain available. |
| FR-707 | `GET /api/v1/operations/catalog/jobs` must give pages of saved jobs to managers and admins. It must list jobs from newest to oldest and support domain and status filters. Each result must allow navigation to the existing job detail. |
| FR-708 | The team must record the approved export decision in the Sprint 7 evidence. The MVP workflows use in-app queries and reports. PDF, XLSX, and CSV export are outside the MVP. |
| FR-709 | The system must keep the existing store logs and audit records. It must record changes to sources, limits, catalog records, offer links, observation reviews, and alert rules. Each audit record must give the actor, action, affected record, time, and applicable values before and after the change. A separate operations log screen is outside scope. |
| FR-710 | The system must write one canonical log line for each completed application API request and each completed worker job attempt. A canonical log line is a structured summary of one unit of work. Each line must use JSON and give the duration, final status, and relevant request, job, offer, source, or domain identifiers. If an error occurs, the line must give a safe reason. If the worker acknowledges a job for retry, the line must show the retry as its outcome. The line must exclude credentials, raw request data, and sensitive query values. |
| FR-711 | Catalog, report, and dashboard reads must show loading, empty, and error states as applicable. The API must preserve existing identifiers and default list orders. The team must document added fields, query parameters, and routes in the API contract. |

#### Sprint 8

| ID | Requirement |
| --- | --- |
| FR-801 | The team must demonstrate the visitor, entrepreneur, manager, and admin journeys across the three modules. The demonstration must include discovery and collection from an approved live source. The team must record and justify each change to the approved scope. |
| FR-802 | The system must enforce the approved role matrix in the browser and API. Visitors and consumers can use the public catalog. Entrepreneurs can use their own personal records. Managers and admins can use operations. The system must reserve source and limit administration, audit access, and profile promotion for admins. |
| FR-803 | The team must complete the interface and navigation work from Sprint 6. The team must correct problems in menus, links, forms, and loading, empty, and error states in the four journeys. |
| FR-804 | The team must review identity, collection, price validity, publication, reviews, alert delivery, and ownership against the approved rules. The team must correct differences and record the result of a new test for each correction. |
| FR-805 | The notification list and detail responses must give available `productTitle` and `storeName` values. The store must come from the offer that triggered the notification. Missing labels must not hide an older notification or change its read state. The app must show the available labels. |
| FR-806 | The restricted review detail must show the available identity, price, payment condition, availability, and collection time from the saved observation. The system must omit unavailable fields and keep the review accessible. The preview must exclude raw store content and secrets. |

### Key Entities

| Entity | Meaning in this feature |
| --- | --- |
| Catalog product and offer | A product identifies a variant and package. An offer is a store listing for a product. |
| Published observation | A saved collection result that the system makes public under the publication rules. |
| Collection job and review | A job records work for the worker. A review records a decision about identity or a suspicious observation. |
| Monitoring and notification | A monitoring tracks a product for one entrepreneur. A notification gives the price event and its read state. |
| Audit record and canonical log line | An audit record identifies a change and its actor. A canonical log line gives the result of one request or job attempt. |

## Success Criteria

### Measurable Outcomes

| ID | Requirements | Acceptance evidence |
| --- | --- | --- |
| SC-701 | FR-701 | All four dashboard counts agree with saved records and their filtered lists. The two operator roles can open the dashboard. Other roles cannot. |
| SC-702 | FR-703, FR-711 | All four search fields find their expected matches. A result beyond the old search limit appears. Combined filters and sorting give the expected records across pages. The app shows loading, empty, and error states during the applicable reads. Contract examples show the new queries and the default order for existing clients. |
| SC-703 | FR-702, FR-704 | Catalog and comparison agree on the best price in each case. Do tests for a tie, an expired offer, and a product without an eligible offer. No pending or rejected observation enters public history. |
| SC-704 | FR-702, FR-707 | The report can show one product and one offer across pages. Each report filter gives the expected entries. The operator can find a saved job and open its detail without entering its identifier. |
| SC-705 | FR-705, FR-706 | Accented source text survives collection and catalog reads. Known affected saved text reads correctly. Operators find the expected offers and products with the new queries. |
| SC-706 | FR-708, FR-709, FR-710 | Evidence lists one saved audit record for each required action and one summary for each tested request or attempt. Logs show success, denial, error, and retry. Test credentials and sensitive query values stay out of the summaries. The sprint evidence states the export decision. |
| SC-801 | FR-801, FR-802 | All four journeys pass in the browser with the recorded revisions. The team records a successful discovery and collection from an approved live source. Each allowed or denied role case gives the expected result. |
| SC-802 | FR-802, FR-805 | One qualifying publication causes one notification. The notification gives the expected product and triggering store. The notification stays read after restart. A second entrepreneur cannot access it. |
| SC-803 | FR-802, FR-806 | An operator can read the available evidence in identity and anomaly reviews. A review with missing values stays accessible. A request without the required role cannot read its preview. |
| SC-804 | FR-803, FR-804 | A test result covers each business rule under review. Each correction has a passing retest. The sprint evidence records usability corrections and the results for the affected journeys. |

Record the date, revisions, results, defects, corrections, and remaining gaps for each milestone. If the evidence shows the required result, record a pass.

## Assumptions

- If the visitor combines store and availability filters, both filters apply to the same public offer. The catalog summary uses the full set of public offers for the product. The summary follows the comparison rules.
- Keep the current monitoring and notification screens for the entrepreneur. The operations dashboard supplies the Sprint 7 dashboard requirement.
- Use controlled data for repeatable tests. Use an approved live source as separate evidence for Sprint 8.
- Use the existing routes for current clients. Add the approved contract changes without a client migration.

### Dependencies

| Source | Dependency and evidence |
| --- | --- |
| [Sprint 3](../002-user-access-monitoring/spec.md) | Sprint 8 uses authentication, profiles, owner permissions, and the four monitoring operations. |
| [Sprint 4](../003-catalog-comparison/spec.md) | Sprint 7 uses public catalog, comparison, publication, and history. Sprint 8 requires the browser journey and live source evidence. |
| [Sprint 5](../004-collection-operational-review/spec.md) | Sprint 7 uses saved jobs, reviews, and store logs. Sprint 8 requires integrated discovery, collection, review, and publication. |
| [Sprint 6 specification](../005-monitorings-notifications/spec.md) | Sprint 8 uses alert rules, notifications, read state, groups, and publication and approval triggers. Sprint 8 owns the deferred interface and navigation acceptance. |
| [Sprint 6 evidence on this branch](../005-monitorings-notifications/delivery-evidence.md) | The Phase 7 record reports passing backend tests and lists open convergence tasks. The newer record in the shared coordination checkout reports completion of T035, T040, and T056 through T069. It records the convergence start at coordination revision `4df7001` and backend revision `95fbaba`, with local changes. Use revisions that identify the tested changes and collect fresh browser evidence for Sprint 8. |

### Requirement Sources and Decisions

The sprint document defines ten obligations. The table records the scope decision for each obligation. Current source evidence comes from the local backend and frontend checkouts. The backend head was `95fbaba`. The frontend head was `47de3e8`. Both checkouts also contained local changes.

| Source | Current evidence and decision | Requirements |
| --- | --- | --- |
| [7.1 Dashboard](../../requisitos-por-sprint.md#1-dashboard) | The operations area has detail lists. Add the operations summary. Keep the entrepreneur screens. | FR-701, FR-707, FR-711 |
| [7.2 Reports](../../requisitos-por-sprint.md#2-relatórios) | The product page shows published history. Extend that screen for the report. | FR-702, FR-711 |
| [7.3 Search](../../requisitos-por-sprint.md#3-pesquisas) | The browser searches title, brand, and model from up to 2,000 products. Add the catalog and operator API queries. | FR-703, FR-706 |
| [7.4 Filters](../../requisitos-por-sprint.md#4-filtros) | The operations area can filter reviews by type and status. Keep those filters and add the approved filters. | FR-701, FR-702, FR-703, FR-706, FR-707 |
| [7.5 Export](../../requisitos-por-sprint.md#5-exportação-quando-aplicável) | The product decision excludes file export. In-app queries and reports meet the workflow needs. | FR-708 |
| [7.6 Logs or operation history](../../requisitos-por-sprint.md#6-logs-ou-histórico-de-operações) | Store logs and audit records already exist. Keep them, close audit gaps, and add request and job summaries. | FR-709, FR-710 |
| [8.1 Complete functionality](../../requisitos-por-sprint.md#1-todas-as-funcionalidades-implementadas) | Prior sprints provide the three modules. Record integrated browser evidence and an approved live demonstration. | FR-801 |
| [8.2 Permissions](../../requisitos-por-sprint.md#2-controle-de-permissões) | Roles and owner protections exist. Demonstrate them across the app and correct gaps. | FR-802 |
| [8.3 Usability](../../requisitos-por-sprint.md#3-melhorias-de-usabilidade) | Screens exist. The frontend critique lists gaps. Close deferred Sprint 6 usability work and correct problems from the main journeys. | FR-803, FR-805, FR-806 |
| [8.4 Business rules](../../requisitos-por-sprint.md#4-revisão-geral-das-regras-de-negócio) | Existing specifications define the rules. Review the combined behavior and correct differences. | FR-804 |

### Frontend Critique Sources

Each row maps a backend finding from the [frontend critique](../005-monitorings-notifications/frontend-ux-critique.md#4-scope-breakdown-frontend-only-vs-requires-backend-change) to a requirement.

| Finding | Backend requirement | Gate |
| --- | --- | --- |
| F2. Catalog card data | FR-704 | SC-703 |
| F3. Catalog text | FR-705 | SC-705 |
| F6. Notification labels | FR-805 | SC-802 |
| F8. Public catalog search | FR-703 | SC-702 |
| F10. Review evidence | FR-806 | SC-803 |
| F14. Operations search | FR-706 | SC-705 |
| F15. Recent jobs | FR-707 | SC-704 |

### Reference for Request and Job Summaries

Stripe describes a canonical log line as a summary at the end of a unit of work. FR-710 applies that pattern to application requests and worker attempts. [Stripe engineering article](https://stripe.com/blog/canonical-log-lines)
