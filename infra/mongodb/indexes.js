// Retain the built-in _id_ index on every collection.
// Use default simple/case-sensitive index semantics.
const indexSpecifications = {
  user_profiles: [
    { key: { keycloak_subject: 1 }, options: { name: "uq_user_profiles_subject", unique: true } },
  ],
  product_identities: [],
  monitorings: [
    // No partial filter or activation in the key.
    { key: { owner_id: 1, product_id: 1 }, options: { name: "uq_monitorings_owner_product", unique: true } },
    { key: { product_id: 1 }, options: { name: "ix_monitorings_product" } },
  ],
  catalog_sources: [
    { key: { scope: 1 }, options: { name: "ix_catalog_sources_scope" } },
    { key: { host: 1 }, options: { name: "uq_catalog_sources_host", unique: true } },
  ],
  source_offer_capacity: [],
  catalog_policy_audit: [
    { key: { time: -1, _id: -1 }, options: { name: "ix_catalog_policy_audit_time" } },
  ],
  source_request_state: [],
  domain_request_state: [],
  catalog_offers: [
    { key: { normalized_url: 1 }, options: { name: "uq_catalog_offers_url", unique: true } },
    { key: { active: 1, next_due_at: 1, _id: 1 }, options: { name: "ix_catalog_offers_due" } },
    { key: { source_id: 1, active: 1 }, options: { name: "ix_catalog_offers_source_active" } },
    { key: { "link.product_id": 1 }, options: { name: "ix_catalog_offers_product" } },
  ],
  collection_attempts: [
    { key: { offer_id: 1, started_at: -1, status: 1 }, options: { name: "ix_collection_attempts_offer" } },
  ],
  price_observations: [],
  offer_publications: [
    { key: { offer_id: 1, decision: 1, collected_at: -1, _id: -1 }, options: { name: "ix_offer_publications_history" } },
  ],
  discovery_schedules: [
    { key: { next_due_at: 1, _id: 1 }, options: { name: "ix_discovery_schedules_due" } },
  ],
  catalog_jobs: [
    { key: { operation: 1, target: 1 }, options: { name: "uq_catalog_jobs_open_target", unique: true, partialFilterExpression: { open: true } } },
    { key: { open: 1, dispatch_state: 1, due_at: 1, _id: 1 }, options: { name: "ix_catalog_jobs_dispatch" } },
    { key: { open: 1, dispatch_state: 1, dispatch_lease_expires_at: 1, _id: 1 }, options: { name: "ix_catalog_jobs_dispatch_lease" } },
    { key: { open: 1, retry_at: 1, _id: 1 }, options: { name: "ix_catalog_jobs_retry" } },
    { key: { open: 1, lease_expires_at: 1, _id: 1 }, options: { name: "ix_catalog_jobs_lease" } },
  ],
  catalog_request_keys: [],
  catalog_reviews: [
    { key: { observation_id: 1, kind: 1 }, options: { name: "uq_catalog_reviews_observation", unique: true } },
    { key: { offer_id: 1, created_at: -1, _id: -1 }, options: { name: "ix_catalog_reviews_offer" } },
    { key: { status: 1, kind: 1, created_at: -1, _id: -1 }, options: { name: "ix_catalog_reviews_status" } },
  ],
  catalog_review_audit: [
    { key: { time: -1, _id: -1 }, options: { name: "ix_catalog_review_audit_time" } },
  ],
  collection_evidence: [
    { key: { expires_at: 1 }, options: { name: "ttl_collection_evidence", expireAfterSeconds: 0 } },
  ],
};

function indexMatches(actual, expected) {
  return actual.name === expected.options.name &&
    JSON.stringify(actual.key) === JSON.stringify(expected.key) &&
    Boolean(actual.unique) === Boolean(expected.options.unique) &&
    actual.expireAfterSeconds === expected.options.expireAfterSeconds &&
    JSON.stringify(actual.partialFilterExpression) === JSON.stringify(expected.options.partialFilterExpression) &&
    Object.keys(actual).every((key) => ["v", "key", "name", "unique", "expireAfterSeconds", "partialFilterExpression"].includes(key));
}
