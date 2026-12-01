# Feature Specification for Sprint 4 Catalog and Comparison

Feature branch. Unassigned.

Date. 2026-11-26.

Status. Draft.

Input. The six Sprint 4 obligations, the general project requirements, and the approved Price Crawler MVP.

## User Scenarios & Testing *(mandatory)*

### Module sequence

Sprint 4 delivers the catalog and comparison module. A visitor can find a shared product and compare its linked offers. The visitor can read published price history and open the store page. The approved plan requires enough live collection to show this journey. [Approved plan, sections 2, 4, 5, and 12.1](../../price-crawler.md), [general project requirements](../../requisitos.md), [six Sprint 4 obligations](../../requisitos-por-sprint.md#entregas-obrigatórias---sprint-4).

A canonical product identifies the exact variant and package. The proposed flow lets a manager or admin select or create a canonical product. The operator registers one offer URL within an approved store category. The operator makes sure that the offer matches the product and requests collection. The application reads the store page and saves the price, payment condition, and availability. The public comparison and history use the results that the application accepts.

Sprint 5 delivers the collection and operational review module. An Admin selects either an approved category or the approved store-wide scope. The crawler discovers offer pages within that scope. Queueing and scheduling control recurring collection. The crawler collects product identifiers and sale conditions. [Approved delivery sequence](../../price-crawler.md#121-sprints-simuladas-e-critérios-de-aceite).

If the GTIN or the brand and model agree, the system can link the offer to the canonical product. The system does not compare variant or package descriptions or unit counts. The public catalog uses approved offers from stores in the configuration. Sprint 5 delivers discovery, scheduling, matching, and review.

### User Story 1. Compare prices and inspect their history (Priority P1)

A visitor finds a product and its lowest eligible price. The visitor reads the payment condition and collection time and opens the store page. This public journey is the primary outcome of the first module.

Independent test. Put two offers with successive published observations in the controlled environment. An observation is a record of facts from one collection. Use the catalog, comparison, and history without signing in. Open the store link. Return to the product and the catalog.

Acceptance scenarios.

1. Open a product with published observations from the catalog. The page shows the variant, package, eligible offers, and lowest price. Each eligible offer shows the store, BRL price, payment condition, and collection time. The page states that prices exclude delivery costs.
2. Compare two eligible offers for the same product. The lower price wins regardless of display order. The page shows equal lowest prices as ties. The comparison excludes offers linked to a different product.
3. Return to a product with an offer whose last published price is expired, unavailable, or of unknown availability. The offer cannot win. The visitor can still read published history. The page distinguishes expiry, unavailability, and unknown availability. If no offer qualifies, the page states that there is no comparable current price.
4. Open the history for a product with a more recent observation on hold. History shows only published entries. Each entry gives the original collection time and the availability. If an entry has a price and payment condition, history shows them.
5. Open a public link directly without signing in. Refresh the page. Use browser Back. The same public pages work with all project roles and during an outage of the identity service. The visitor can return from history to comparison and from comparison to the catalog. The visitor can identify the store link before leaving Price Crawler.

### User Story 2. Prepare and collect an offer from a real store (Priority P1)

A manager or admin selects an existing canonical product or creates one. The operator enters a URL within an approved source and category. The operator makes sure that the offer matches the product and requests collection. The application shows publication, a hold for later review, or an error. The catalog needs store data with a record of its source.

Independent test. Use an Admin approval record for the source and category. Sign in to the application. Use a verified product and store URL. Request collection from the real store. Find the comparison and published history in a separate signed-out session.

Acceptance scenarios.

1. Use sufficient identity evidence for an offer from an approved source. Register the product and URL as a manager or admin. Make sure that the variant and package match. Request collection. The application links the result to the product and gives the operator its status. If the application accepts an available result, that result appears in public comparison and history.
2. Submit a URL for an offer that already exists. The application does not create a second offer. It directs the operator to the existing offer. Try to approve a link with missing or conflicting evidence. The application does not create the link and explains what evidence the operator needs.
3. Request a protected page or submit a protected action as a visitor, consumer, or entrepreneur. Do the same test with an expired session. The application denies these requests and makes no state change. A visitor can sign in. A user without the required role can return to the public catalog. A user with an expired session can sign in again.
4. Try an offer with a disallowed URL or redirect. Do tests for a blocked or unreachable store, invalid collection data, and a storage error. If registration or collection fails, the application gives the affected action and what to do next. The failed attempt produces no public price. The last publication keeps its original collection time.
5. Use five to seven qualifying prior published prices for the same offer. A median is the middle value of a set in order. If there are two middle values, use their average. Collect a valid price at least 20% below the median.

   The application holds the observation and tells the operator that it requires review. The public history and comparison exclude the held observation. The prior published price can remain eligible under the original availability and freshness rules.

### User Story 3. Return to saved catalog data after restart (Priority P1)

A visitor can reopen the same comparison and history after a normal restart. An operator can reopen the saved offer and see the collection result. The catalog and its history must remain available after a restart or an error.

Independent test. Create an offer through the application. Request two separate collections. Record the saved state.

Stop the local stack. Start it again with the same storage. Reopen the screens in a new session before reseeding or collecting again.

Acceptance scenarios.

1. Save a product, an approved link, and two published observations with the same price. Restart the stack with retained storage. Open the product in a new browser session. The application gives the same product and offer IDs and two history entries. The entries retain the original times, payment conditions, and availability. The application uses the current time to determine eligibility.
2. Cause a save error or interrupt the response. Read the result again. If a retry is applicable, try the operation again. The application distinguishes a known error from an uncertain result. It reports success only after it finds a saved result. It does not create a duplicate offer or a second observation for the same collection.
3. Start the updated stack with retained Sprint 2 data and two entrepreneurs with private monitorings. Use the new catalog and the existing monitoring flow. The existing product references still resolve. Each owner can use their own monitorings. Public catalog and operator access do not reveal another owner's data.

### Edge Cases

- The application gives different messages and recovery actions for an empty catalog, an unknown product link, and a read error. It does not report a network or storage error as an empty result.
- A GTIN is a global product identifier. The application rejects malformed GTINs and invalid GTIN check digits. It keeps leading zeros in a GTIN. It rejects required fields that are blank or contain only whitespace. It rejects fractional or out-of-range unit counts. It rejects non-web URLs.
- Concurrent or duplicate requests for the same normalized URL produce one offer. A normalized URL uses the standard format for its source. A request for the same collection produces at most one observation. A separate valid collection creates a new observation even for the same price.
- If stock signals conflict, the application records unknown availability and keeps the evidence. An accepted unavailable or unknown observation removes the offer from current comparison. A failed attempt does not change availability or renew a price.
- A price expires exactly 24 hours after collection. With four qualifying observations, a price decrease cannot trigger a hold. With five or more, a decrease of exactly 20% triggers a hold. A late result cannot replace a newer publication.

## Requirements *(mandatory)*

### Functional Requirements

- FR-001. Public catalog flow. The application must provide a public catalog, product comparison, and published history. The comparison must identify the canonical product, its variant, and its package. It must give the store and approved URL for each offer that it shows. The public journey must require no identity or personal data.
- FR-002. Navigation. The application must link the catalog to the comparison and the comparison to history. It must provide return paths. The operator must be able to open the product or offer form from the operator list. The operator must be able to return without saving.

  After a save, the operator must be able to open the offer and its collection status. After publication, the operator must be able to open the public comparison. Public and operator screens must support direct links, refresh, and browser history. The existing profile and monitoring entry points must remain available.
- FR-003. Role and ownership. The server must reuse existing authenticated identities and effective roles. It must enforce access for each protected action. Visitors and all four roles can use the public catalog. A manager or admin can register products and offers, approve verified links, request collection, and read the result.

  Only an Admin can approve or activate sources and set source limits under the existing rules. Sprint 4 adds no source configuration screen or role administration flow.

  Entrepreneurs retain access to their own monitorings. The manager and admin roles give no access to another owner's monitorings. Public responses must exclude profiles, monitorings, operational evidence, and held observations.
- FR-004. Canonical product fields. The application must require a nonblank title, an explicit variant description, and a package description. It must also require a positive whole-number unit count within the range of the existing model. It must use the same format for the title as existing product data. Brand and model or MPN are optional. An MPN is a manufacturer part number.

  If a request includes a brand or model, that field must have a nonblank value. GTIN is optional. On new writes, a GTIN must contain 8, 12, 13, or 14 digits and a valid check digit.

  The application must keep leading zeros. It must still read existing products. The operator must make sure that an existing optional identifier is valid before using it for a new link.
- FR-005. Offer URL and identity. The application must require an absolute HTTP(S) product-page URL within an active approved source and category. It must reject URLs with embedded credentials and unsafe or unapproved destinations before sending a request. It must also reject redirects to unapproved destinations before sending a request.

  A normalized offer URL must be unique. An offer can have at most one current approved link to an existing canonical product. The manager or admin can approve a link with a matching GTIN or normalized brand and model or MPN. The server does not compare variant or package descriptions or unit counts. A brand and model match can link different variants or packages.

  A store SKU or title similarity alone cannot establish identity. A SKU is a stock identifier for a store. If identity evidence is missing or conflicts, the offer must stay out of public comparison and history. The server must enforce form, format, and business rules. The form must show feedback.
- FR-006. Minimal live collection. The application must collect at least one real observation through the existing application flow. It must use one store and one category that an Admin approves. It must save the source, collection time, and identity evidence. It must save valid BRL prices and payment conditions. It must record availability as available, unavailable, or unknown.

  The application must use the public cash-equivalent price, which can include Pix. It must exclude freight, installments, coupons, memberships, subscriptions, and account-only prices. It must store prices in integer BRL cents. The approved source policy must apply to all requests, redirects, and retries.

  The application must enforce the approved limit on active offers. The initial project limit is 100. It must allow at most one request at a time per domain. Starts must have at least 10 seconds of spacing unless the documented policy requires a longer interval.

  If a source blocks a request or returns a CAPTCHA, the application must pause collection and call for policy review. It must obey applicable rate limits and Retry-After. Collection supplies the price. The operator does not enter a price.
- FR-007. Publication and history. The application must save valid observations apart from publication decisions. It must keep the original collection time and save separate observations for repeat prices. It must not change an observation. It must keep normalized observations for the life of the offer. Under the approved policy, raw evidence and debug data must expire after 30 days.

  The application must compare the new price with the median for the same offer. If seven or more valid prior published prices exist, use the last seven. If five or six exist, use all of them. The rule requires at least five. The application must hold a new price at least 20% below that median.

  It excludes held observations, rejected observations, and the candidate. Only authorized operators can read held observations. A hold does not change the published state. Public history must use published observations. It must retain the original collection time and availability. If a price and payment condition exist, history must retain them.

  Failed attempts must leave published facts in place. The 24-hour limit starts at the original collection time. A newer accepted unknown or unavailable observation replaces older availability. A late result cannot replace a newer published state.
- FR-008. Eligible comparison. The application must calculate the best price from published offers for the same product. The application must limit eligibility to offers with approved links, available stock, and unexpired prices.

  The application must show the lowest eligible price, its payment condition, and ties. It must state that prices exclude delivery costs. If no price qualifies, it must explain the result. It must show collection time and freshness and distinguish history from current prices. It must not put zero in place of a missing, ineligible, or failed price.

  The current API joins the product, offer, source, publication, and observation records. A future design uses an asynchronous read model for each product. A read model stores data prepared for public reads. Each saved observation and each published decision requests a rebuild for that product.

  The rebuild must use approved links and published decisions. A held observation must not change public results. A late observation must not replace a newer published result. The API must apply the 24-hour limit at read time. The future process must retry failed rebuilds and recover missed work. [Query analysis](research.md#query-analysis-and-future-read-model).
- FR-009. Error messages and recovery. The application must identify the invalid field and explain the correction. It must keep safe form values after recoverable errors. For a duplicate, it must show how to open the existing offer. If identity does not match, it must direct the user to the identity evidence. If access fails, it must give the applicable sign-in or public screen.

  It must distinguish unavailable data and service or source errors from empty results. For a temporary error, it must give a retry path. If a source blocks access, it must direct the operator to policy review. After an uncertain write, the user must be able to read the stored result before trying again. A source pause or cooldown must still permit authorized recovery that uses only stored data. Public errors must exclude credentials, internal details, private data, and raw evidence.
- FR-010. Stored data and compatible startup. The application must save product identities, offers, approved links, observations, and publication state in the approved database. It must recover saved IDs and original facts after a normal stop and start without reseeding.

  An upgrade must keep existing products, identifiers, identity protections, and ownership protections. The application must get only the new database permissions that it needs. A failed write must not leave a broken public reference or report success. The application must process repeated submissions and repeated delivery of a collection result without duplicate records.
- FR-011. Reproducible tests and review. Extend local setup for the new flow. Record the actual coordination, backend, and frontend revisions. Include repeatable tests for prices, identity, boundaries, roles, restart, errors, and controlled collection results. Include a separate walkthrough with a real source.

  Review changes against constitution Article VI. Record what changed and why. For changes to control flow or side effects, record the entry point and error paths. Record the applicable formatting, lint, and static analysis results.

  Use clear names and direct control flow. Make side effects and dependencies clear. Resolve new complexity findings or record an approved exception. Keep the service contract and setup instructions consistent with the implementation.
- FR-012. Organized commits. Record descriptive commits in the owning GitHub repositories as each testable increment becomes ready. Examples include persistence and protected intake, collection and publication, public navigation, and tests and documentation.

  Link each increment to its repository, revision, and behavior or evidence. Record reviews and the results of checks that the team did. Keep credentials and private evidence out of commits. One bulk commit on delivery day cannot show progress during development.

### Key Entities

| Entity | Meaning and relationship |
| --- | --- |
| Canonical product | A shared product identity has a normalized title, an explicit variant, and a package. Identifiers are optional. Existing monitorings retain their product references. |
| Approved source | An Admin approves a domain and category. The source has an active flag, collection limits, and a policy decision record. |
| Offer and approved link | An offer is a normalized store page. One offer has at most one current link to a verified canonical product. The offer has the store URL and evidence. The shared product has the product identity. |
| Collected observation | An observation retains facts from one collection for one offer. It keeps the original time, availability, valid price and payment condition, and evidence within the specified limits. |
| Published offer state and history | The accepted facts point to the original observation. Public history uses published observations. The application restricts access to held records. |

## Success Criteria *(mandatory)*

### Measurable Outcomes

- SC-001. Full flow. A teammate uses the documented local setup and records one approved live store URL from intake through collection and publication. The teammate demonstrates signed-out comparison, published history, and the store link. A separate controlled browser test shows two eligible offers for the same variant and package. It identifies the actual minimum.
- SC-002. Restart persistence. After one normal restart with retained storage, a fresh session retrieves the same product, offer, and approved link. It also retrieves at least two published observations with the same facts and history count. The session retrieves the records before reseeding or recollection. A test retrieves at least one existing owner's monitoring for the same product ID.
- SC-003. Validation and permissions. All recorded acceptance tests pass. The tests cover blank required fields, invalid quantity and GTIN, and malformed or disallowed URLs and redirects. They cover duplicate and concurrent registration, the approved category and source limits, and unresolved or conflicting identity. They also cover no current price, expiry, the anomaly threshold, roles, and ownership. Rejected cases produce zero unintended writes or unauthorized disclosures.
- SC-004. Errors and recovery. A reviewer can identify the problem and next action in each demonstrated error message. The messages cover fields, duplicates, authorization, sources, persistence, and uncertain results. The user uses the displayed recovery path to finish at least one corrected form submission. The user also completes at least one operation after a temporary error.
- SC-005. Navigation. One teammate completes the catalog-to-store and operator intake-to-comparison journeys in the same application. The teammate uses no manually entered intermediate addresses. Public pages support direct entry and refresh. The return links from history and comparison open the expected pages.
- SC-006. Commit traceability. GitHub history shows at least three distinct and substantive Sprint 4 increments across the affected repositories during development. The report identifies the acceptance revision for each delivered repository. It links each of the six academic obligations to actual evidence or states that it is pending.

### Evidence for the Six Sprint 4 Obligations

The delivery report must state the dates, verified revisions, and environment. It must give the actual steps and results. It must list errors, fixes, retests, pending items, and changes that the team approved. Name the teammate who reports a result. Record the available evidence for that result. If the team receives pre-board observations, include them.

| Obligation from the sprint brief | Acceptance evidence |
| --- | --- |
| 1. Primeiro módulo totalmente funcional | Record a dated browser walkthrough for real offer intake, live collection, public comparison, published history, and the store link. Record the Admin approval, category, URL, original collection time, extracted facts, and public view. Include a separate test with two controlled offers. See FR-001, FR-003, FR-005 to FR-008, FR-011, and SC-001. |
| 2. Persistência de dados | Record the saved IDs, link, observation times, and counts before and after a restart with retained storage. Record the monitoring regression test for the owner. See FR-007, FR-010, and SC-002. |
| 3. Validações | Record form and direct operation tests for required fields, formats, limits, identity, publication, authorized roles, and ownership. Compare the state before and after rejected writes. See FR-003 to FR-008, FR-010, and SC-003. |
| 4. Mensagens de erro | Record errors in validation, access, collection, and storage. Record the recovery action that the application shows. Include correction and retry evidence. See FR-009 and SC-004. |
| 5. Navegação entre telas | Record the public and operator journeys, return paths, direct links, refresh, and browser Back. Record empty, unavailable, and restricted screens. See FR-001 to FR-003, FR-009, and SC-005. |
| 6. Commits organizados | Link actual GitHub commits by repository and increment. Record the acceptance revision for each delivered repository. Include the available results of checks. See FR-011, FR-012, and SC-006. |

## Assumptions

### Inspected baseline

The baseline uses evidence from the inspection on 2026-11-26.

| Evidence | Reuse and remaining work |
| --- | --- |
| [Sprint 2 specification](../001-project-foundation/spec.md), [implemented model](../../docs/data-model.md), and [delivery assessment](../../docs/sprints/sprint-02.md) | Sprint 2 added stored profiles, product identities, and monitorings with validators and indexes. It has evidence for a local restart. The assessment has gaps in independent reproduction and remote testing. The catalog can reuse the product collection and existing references. The initial model has no offers, approved links, observations, or publications. |
| [Sprint 3 specification](../002-user-access-monitoring/spec.md) and [delivery evidence](../002-user-access-monitoring/delivery-evidence.md) | Reuse local deployment, hosted registration and sign-in, local profiles, and roles. Reuse the product selector for entrepreneurs and the owner-scoped monitoring operations. The recorded automated and browser results are separate from the final reproduction that the user reported. The user report omits exact revisions and detailed observations. |
| Local coordination `4d5c8c5199d813fe196ebda269d0668c9e786ae9`, backend `a266d5dd4db9e66e8fdc514b80ac6d8d80f276c0`, frontend `632bff3d09c4bfa8d8c94519caff67202b84b06e` | Code inspection found a scaffold for the collector. The running application can read canonical products. The frontend has account and monitoring pages. Sprint 4 adds the public catalog, product and offer intake, live collection, publication, comparison, and price history. Prior evidence supplies the results for the running baseline. |
| [Sprint 2 source investigation](../../docs/research/real-source-feasibility.md) and [access policy record](../../docs/research/evidence/sprint-02/access-policy.md) | RoboCore is a candidate with an HTTP extraction sample and recorded limits for research. The project user approved academic use. Admin approval for live operation, a license from the source owner, and exact offer identity evidence remain separate questions. The research request and saved excerpt show feasibility only. |

### Scope, dependencies and open decisions

The approved architecture uses one application for all roles and one modular backend. Keep the existing database and identity boundary. Keep the coordinated local deployment and the separate service repositories. The plan defines interface contracts and safe changes to stored records and permissions. [Approved architecture](../../price-crawler.md#8-arquitetura-e-autorização), [glossary](../../GLOSSARY.md), [observation and publication decision](../../docs/adr/0001-separar-observacao-e-publicacao.md), [constitution v1.2.0](../../.specify/memory/constitution.md).

The proposed public list includes products with an approved offer and at least one published observation. After a current price expires, the listed product remains accessible. Catalog browsing and history for each product cover the Sprint 4 public journey. Full-text search, filters, reports, and dashboards follow the approved sequence.

Before work on the definitive adapter or live acceptance, the Admin must record the approved scope. The record includes the domain, category, sample URLs, permitted data use, redirects, and applicable limits. The RoboCore research limits require 30 seconds between request starts and a stop for review after a block. Use those limits for planning unless the operational assessment records the applicable limits. The research record names Ravi Menezes as the contact for policy.

If the Admin cannot approve RoboCore, resolve the problem or use another approved source. If the offer lacks sufficient evidence, resolve the identity problem or use another approved source. Sprint 4 still requires evidence from a real source.

One live offer can show integration within the approved limit of one real source. Use two offers for the exact same product to show minimum selection in the controlled environment. Also demonstrate repeated collection, expiry, and errors. Label synthetic records and keep them separate from the live demonstration.

Sprint 4 must obey source policy and check product identity before comparison. It must hold suspect observations and keep the facts for Sprint 5 jobs and review. Sprint 5 adds the approved six-hour collection schedule and operational recovery. Sprint 6 adds private monitoring groups, alert rules, notifications, and integration across modules. Sprint 7 adds broader queries, filters, reports, dashboards, and access to audit records.

The general project requirements call for integrated functions with tests and documentation. They also require a computational component. The approved plan puts price history in Sprint 4 and the parallel-processing experiment in a later milestone. [General requirements](../../requisitos.md), [approved delivery sequence](../../price-crawler.md#121-sprints-simuladas-e-critérios-de-aceite).
