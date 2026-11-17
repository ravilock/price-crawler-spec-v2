# Sprint 2 Initial Data Model

Status: design contract for implementation; no collections are claimed to exist yet. Implements FR-004–FR-008 and FR-011 in [spec.md](spec.md).

## Representation and shared rules

Database: `price_crawler`. Exactly three initial collections: `user_profiles`, `product_identities`, `monitorings`. Use BSON ObjectIds for local identifiers/references and BSON UTC dates for `created_at`/`updated_at`. Dates are required, not strings. Required text is a nonempty, non-whitespace string. Optional fields are omitted when unknown, not stored as empty strings, fabricated values or null.

Apply strict/error JSON Schema validators with `additionalProperties: false`, declaring `_id` and every listed property, including nested properties. This is a bounded initial contract, not a final schema: future fields require explicit validator changes. `created_at` and identifier stability, timestamp ordering and normalization are writer responsibilities verified on fixtures; BSON type validation alone does not enforce their lifecycle semantics. There are no passwords, role assignments, organization IDs, prices or source URLs in these documents.

## UserProfile → `user_profiles`

| Field | BSON type | Required | Rule |
| --- | --- | --- | --- |
| `_id` | objectId | Yes | Local stable identity; built-in unique index. |
| `keycloak_subject` | string | Yes | Nonblank, case-sensitive external subject; unique. Fixture subjects visibly use `fixture:` prefix and identify no real Keycloak account. |
| `name` | string | Yes | Nonblank display name. |
| `email` | string | Yes | Nonblank contact value; no unique index or email-verification claim. Fixtures use reserved example addresses. |
| `created_at` | date | Yes | Initial creation time. |
| `updated_at` | date | Yes | Last modification time. |

A profile may own zero or more monitorings. No local password or authoritative role copy is introduced. Sprint 3 creates the local profile on first authenticated access and applies token roles; synthetic profiles do not establish entrepreneur permissions.

## ProductIdentity → `product_identities`

| Field | BSON type | Required | Rule |
| --- | --- | --- | --- |
| `_id` | objectId | Yes | Shared canonical product identity. |
| `title_normalized` | string | Yes | Nonblank title; fixture writer trims, collapses whitespace and lowercases consistently. This does not establish identity matching. |
| `brand` | string | No | Nonblank when known. |
| `model` | string | No | Nonblank model/MPN when known. |
| `gtin` | string | No | Preserve leading zeros; digits only with length 8, 12, 13 or 14 when supplied. Checksum/semantic identity verification belongs to catalogue/matching work, not this structural rule. |
| `variant` | object | Yes | Required nonblank `description` string describing the specific variant, including an explicit standard variant when applicable. |
| `packaging` | object | Yes | Required nonblank `description` string and BSON int `unit_count` ≥1. Description identifies relevant content/presentation; unit count alone is not package equivalence. |
| `created_at` | date | Yes | Creation time. |
| `updated_at` | date | Yes | Last modification time. |

Optional identifiers remain optional: a missing GTIN must not force a fake one. Prepare sample products with coherent brand/model, explicit variant and packaging. Allowing a structurally valid document without an identifier is not approving automatic matching; adequate identity and conflicting identifiers remain operational review responsibilities under project §4. No unique title, brand/model or GTIN index is asserted in this increment. Future normalized identity structures can evolve without changing monitoring references.

A product may be referenced by many monitorings. It is distinct from an offer and does not store a price, availability, published observation or shop identity. Only operations prepare the catalogue; the seed is an administrative fixture, not an entrepreneur catalogue-creation flow.

## Monitoring → `monitorings`

| Field | BSON type | Required | Rule |
| --- | --- | --- | --- |
| `_id` | objectId | Yes | Monitoring identity. |
| `owner_id` | objectId | Yes | Reference to exactly one `user_profiles._id`. |
| `product_id` | objectId | Yes | Reference to exactly one `product_identities._id`. |
| `active` | bool | Yes | Explicit true/false; strings and numbers rejected. |
| `created_at` | date | Yes | Creation time. |
| `updated_at` | date | Yes | Last modification time. |

