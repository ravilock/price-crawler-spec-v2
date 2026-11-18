# Model verification evidence

Date: 2026-11-18. A temporary copy of the working tree was run in a separate Compose project with a fresh, temporary volume and generated credential. MongoDB server 7.0.48, mongosh 2.14.2, Docker Compose v5.1.4; image `mongo:7.0.48@sha256:884c055bff8b7144ca44830d01826facd3083b33c4dea44b94a1476c62de3c32`. The temporary container and volume were removed after the run. This is not an independent reproduction or evidence of published revisions.

Commands, in order: `bash scripts/db.sh up`, `status`, `init`, `seed`, `verify`, and `bash tests/integration/fixture-rerun.sh` in the temporary copy. All passed on the final run. The earlier run also passed; the rerun added invalid date type and monitoring-pair collision checks. Shell syntax and JavaScript parsing checks passed on the changed scripts.

## Structures inspected

`verify` compared the actual validator of each collection with the version-controlled definition, checked strict/error behavior and inspected index keys/options. The complete field/type definitions are in [the implemented model](../../../data-model.md) and `infra/mongodb/schemas/`.

| Collection | Observed indexes | Validator |
| --- | --- | --- |
| `user_profiles` | `_id_`; unique `uq_user_profiles_subject` (`keycloak_subject: 1`) | Required ObjectId, strings and dates; no undeclared properties |
| `product_identities` | `_id_` | Required ObjectId, title, variant, packaging and dates; optional brand/model/GTIN; nested undeclared properties rejected |
| `monitorings` | `_id_`; unique `uq_monitorings_owner_product` (`owner_id: 1, product_id: 1`); `ix_monitorings_product` (`product_id: 1`) | Required ObjectIds, boolean activation and dates; no undeclared properties |

## Observed acceptance categories

1. Valid sample fixtures and run-scoped writes persisted; optional product identifiers could be omitted and sample references resolved.
2. A second owner could track the same product.
3. Duplicate subject insert returned MongoDB code 11000.
4. Duplicate owner/product insert with inactive status returned 11000.
5. Missing profile name, product variant and monitoring activation each returned validation code 121.
6. Invalid date, packaging count and owner reference types, plus nonboolean activation, returned 121. Undeclared fields in all three collections and an invalid activation update also returned 121.

The reference checker rejected a synthetic broken owner reference. MongoDB itself validates ObjectId types but does not enforce reference existence or application authorization. Verification uses temporary records and removes only its own records.

Fixture tests used a separate run-specific manifest, not the demonstration manifest. Compatible name/email/title/activation edits and timestamps survived reseeding. Preflight rejected reversed timestamps, invalid date type and schema, altered variant and owner reference, missing owner reference, and occupied subject and owner/product keys. An extra missing fixture remained absent after a preflight failure. The production seed now shares that preflight implementation and explicitly checks manifest references.

The [model documentation](../../../data-model.md) traces future create, ownership-scoped list/detail, activation and delete; later rule termination and retention of notifications/history/audit, plus a new identity on recreation, remain application responsibilities. No future collections or application operations are claimed.

Independent teammate reproduction (T019/SC-001) remains pending; this run does not establish complete Sprint 2 acceptance.
