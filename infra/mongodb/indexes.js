// Retain the built-in _id_ index on every collection.
// Use default simple/case-sensitive index semantics.
const indexSpecifications = {
  user_profiles: [
    { key: { keycloak_subject: 1 }, options: { name: "uq_user_profiles_subject", unique: true } },
  ],
  product_identities: [
    { key: { "pending_audit._id": 1 }, options: { name: "ix_product_identities_pending_audit", partialFilterExpression: { "pending_audit._id": { $exists: true } } } },
  ],
  monitorings: [
    // No partial filter or activation in the key.
    { key: { owner_id: 1, product_id: 1 }, options: { name: "uq_monitorings_owner_product", unique: true } },
    { key: { product_id: 1 }, options: { name: "ix_monitorings_product" } },
  ],
  alert_rules: [
    { key: { monitoring_id: 1, deleted_at: 1, created_at: -1, _id: -1 }, options: { name: "ix_alert_rules_monitoring" } },
    { key: { product_id: 1, deleted_at: 1, _id: 1 }, options: { name: "ix_alert_rules_product" } },
    { key: { owner_id: 1, deleted_at: 1, _id: 1 }, options: { name: "ix_alert_rules_owner" } },
    { key: { deleted_at: 1, period_started_at: 1, _id: 1 }, options: { name: "ix_alert_rules_period_floor" } },
    { key: { initial_eval_pending: 1, deleted_at: 1, created_at: 1, _id: 1 }, options: { name: "ix_alert_rules_initial_eval" } },
    { key: { "pending_notification.event_key": 1, _id: 1 }, options: { name: "ix_alert_rules_pending_notification", partialFilterExpression: { "pending_notification.event_key": { $type: "string" } } } },
    { key: { "pending_audits.event_key": 1, _id: 1 }, options: { name: "ix_alert_rules_pending_audits", partialFilterExpression: { "pending_audits.event_key": { $exists: true } } } },
  ],
  alert_notifications: [
    { key: { rule_id: 1, event_key: 1 }, options: { name: "uq_alert_notifications_rule_event", unique: true } },
    { key: { owner_id: 1, status: 1, occurred_at: -1, _id: -1 }, options: { name: "ix_alert_notifications_owner_time" } },
    { key: { owner_id: 1, status: 1, read_at: 1, occurred_at: -1, _id: -1 }, options: { name: "ix_alert_notifications_owner_read" } },
    { key: { status: 1, created_at: 1, _id: 1 }, options: { name: "ix_alert_notifications_staging" } },
  ],
  alert_publication_events: [
    { key: { product_id: 1 }, options: { name: "uq_alert_pub_events_processing_product", unique: true, partialFilterExpression: { status: "processing" } } },
    { key: { product_id: 1, status: 1, effective_at: 1, collected_at: 1, _id: 1 }, options: { name: "ix_alert_pub_events_product_order" } },
    { key: { status: 1, dispatch_state: 1, created_at: 1, _id: 1 }, options: { name: "ix_alert_pub_events_dispatch" } },
    { key: { status: 1, lease_expires_at: 1, _id: 1 }, options: { name: "ix_alert_pub_events_lease" } },
  ],
  interest_groups: [
    { key: { owner_id: 1, deleted_at: 1, created_at: -1, _id: -1 }, options: { name: "ix_interest_groups_owner" } },
    { key: { "pending_audits.event_key": 1, _id: 1 }, options: { name: "ix_interest_groups_pending_audits", partialFilterExpression: { "pending_audits.event_key": { $exists: true } } } },
  ],
  interest_group_items: [
    { key: { group_id: 1, product_id: 1 }, options: { name: "uq_interest_group_items_group_product", unique: true, partialFilterExpression: { deleted_at: null } } },
    { key: { owner_id: 1, group_id: 1, deleted_at: 1, created_at: -1, _id: -1 }, options: { name: "ix_interest_group_items_owner_group" } },
    { key: { "pending_audits.event_key": 1, _id: 1 }, options: { name: "ix_interest_group_items_pending_audits", partialFilterExpression: { "pending_audits.event_key": { $exists: true } } } },
  ],
  monitoring_audit: [
    { key: { event_key: 1 }, options: { name: "uq_monitoring_audit_event_key", unique: true } },
    { key: { time: -1, _id: -1 }, options: { name: "ix_monitoring_audit_time" } },
    { key: { actor_id: 1, time: -1, _id: -1 }, options: { name: "ix_monitoring_audit_actor" } },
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
    { key: { "pending_audit._id": 1 }, options: { name: "ix_catalog_offers_pending_audit", partialFilterExpression: { "pending_audit._id": { $exists: true } } } },
  ],
  collection_attempts: [
    { key: { offer_id: 1, started_at: -1, status: 1 }, options: { name: "ix_collection_attempts_offer" } },
  ],
  price_observations: [
    { key: { offer_id: 1, collected_at: -1, _id: -1 }, options: { name: "ix_price_observations_offer_time" } },
  ],
  offer_publications: [
    { key: { offer_id: 1, decision: 1, collected_at: -1, _id: -1 }, options: { name: "ix_offer_publications_history" } },
    { key: { decision: 1, decided_at: 1, _id: 1 }, options: { name: "ix_offer_publications_decided" } },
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
    { key: { listed_at: -1, _id: -1 }, options: { name: "ix_catalog_jobs_listed" } },
  ],
  catalog_request_keys: [],
  catalog_reviews: [
    { key: { observation_id: 1, kind: 1 }, options: { name: "uq_catalog_reviews_observation", unique: true } },
    { key: { offer_id: 1, created_at: -1, _id: -1 }, options: { name: "ix_catalog_reviews_offer" } },
    { key: { status: 1, kind: 1, created_at: -1, _id: -1 }, options: { name: "ix_catalog_reviews_status" } },
    { key: { status: 1, publication_effect: 1, decided_at: 1, _id: 1 }, options: { name: "ix_catalog_reviews_approved_decided" } },
  ],
  catalog_review_audit: [
    { key: { time: -1, _id: -1 }, options: { name: "ix_catalog_review_audit_time" } },
  ],
  catalog_change_audit: [
    { key: { time: -1, _id: -1 }, options: { name: "ix_catalog_change_audit_time" } },
  ],
  collection_evidence: [
    { key: { expires_at: 1 }, options: { name: "ttl_collection_evidence", expireAfterSeconds: 0 } },
  ],
};

function indexMatches(actual, expected) {
  return actual.name === expected.options.name &&
    JSON.stringify(actual.key) === JSON.stringify(expected.key) &&
    Boolean(actual.unique) === Boolean(expected.options.unique) &&
    Boolean(actual.sparse) === Boolean(expected.options.sparse) &&
    actual.expireAfterSeconds === expected.options.expireAfterSeconds &&
    JSON.stringify(actual.partialFilterExpression) === JSON.stringify(expected.options.partialFilterExpression) &&
    Object.keys(actual).every((key) => ["v", "key", "name", "unique", "sparse", "expireAfterSeconds", "partialFilterExpression"].includes(key));
}