One owner/product pair has at most one monitoring, whether active or inactive. Two different owners may reference the same product. The record concerns a canonical product, not a store, offer, price condition or interest group.

## Index contract

| Collection | Name | Key order | Unique | Purpose |
| --- | --- | --- | --- | --- |
| All three | `_id_` | `_id: 1` | Yes | Built-in identity lookup and product/profile reference resolution. |
| `user_profiles` | `uq_user_profiles_subject` | `keycloak_subject: 1` | Yes | One local profile per external subject. |
| `monitorings` | `uq_monitorings_owner_product` | `owner_id: 1, product_id: 1` | Yes | Owner/product uniqueness and owner-prefix listing. No partial filter or activation in the key. |
| `monitorings` | `ix_monitorings_product` | `product_id: 1` | No | Reverse-reference inspection for the initial model. |

Use default simple/case-sensitive index semantics. No TTL indexes: expiry of normalized personal/catalogue data is not required. Future raw-evidence retention must never delete normalized price history.

## Integrity and enforcement

| Guarantee | Sprint 2 database/setup | Sprint 3 application responsibility |
| --- | --- | --- |
| Required fields/types | Database strict/error validators, tested on insert and update. | Validate requests and return suitable errors. |
| External subject and pair uniqueness | Database unique indexes; duplicate rejection demonstrated. | Map conflicts to application behavior. |
| References resolve | Setup/verification explicitly loads referenced sample owners and products. ObjectId type alone is insufficient. | Check existence on operations and prevent application-created orphans. |
| Owner is authorized entrepreneur | Not provided by synthetic profile or stored reference. | Verify token signature, issuer, audience, expiry, roles and resource ownership. |
| Lifecycle timestamps/immutable identifiers | Seed preserves existing records; fixture checks compare content. | Preserve identity/creation date and update modification date appropriately. |

No general-purpose tool protects arbitrary manual database edits from orphaning in this sprint. A malformed sample reference must fail verification even if a database insert was structurally accepted.

## Initial fixtures and verification records

- Two synthetic profiles with fixed ObjectIds, distinct fixture subjects and example emails.
- Two products with fixed ObjectIds, normalized titles, meaningful brand/model, explicit variants and packaging; omit GTIN where a verified value is unavailable.
- Two monitorings with fixed ObjectIds, different owners and the same first product, showing that cross-owner tracking is allowed. The second product supports later selection without requiring collection.
- Seed uses insert-only upserts and does not overwrite modifications/timestamps on rerun. Detect incompatible existing fixture IDs/content and report it rather than silently repairing by deletion.
- Verification creates run-scoped temporary records in these same collections to test duplicate subject, duplicate pair (including inactive), missing fields, wrong reference/date types and non-boolean activation; expected validation errors and duplicate errors must be distinguished from unrelated failures. Clean up only records created by that run; never clear collections.
- The persistence witness is a run-specific synthetic profile and monitoring referencing a seeded product. Snapshot records all three linked documents in canonical Extended JSON, then comparison after restart requires the same identities and contents. No seed or init is permitted between snapshot and comparison.

## Future lifecycle compatibility, not Sprint 2 functionality

| Sprint 3 operation | Initial support | Later behavior boundary |
| --- | --- | --- |
| Create | Owner/product references, unique pair, activation and timestamps. | Requires existing canonical product and authenticated entrepreneur. |
| List/detail | Owner-prefix index and `_id` lookup. | Every protected lookup must include/enforce ownership. |
| Update activation | Boolean `active` and `updated_at`. | Activation changes cannot bypass uniqueness or ownership. |
| Delete | Independent monitoring document. | Does not remove profile/product; later rules terminate, issued notifications/history/audit remain identifiable. |

Deletion/recreation implementation is deferred. A recreated monitoring gets a new identity and later new rules/evaluation state. No soft-deletion field or inactive-duplicate exception is added now. No alert rules, groups, offers, observations, reviews, published states, crawl jobs or audit collections are required. ADR 0001 separation and original collection dates must remain compatible when those structures arrive.
