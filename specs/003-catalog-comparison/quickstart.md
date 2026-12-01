# Sprint 4 Backend Quickstart for Catalog and Comparison

Use this guide after the backend implementation. The procedure covers the API and stored data. The partner does the browser procedure separately.

## Prerequisites

1. Use the coordination and backend checkouts.
2. Use the required version of Go, GNU Make, Docker Compose, Bash, OpenSSL, and Python 3.
3. Record both Git revisions and the test date.
4. Use a separate Compose project with temporary storage and accounts.
5. Use the existing integration test suite to create a manager, an admin, a consumer, and two entrepreneurs.
6. Get temporary access tokens with the existing client for Keycloak authorization-code tests.
7. Prepare two controlled offer URLs for the same canonical product.
8. Keep the controlled source configuration and storage separate from the live demonstration.

A canonical product identifies the exact variant and package. A controlled offer uses a test source. The Keycloak test client can do protected API tests without a browser at the redirect URL. The live API procedure requires an Admin approval record and evidence for the exact offer identity. [Local setup](../../docs/local-development.md), [repository inventory](../../docs/repositories.md).

The Sprint 4 plan includes `make setup-api`, `make build-api`, and `make test-api`. It also includes `make configure-catalog-sources SOURCE_FILE=<approved-local-file>`. A project Admin uses local administrative access to apply the source configuration. Keep the approval record separate from the configuration. [Source approval procedure](research.md#apply-a-source-approval).

## Start and Verify

1. Open the coordination checkout in a terminal.
2. Select a new Compose project for the controlled tests.
3. Use these commands to start the API, MongoDB, and identity services.

```sh
make setup-api
make build-api
make run-db
make init-db
make seed-db
make verify-db
make configure-catalog-sources SOURCE_FILE=<approved-local-file>
make run-api
make test-api
make test-integration
```

Use `make seed-db` only on a new controlled project that uses the database sample data. Apply the controlled source configuration to that project. Use the integration test suite or an HTTP client for the catalog tests. Use an authorized test account for operator writes. Send public requests without credentials. Keep secrets and tokens out of the evidence.

The default API address is `http://127.0.0.1:8082`. The API contract gives the request paths and the expected responses. [REST contract](contracts/api.md).

### Configure a Source

1. Use a local file for the proposed policy. Do not use the approval record as this file.
2. Put the independent approval record in `.secrets/catalog-source-approval.json`.
3. Run `make configure-catalog-sources SOURCE_FILE=<approved-local-file>`.
4. Use `live` for the scope of a real source.
5. Use a controlled policy for controlled tests.

The command compares the policy with the approval record. It rejects a missing record or a scope difference without a write.
Only a project Admin with local MongoDB administrative access can apply the policy.
The runtime account can read the policy but cannot change it.
[Catalog source policy](../../docs/catalog-source-policy.md), [source approval procedure](research.md#apply-a-source-approval).

### Existing Installation Upgrade and Restart

1. With temporary Sprint 3 storage, record the product ID and the IDs, states, and references for both monitorings.
2. Start MongoDB for that Compose project with `make run-db`.
3. Use the existing credentials with `make init-db`.
4. Use `make init-db` again.
5. Use `make verify-db`.
6. Make sure that the data and existing role protections stay the same.
7. Make sure that the application has the new permissions.
8. Do separate tests for partial initialization and unexpected differences in role permissions or indexes.
9. Use the operator API to register a controlled offer.
10. Link the offer to the canonical product through the API.
11. Collect twice with distinct keys and include a repeat price.
12. Record the product ID, offer ID, verified link, observation IDs, original times, and published history count.
13. Stop the stack with `make stop-all`.
14. Start the API stack with `make run-api`.
15. Before initialization, sample data writes, or another collection, read the API with a new HTTP client.
16. Make sure that the API returns the same facts and monitoring references.
17. Make sure that expired observations stay in the published history.

### Keycloak Outage

1. Use the same Compose project and environment as the restart test.
2. Stop Keycloak and the API.
3. Start only the API and its database dependency.

```sh
docker compose --env-file .env.example --env-file .env -f docker-compose.yaml stop keycloak api
docker compose --env-file .env.example --env-file .env -f docker-compose.yaml up -d --wait api
```

4. Make sure that Keycloak stays stopped after the API starts.
5. Make sure that `/readyz/public` reports that MongoDB is ready.
6. Make sure that anonymous requests return comparison and history.
7. Make sure that the existing authorization rules still protect writes.
8. Make sure that `/readyz` reports the Keycloak error.
9. Restore Keycloak with `make run-api`.

### Controlled Comparison and Recovery

1. Use the protected API to create the product and register the first controlled offer.
2. Link the offer to the product.
3. Request a collection for the offer.
4. Do the same offer steps for the second controlled offer.
5. Use the API to read the public catalog.
6. Use the resource ID to read the product comparison.
7. Read the published history for that product.
8. Make sure that the API returns the correct store URL.

Use API responses and stored records for these tests.

| Test | Result or procedure |
| --- | --- |
| Two controlled offers, ties, and product identity | The comparison gives the correct lowest price and payment condition. If prices tie, the comparison identifies both offers. It excludes a cheaper offer linked to a different product. |
| Age, stock, and anomalies | Do tests for expiry at exactly 24 hours and for no current price. Publish unknown or unavailable stock after available stock. Do a test for a failed collection. Use sets of four, five, and seven valid earlier prices. Include a set with an even number of prices. Do tests for an exact 20% decrease, held prices, repeat prices, and late results. |
| Validation and permissions | Examine the codes and fields for missing inputs and limits on quantity and GTIN. Examine the codes and fields for malformed or disallowed URLs and redirects, and incorrect identity. The API permits the manager and admin to do operator actions. It denies those actions to anonymous callers, consumers, and entrepreneurs. Each entrepreneur can access only their own monitorings. The manager and admin roles alone give no monitoring access. |
| Source limits and duplicates | If concurrent requests use the same URL, the API creates one offer. If requests use different URLs at the limit, the API does not exceed the limit. Do tests for one request at a time, spacing across restart, redirects, and a source pause. Use a controlled resolver to return a disallowed address for an initial request and a redirect. Make sure that the transport makes no connection to either address. The API can still collect eligible existing offers at the limit. |
| Errors and recovery | Make sure that the API distinguishes empty, missing, and unavailable results. Examine recovery instructions for source and storage errors. Correct one invalid request. Submit the corrected request. Recover one operation with a temporary error by reading its status and submitting the same key. Interrupt one response. Interrupt one write after observation and before publication. Make sure that public output shows only prices with stored observations. If the result already exists, the same key produces no second observation or store request. During a pause or cooldown, read status and finish the missing decision from a saved observation. Make sure that recovery makes no store request. Make sure that denial of a new request leaves its key unused. |
| Status after restart | Start with two saved attempts that say `processing`. Keep an observation without a decision for one attempt only. Restart the API. Read both statuses during a source pause. Expect `200 interrupted` with `publication_pending` and the original `collectedAt` for the saved observation. Expect `200 interrupted` with `collection_interrupted` for the other attempt. Make sure that GET changes no records and makes no store request. Use the same key to finish the missing decision. For another collection without a saved observation, use a new key only under the current source policy. |
| Source approval | Try the provisioning command without approval and with approval for a different source or scope. Make sure that the command makes no changes. Try with the runtime account. Make sure that it cannot write policy. |
| Offer identity | Submit a link with only an evidence reference. Submit one with a conflicting identifier. Make sure that the API refuses both. Submit a matching identifier with different variant and package descriptions. Make sure that the API accepts the link. During collection, give the adapter a missing or conflicting source identifier. Make sure that the last publication stays the same. |
| Retention | Use controlled dates. Make sure that expired evidence is unavailable to readers. Make sure that the expiry index can remove that evidence. Make sure that normalized observations and public history remain. |

### Live API Walkthrough

1. Make sure that the Admin approval record specifies permitted use, the category, and the limits.
2. Make sure that the evidence identifies the product, variant, and exact package.
3. If the source does not meet the requirements, correct the problem or examine a different source.
4. In a separate demonstration project, apply only the approved configuration for the real source as the project Admin.
5. Use a manager or admin access token.
6. Select or create the canonical product.
7. Register the offer URL.
8. Link the offer to the product.
9. Request one live collection.
10. Record the URL, price, payment condition, original time, and approval reference for an accepted observation with available stock.
11. Read the catalog, comparison, and published history without credentials.
12. Make sure that the API returns the correct store URL.
13. If the source blocks the request, changes, or does not respond, record the result.

[Source prerequisite](research.md#r1-real-source-selection-and-approval).

## Evidence and Commit History

| Sprint 4 obligation | Evidence |
| --- | --- |
| 1. Complete module | Record the date and results for the live and controlled API procedures. The partner gives the corresponding browser evidence for sprint acceptance. |
| 2. Persistence | Record the IDs, link, two saved observations, original times, monitoring references, and restart steps. Record the same facts before and after the restart with retained storage. |
| 3. Validation | Record the API status, fields, and stored state for each test. When the partner gives the results for the integrated forms, record them. |
| 4. Messages | Record the API errors, correction, and recovery. The partner gives evidence of the messages and recovery in the browser. |
| 5. Navigation | Record the resource IDs and store URLs from the API. When the partner gives browser evidence for navigation, record it. Until then, mark it as pending. |
| 6. Organized commits | Record at least three development increments that passed their checks. Include repository links and the accepted backend and coordination SHAs. The combined delivery records the frontend revision of the partner. |

Record the commands, environment, revisions, results, corrections, and tests after corrections. Name the teammate who gives evidence. Identify the checks that are pending.

Give the code review order for constitution Article VI. Include the entry point, changes in state, and error handling. Record the applicable checks for format, lint, static analysis, and the API contract. [Frontend handoff](contracts/ui.md).
