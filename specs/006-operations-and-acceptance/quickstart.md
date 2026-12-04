# Validation Guide for Sprint 7 and Sprint 8

Use this guide after implementation. Record the date, all three repository revisions, the expected result, and the actual result. Record pending frontend work separately from backend results.

## Prepare the Local Stack

1. Use the [local setup guide](../../docs/local-development.md) to prepare the backend and deferred frontend checkouts.
2. Select an isolated Compose project for test data.
3. Use the database commands from the coordination checkout.
4. For a retained test volume, record the witness records before initialization.
5. For a fresh test volume, use `make seed-db` after initialization.
6. Start the backend with the commands under Backend Checks.

```sh
make run-db
make init-db
make init-db
make verify-db
```

On the retained volume, compare the witness records after both initialization calls. Make sure that job list times, identities, links, read states, and existing revisions remain valid. Make sure that a second initialization adds no records or indexes that duplicate existing entries.

## Backend Checks

Use the existing Make targets from the coordination checkout. The integration and end-to-end targets start isolated stacks. Use the startup commands for manual checks after the automated tests.

```sh
make test-api
make test-integration
make test-e2e
make build-images
make run-api
docker compose --env-file .env.example --env-file .env up -d --wait worker
```

For manual checks, use the API port in the local configuration. The default is 8082. For protected requests, obtain the role token through the configured Keycloak login. Set `PRICE_CRAWLER_OPERATOR_TOKEN` to the test manager token before the protected request. Keep tokens out of screenshots and test evidence.

```sh
api_base=http://127.0.0.1:8082/api/v1
curl -fsS "$api_base/catalog/stores"
curl -fsS "$api_base/catalog/products?sort=best_price&limit=5"
curl -fsS -H "Authorization: Bearer $PRICE_CRAWLER_OPERATOR_TOKEN" \
  "$api_base/operations/catalog/dashboard?status=failed"
```

Use the dashboard response path for the same query on the job list. [API contract](contracts/api.md)

## Sprint 7 Scenarios

| Scenario | Procedure and required evidence |
| --- | --- |
| Catalog search and sort | Use title, brand, model, and GTIN cases. Put a match beyond record 2,000. Compare filtered pages with the expected set. Check the no-price order and a tie. Reject a cursor from a different query. |
| Public history | Use a product with fresh, expired, held, rejected, and history-only observations. Filter by period, store, and availability. Select one offer. Compare the result with saved public records. Use an empty result and a missing product. |
| Dashboard and lists | Use two sources and more records than one page. Include a failed discovery and a failed collection. Compare counts with all linked pages. Retry an older job and make sure that its list position stays the same. |
| Catalog text | Use UTF-8 and approved legacy-encoding fixtures with Portuguese accents. Collect on both API and worker paths. Examine current and retained display values. Compare saved product and offer links before and after the repair. |
| Audit | Do each action from the data model. Stop after a change saves its pending entry. Start recovery. Make sure that each change has one audit record and that the before and after values agree. Do the policy case with the administrator procedure. |
| Request and job summaries | Compare API success, denial, and error results with their summaries. Cause a worker retry and a durable failure. Make sure that each completed attempt gives one summary with its actual outcome. Inspect the summaries for excluded fields. |
| Scope | Record the in-app report and the decision to omit file export in the Sprint 7 evidence. |

## Sprint 8 Scenarios

Start the deferred frontend with `make run-frontend` after the frontend handoff is integrated. Use the assigned test accounts and the four journeys in the feature specification.

| Scenario | Procedure and required evidence |
| --- | --- |
| Public and entrepreneur journeys | Open the public product, comparison, history, and store link. Sign in as an entrepreneur. Create a monitoring, configure a rule, and add the product to a group. Publish a qualifying price and observe one notification. |
| Notification labels | Use a publication with a cause offer that differs from the first tied offer. Compare the label with the cause store. Read a retained alert with a missing reference. Mark an alert read, restart the API, and read it again. |
| Review preview | Open identity and anomaly reviews as an operator. Compare the preview with the saved observation. Open an older review with missing evidence. Try the same review without the operator role. |
| Roles and ownership | Use a visitor, consumer, manager, admin, and two entrepreneurs. Try protected links and API requests directly. Compare allowed and denied results with the contract. Check that admin privileges give no access to another owner's notifications. |
| Manager and admin journeys | Register an offer URL and decide a review as a manager. Apply approved policy and limits as an admin. Use the existing approved procedure for live discovery and collection. |
| Business rules | Examine price expiry, publication, alert recovery, and ownership. For each corrected problem, record the old result and a passing retest. |

Use the [Sprint 5 live walkthrough](../004-collection-operational-review/quickstart.md) for the approved source. Record live outcomes separately. Use the [Sprint 6 validation guide](../005-monitorings-notifications/quickstart.md) for alert and recovery scenarios. The Sprint 6 record states that the team received no pre-banca feedback.
