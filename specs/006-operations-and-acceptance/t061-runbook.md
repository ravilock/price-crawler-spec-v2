# T061 Runbook: Manager and Admin Journeys

This runbook prepares and runs T061 on the local Compose stack. T061 is User
Story 4 acceptance: the manager and admin browser journeys and the approved
live source walkthrough. [T061 task](tasks.md) · [Scenario table](quickstart.md#sprint-8-scenarios)

## What the setup already did

- Rebuilt and restarted the API image with the review observation preview
  (`price-crawler-api:local`).
- Added the observation preview panel to the frontend and rebuilt the frontend
  image (`price-crawler-frontend:local`).
- Created the T061 test accounts with the manager, admin, consumer, and
  entrepreneur roles.
- Seeded one controlled anomaly review and kept the existing pending identity
  reviews.
- Kept the approved live source `robocore-3d` active.

Re-run any step with the commands in this file.

## Endpoints

| Service | URL |
| --- | --- |
| Frontend | http://127.0.0.1:8080 |
| API | http://127.0.0.1:8082/api/v1 |
| Keycloak | http://127.0.0.1:8081 |

## Test accounts

All accounts use the password from this table. The email is the username.

| Email | Password | Role |
| --- | --- | --- |
| `t061.manager@example.com` | `T061-manager-pass` | manager |
| `t061.admin@example.com` | `T061-admin-pass` | admin |
| `t061.consumer@example.com` | `T061-consumer-pass` | end_user |
| `t061.entrepreneur@example.com` | `T061-entrepreneur-pass` | entrepreneur |

Re-create the accounts with `python3 scripts/setup-t061-accounts.py`.

## Controlled data

| Record | Identifier |
| --- | --- |
| Controlled anomaly review | `b0000000-0000-4000-8000-0000000000a1` |
| Its offer | `6a0000000000000000000001` |
| Its observation | `a0000000-0000-4000-8000-0000000000a1` |
| Pending identity reviews | Any row in **Revisões** with the identity kind |

Re-seed the anomaly review with `bash scripts/seed-t061-controlled.sh`.

## Manager journey

Sign in as `t061.manager@example.com`.

1. Open http://127.0.0.1:8080/operations. The operations area and the
   **Operação** menu entry are visible. A consumer or entrepreneur does not see
   it.
2. Open **Ofertas**. Register one offer URL with the form. The saved offer
   appears in the list and opens its detail.
3. Open **Revisões**. Open a pending identity review. The **Evidência
   observada** panel shows the saved identity, availability, price, and
   collection time. Confirm the panel is absent for a review with no saved
   observation.
4. Open the controlled anomaly review directly at
   http://127.0.0.1:8080/operations/reviews/b0000000-0000-4000-8000-0000000000a1.
   The preview shows the controlled identity and price.
5. Approve or reject the identity review with a reason. The status updates and
   the decision is recorded.

## Admin journey

Sign in as `t061.admin@example.com`.

1. Open the operations area. The admin can use every section.
2. Apply the approved source policy and its limits. The proposal is validated
   against the approval, then applied and audited:

   ```sh
   make configure-catalog-sources SOURCE_FILE=.secrets/t061-robocore-policy.json
   ```

3. Start discovery and collection. Use the **Fontes** action, or run one scan
   by hand:

   ```sh
   docker compose exec -T worker /worker scan-discovery
   docker compose exec -T worker /worker scan-offers
   ```

4. Open **Execuções** and open a saved job. The job list shows the newest order
   time first and the detail opens from the list.

## Role checks

| Actor | Operations review route |
| --- | --- |
| Not signed in (visitor) | `401` |
| `t061.consumer@example.com` | `403` |
| `t061.entrepreneur@example.com` | `403` |
| `t061.manager@example.com` | `200` |
| `t061.admin@example.com` | `200` |

The consumer and entrepreneur can still open the public catalog.

## Approved live source walkthrough

The approved source is `robocore-3d` (`www.robocore.net`, store-wide
discovery). The approval record is `.secrets/catalog-source-approval.json`.
Keep the controlled tests separate from this live run.

1. Confirm the source policy is active in **Fontes**.
2. Start one discovery scan (`scan-discovery`) and one collection scan
   (`scan-offers`) as above.
3. Record the source ID, the job IDs, the offer ID, the original collection
   time, and the safe outputs. The live store returns real network responses.
4. Show the result through the catalog comparison and history.
5. If the store blocks access, stop and record the block.

## Stop and restart

```sh
make stop-all   # keep the data
make run-all    # start the browser stack again
```

## Record the evidence

Copy the results into `delivery-evidence.md`, in the T061 table:

- Manager: offer registration, identity review preview, anomaly review preview,
  missing-observation review, decision.
- Admin: source policy and limits, discovery, collection, job detail.
- Roles: the allowed and denied results.
- Live: approval reference, date, revisions, job IDs, offer ID, original time,
  and safe outputs.

Record the frontend revision from `git -C services/frontend rev-parse HEAD`
after the preview change is committed.
