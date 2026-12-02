# Validation Guide for Sprint 5

All results in this guide are pending. Use the commands after implementation supplies the services and test cases.

## Prepare the local stack

1. Record the three repository revisions.
2. Prepare the existing local credentials and repository copies. [Local setup](../../docs/local-development.md).
3. Operate `make test-api` from the coordination repository.
4. Operate `make test-integration` from the coordination repository.
5. For the retained-storage case, restart API, cron, worker, and RabbitMQ with the MongoDB volume intact.
6. Save the date, command, revision, expected result, and actual result for each test.

## Show the controlled flows

| Scenario | Expected evidence |
| --- | --- |
| Discovery | Category mode excludes other categories. Store-wide mode includes multiple approved paths. Denied paths cause zero requests. Duplicate and concurrent intake leave one URL. The cap stops new active offers but preserves collection. |
| Scheduling and budget | A controlled clock shows daily and six-hour due times. Concurrent API and workers use one request slot per domain. The interval is at least ten seconds. A stricter source interval takes precedence. |
| Recovery | Save and retrieve a job before broker delivery. Interrupt delivery and restart services. Interrupt a worker before acknowledgment. Redelivery and same-key replay produce one observation and one public effect. |
| Faults | Show the retry limit, backoff, jitter, and `Retry-After`. Show invalid URL, HTTP 404, parser error, and denied redirect cases. Show block clearance, five failed cycles, reactivation, and count reset. |
| Review | Show exact identity, ambiguous variants and packages, and a conflicting identifier. Show anomaly thresholds at four, five, and seven prior prices. Show approval, rejection, expired approval, and an older approval. |
| Public views | Show stable IDs, original times, all lowest-price ties, and the absence of a current price. Show 24-hour expiry, unknown stock, and private evidence exclusion. |
| Roles and logs | Show Admin policy control, manager review, denial for other roles, invalid tokens, and monitoring ownership. Capture safe JSON for success, denial, block, redirect, retry, and error. |
| Database | Show create, read, and update through the module. Compare saved identifiers, times, history, intent, and audit records after restart. Show evidence expiry with normalized facts intact. |

## Show the two cron scans

1. Start cron between five-minute UTC boundaries. Make sure that the commands wait for the next boundary.
2. Use one approved source and one unapproved source. On the next boundary, show one discovery intent for the approved source.
3. Start discovery in each approved mode. Show that the worker saves each accepted URL as a private offer.
4. Wait for the next offer scan. Show that first retrieval uses the saved offer ID.
5. Advance to the daily discovery time and the six-hour collection time. Show one new cycle for each due target.
6. Start a manual collection at 10:00 for an offer due at 11:00. Show that collection becomes due again at 16:00.
7. Stop cron across several due times. On the next tick after restart, show one overdue intent per target.
8. Overlap two scans. Make sure that each target has one open intent.
9. Change an approval after creating an intent. Show zero store requests under the old approval.

## Show queue routing and recovery

1. Send a discovery job and a retrieval job. Show that both routing keys lead to the same queue.
2. Stop RabbitMQ before the scan sends a saved intent. Restore RabbitMQ. Show that worker recovery sends the same job ID.
3. Interrupt a publisher before it saves the broker confirmation. Show that the worker can recover the saved job.
4. Restart the worker with an expired claim or a due retry. Show recovery without a cron tick.
5. Make sure that redelivery gives zero duplicate observations and publications.
6. Use concurrent jobs on one domain. Show that discovery and retrieval share the request budget.

## Start a scan for the Kubernetes demo

Use a demo namespace with the Sprint 5 backend dependencies, credentials, and approval records. Use the same worker image as Compose. Create two CronJobs with the values in this table. Set the worker image entry point to `/worker`. Supply the corresponding argument. Give both Jobs the worker settings for MongoDB and RabbitMQ. Keep runtime credentials in Kubernetes Secrets.

| CronJob setting | Value |
| --- | --- |
| Discovery name and argument | `scan-discovery` |
| Offer name and argument | `scan-offers` |
| Schedule | `*/5 * * * *` |
| Time zone | `Etc/UTC` |
| Concurrency policy | `Forbid` |

If the overlay uses a different namespace, set the namespace in `kubectl` before the demo. To start the scans now, create one Job per CronJob.

```sh
kubectl create job --from=cronjob/scan-discovery scan-discovery-demo
kubectl create job --from=cronjob/scan-offers scan-offers-demo
```

Use unique Job names for later demos. For an immediate scan in Compose, use the same arguments.

```sh
docker compose exec -T worker /worker scan-discovery
docker compose exec -T worker /worker scan-offers
```

The commands require the Sprint 5 implementation. Record Compose acceptance results in the sprint evidence. [Kubernetes CronJobs](https://kubernetes.io/docs/concepts/workloads/controllers/cron-jobs/).

## Show backend refactor evidence

1. Record the agreed Sprint 4 revision before the refactor.
2. Compare existing routes, successful responses, and access rules with the baseline.
3. Cover exact input rules, safe error details, role rules, profile creation order, and owner access. Include missing records, duplicates, storage errors, and wrapped errors.
4. Generate the mocks twice. Make sure that the second operation makes no changes.
5. Operate the backend and integration commands in this guide. Record the results and Swagger differences.

## Show the retry and limit decisions

1. Return ordinary HTTP 429 and HTTP 503 with and without `Retry-After`.
2. Compare request times with backoff, `Retry-After`, and the domain budget. Make sure that the service waits for all three conditions.
3. Show one initial attempt and no more than three retries for a persistent temporary error.
4. Return HTTP 403, CAPTCHA, and an explicit block in separate cases. Show that each stops requests until Admin clearance.
5. Apply a stricter source policy. Show that it takes precedence over the retry rule.
6. Lower the limit from 100 to 80 with 90 active offers. Show continued collection for all 90.
7. At 80 active offers, show denial for both registration and reactivation.
8. In separate cases with 79 active offers, show success for registration and reactivation.

## Do the separate live walkthrough

1. Use a dedicated local Compose project and separate test data.
2. Read the independent Admin approval for `robocore-3d-2026-12-01`.
3. Make sure that the recorded policy permits the discovery entry page and every destination.
4. If the approval does not cover an entry page, obtain an approval amendment before contact.
5. Use category mode and collect one approved offer through the worker.
6. Show the resulting publication through comparison and history.
7. Record the approval reference, actual date, revisions, job ID, offer ID, original time, and safe outputs.
8. If the store blocks access, stop the walkthrough and record the block.

The controlled store supplies proof of store-wide behavior. A live store-wide crawl requires its own Admin approval. The live walkthrough result stays pending until the team records new evidence.

## Accept the sprint

The partner records the frontend revision, roles, and browser steps. Browser proof covers source and job status, review, error messages, public navigation, refresh, and history. The team records backend and coordination revisions, the API handoff, and the controlled and live results.

Record the approval and reason for each rule change. Record defects with reproduction, cause, fix revision, and retest. Add an owner and next action for an open defect. Use SC-001 through SC-005 to record the evidence. [Acceptance criteria](spec.md#measurable-outcomes).
