# API Contract for Monitorings and Notifications

This contract extends the Sprint 3 monitoring routes under `/api/v1`. The frontend is deferred. The backend delivers this contract and updates the generated OpenAPI specification.

## Access and Headers

- All routes below require a valid bearer token and the `entrepreneur` role.
- The server derives the owner from the authenticated profile. Client payloads never set an owner.
- Cross-owner requests return `404` without revealing record content.
- Responses include `Cache-Control: no-store`.
- All prices use integer BRL cents.

## Existing Sprint 3 Routes (Preserved)

Keep these routes and response shapes unchanged:

- `GET /api/v1/monitoring-products`
- `GET /api/v1/monitorings`
- `POST /api/v1/monitorings`
- `GET /api/v1/monitorings/:id`
- `PATCH /api/v1/monitorings/:id`: reactivating from `false` to `true` resets the evaluation period for all rules of that monitoring.
- `DELETE /api/v1/monitorings/:id`: removes all rules of that monitoring and keeps issued notifications and audit records.

## Alert Rule Routes

| Method and path under `/api/v1` | Input and result |
| --- | --- |
| `GET /monitorings/{id}/rules` | Return all rules for the owner's monitoring, newest first. Return `404` for an absent or cross-owner monitoring. |
| `POST /monitorings/{id}/rules` | Create an immutable rule. Accept `type` (`target_price` or `any_drop`) and positive integer `targetPriceCents` for `target_price`. Reject `targetPriceCents` on `any_drop`. For an active monitoring, evaluate the rule immediately against the current best price. For an inactive monitoring, wait for the first valid price after reactivation. Return `201` with the `Location` header and the new rule. |
| `GET /monitorings/{id}/rules/{ruleId}` | Return one rule for the owner's monitoring. Return `404` for an absent or cross-owner record. |
| `DELETE /monitorings/{id}/rules/{ruleId}` | Delete one rule and stop future alerts. Keep issued notifications. Return `204`. |

### Rule Response Shape

```json
{
  "id": "674f0a1b2c3d4e5f6a7b8c9d",
  "monitoringId": "674f0a1b2c3d4e5f6a7b8c90",
  "productId": "674f0a1b2c3d4e5f6a7b8c01",
  "type": "target_price",
  "targetPriceCents": 19990,
  "armed": true,
  "referencePriceCents": null,
  "referenceAt": null,
  "lastNotifiedAt": null,
  "periodStartedAt": "2026-12-03T12:00:00Z",
  "createdAt": "2026-12-03T12:00:00Z",
  "updatedAt": "2026-12-03T12:00:00Z"
}
```

## Notification Routes

| Method and path under `/api/v1` | Input and result |
| --- | --- |
| `GET /notifications` | List the owner's notifications by `occurredAt` descending, then by `id` descending. Use both values in the cursor. Accept optional `unreadOnly` (`true` or `false`), `cursor`, and `limit` (1 to 100, default 20). Return `items` and optional `nextCursor`. |
| `GET /notifications/{notificationId}` | Return one notification of the owner. Return `404` for an absent or cross-owner record. |
| `PATCH /notifications/{notificationId}/read` | Mark one own notification as read. Return `200` with the updated notification. A repeat call is idempotent and keeps the original `readAt`. |
| `POST /notifications/read` | Mark several or all own unread notifications as read. Accept `{"all": true}` or a nonempty `{"notificationIds": ["..."]}` list of valid ObjectIDs. Reject malformed IDs with `400`. Update only own unread `visible` records. Ignore absent, already-read, or other owners' IDs. Return `200` with `{"markedCount": N}`. |

### Notification Response Shape

On rule creation with tied lowest offers, `tiedOfferIds` sorts offer IDs ascending and `causeOfferId` picks the first offer ID.

`occurredAt` gives the effective time of the publication or the creation time of the rule. Recovery preserves this value.

```json
{
  "id": "674f0a1b2c3d4e5f6a7b8d01",
  "ruleId": "674f0a1b2c3d4e5f6a7b8c9d",
  "monitoringId": "674f0a1b2c3d4e5f6a7b8c90",
  "productId": "674f0a1b2c3d4e5f6a7b8c01",
  "ruleType": "target_price",
  "observationId": "9a8b7c6d-1234-4567-89ab-cdef01234567",
  "causeOfferId": "674f0a1b2c3d4e5f6a7b8e11",
  "tiedOfferIds": [
    "674f0a1b2c3d4e5f6a7b8e11",
    "674f0a1b2c3d4e5f6a7b8e12"
  ],
  "bestPriceCents": 18990,
  "targetPriceCents": 19990,
  "previousPriceCents": null,
  "occurredAt": "2026-12-03T12:05:00Z",
  "readAt": null,
  "createdAt": "2026-12-03T12:05:01Z"
}
```

## Interest Group Routes

| Method and path under `/api/v1` | Input and result |
| --- | --- |
| `GET /interest-groups` | List the owner's groups, newest first. Include item count. |
| `POST /interest-groups` | Create a group. Accept trimmed nonblank `name` (1 to 100 chars). Return `201` with `Location` header and the group. |
| `GET /interest-groups/{groupId}` | Return one own group and its catalog product items. Return `404` for an absent or cross-owner group. |
| `PATCH /interest-groups/{groupId}` | Rename an own group. Accept trimmed nonblank `name` (1 to 100 chars). Return `200` with the updated group. |
| `DELETE /interest-groups/{groupId}` | Delete an own group and its items. Keep catalog products and monitorings untouched. Return `204`. |
| `POST /interest-groups/{groupId}/products` | Add a catalog product (`productId`). Return `201` with the group item. Return `404` for an absent group or product. Return `409` for a duplicate product in the group. |
| `DELETE /interest-groups/{groupId}/products/{productId}` | Remove a product from an own group. Return `204`. Return `404` for an absent group or item. |

### Group Response Shape

```json
{
  "id": "674f0a1b2c3d4e5f6a7b8f01",
  "name": "3D Printing Essentials",
  "itemCount": 2,
  "items": [
    {
      "productId": "674f0a1b2c3d4e5f6a7b8c01",
      "title": "PLA Filament 1kg",
      "variant": "Black",
      "packaging": "1 spool",
      "addedAt": "2026-12-03T12:10:00Z"
    }
  ],
  "createdAt": "2026-12-03T12:09:00Z",
  "updatedAt": "2026-12-03T12:10:00Z"
}
```

## Errors

Use the shared backend error envelope (`code`, `message`, and optional `fieldErrors`).

| Status | Meaning |
| --- | --- |
| `400` | Invalid ID, invalid rule type, non-positive target price, blank group name, or invalid read payload |
| `401` | Missing, expired, or invalid bearer token |
| `403` | Authenticated user without the `entrepreneur` role |
| `404` | Absent or cross-owner monitoring, rule, notification, group, or catalog product |
| `409` | Duplicate product in an interest group |
| `503` | Storage unavailable |
