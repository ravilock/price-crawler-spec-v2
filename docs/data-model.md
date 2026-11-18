# Implemented initial data model

The `price_crawler` database has three collections. The [design contract](../specs/001-project-foundation/data-model.md) defines the detailed rules; the actual validators and indexes are in `infra/mongodb/`. All documents require BSON ObjectId `_id` and BSON dates `created_at` and `updated_at`. Validators use strict/error and reject undeclared fields, including nested fields. Required strings must contain a non-whitespace character.

| Collection | Fields beyond `_id` and dates | Relationships |
| --- | --- | --- |
| `user_profiles` | Required strings `keycloak_subject`, `name`, `email` | A profile owns zero or more monitorings. |
| `product_identities` | Required string `title_normalized`; optional nonblank strings `brand`, `model`, `gtin` (8, 12, 13 or 14 digits); required `variant.description` string and `packaging.description` string plus BSON int `packaging.unit_count` ≥ 1 | A product can be referenced by many monitorings. |
| `monitorings` | Required ObjectIds `owner_id`, `product_id` and boolean `active` | Each monitoring references one profile and one product. |

Every collection has the built-in unique `_id_` index. `uq_user_profiles_subject` uniquely indexes `keycloak_subject`; `uq_monitorings_owner_product` uniquely indexes `(owner_id, product_id)` regardless of activation; `ix_monitorings_product` is a nonunique product index. Index semantics are simple and case-sensitive; there are no TTL indexes or unique email, title, or GTIN constraints.

The database validates document shape and uniqueness, but does not enforce cross-document references or authorization. Verification resolves sample references; future application operations must check reference existence, token validity, role and ownership. Timestamp ordering, stable identities and normalized titles are writer responsibilities. No passwords, roles, prices or offers are stored here.

The seed has two synthetic profiles, two products and two monitorings owned by different profiles for the first product. Subjects use `fixture:` and addresses use reserved example domains. Reseeding preflights fixed identities and references and inserts only missing records. It preserves valid name, email, normalized title and activation edits and timestamps; incompatible records, invalid timestamp ordering and reserved-key collisions fail before fixture writes. See the [fixture rules](../specs/001-project-foundation/data-model.md#fixture-compatibility-and-reseeding-rules) for exact fixed fields.

For Sprint 3, create uses owner/product references and the unique pair; list/detail can use owner-prefix and identity lookups, with ownership enforced by the application; activation updates use `active` and `updated_at`; deletion removes the monitoring without deleting its profile or product. Later rules must terminate on deletion while issued notifications, history and audit remain identifiable; recreation receives a new monitoring identity and new rule/evaluation state. These operations and later collections are not implemented here. [ADR 0001](adr/0001-separar-observacao-e-publicacao.md) continues to separate observation from publication.
