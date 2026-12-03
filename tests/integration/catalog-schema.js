load("/opt/price-crawler/mongodb/bootstrap.js");
const d = authenticatedDatabase();
const now = new Date();
const source = { _id: "test-source", scope: "test", host: "store.test", store_name: "Test", category: "test", allowed_paths: ["/offer/"], allowed_query_parameters: [], sample_urls: ["https://store.test/offer/1"], data_use: "test", retention_days: NumberInt(30), block_policy: "stop", active: true, minimum_interval_seconds: NumberInt(10), active_offer_limit: NumberInt(100), redirect_hosts: [], adapter_version: "test", approval_id: "test" };
const discoverySource = { ...source, _id: "discovery-source", host: "discovery.test", sample_urls: ["https://discovery.test/offer/"], discovery_mode: "category", entry_urls: ["https://discovery.test/offer/"] };
const offer = { _id: ObjectId(), source_id: source._id, normalized_url: "https://store.test/offer/1", active: true, created_at: now, updated_at: now };
const capacity = { _id: source._id, active: NumberInt(1), in_flight: NumberInt(0), reservations: [], updated_at: now };
const audit = { _id: "44444444-4444-4444-8444-444444444444", actor: "test-admin", action: "apply", entity: { type: "catalog_source", id: source._id }, time: now, before: null, after: source, approval_id: "test" };
const requestID = "11111111-1111-4111-8111-111111111111";
const attempt = { _id: requestID, offer_id: offer._id, source_id: source._id, actor_id: ObjectId(), started_at: now, status: "processing" };
const observation = { _id: requestID, offer_id: offer._id, collected_at: now, adapter_version: "test", identity_evidence: {}, stock_evidence: {}, availability: "available", price_cents: NumberLong("100"), payment_condition: "pix" };
const publication = { _id: requestID, offer_id: offer._id, collected_at: now, decided_at: now, decision: "published", reason: "accepted" };
const evidence = { _id: requestID, excerpt: "test", captured_at: now, expires_at: new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000) };

function rejects(label, code, operation) {
  try { operation(); } catch (error) {
    if (error.code === code) return;
    throw new Error(label + ": wrong error code " + error.code);
  }
  throw new Error(label + ": unexpectedly accepted");
}

try {
  rejects("retention below evidence lifetime", 121, () => d.catalog_sources.insertOne({ ...source, retention_days: NumberInt(29) }));
  rejects("discovery mode without entry URL", 121, () => d.catalog_sources.insertOne({ ...source, _id: "missing-entry", host: "missing-entry.test", discovery_mode: "category" }));
  rejects("entry URL without discovery mode", 121, () => d.catalog_sources.insertOne({ ...source, _id: "missing-mode", host: "missing-mode.test", entry_urls: ["https://missing-mode.test/offer/"] }));
  rejects("invalid discovery mode", 121, () => d.catalog_sources.insertOne({ ...discoverySource, _id: "invalid-mode", host: "invalid-mode.test", discovery_mode: "whole_store" }));
  rejects("invalid entry URL", 121, () => d.catalog_sources.insertOne({ ...discoverySource, _id: "invalid-entry", host: "invalid-entry.test", entry_urls: ["not-a-url"] }));
  d.catalog_sources.insertOne(source);
  d.catalog_sources.insertOne({ ...source, _id: "other", host: "other.test" });
  d.catalog_sources.insertOne(discoverySource);
  rejects("duplicate host", 11000, () => d.catalog_sources.insertOne({ ...source, _id: "other", scope: "live" }));
  d.source_request_state.insertOne({ _id: source._id, next_start_at: now, updated_at: now });
  rejects("duplicate admission state", 11000, () => d.source_request_state.insertOne({ _id: source._id, next_start_at: now, updated_at: now }));
  d.source_offer_capacity.insertOne(capacity);
  rejects("negative active capacity", 121, () => d.source_offer_capacity.insertOne({ ...capacity, _id: "bad-capacity", active: NumberInt(-1) }));
  rejects("capacity without reservations", 121, () => d.source_offer_capacity.insertOne({ ...capacity, _id: "no-reservations", reservations: undefined }));
  d.catalog_policy_audit.insertOne(audit);
  rejects("invalid policy audit action", 121, () => d.catalog_policy_audit.insertOne({ ...audit, _id: "44444444-4444-4444-8444-444444444445", action: "remove" }));
  rejects("invalid policy audit entity", 121, () => d.catalog_policy_audit.insertOne({ ...audit, _id: "44444444-4444-4444-8444-444444444446", entity: { type: "catalog_offer", id: source._id } }));
  d.catalog_offers.insertOne(offer);
  rejects("duplicate URL", 11000, () => d.catalog_offers.insertOne({ ...offer, _id: ObjectId() }));
  const job = { _id: requestID, operation: "offer.collection", target: offer._id.toHexString(), open: true,
    due_at: now, origins: ["manual"], dispatch_state: "pending", attempt_count: NumberInt(0) };
  d.catalog_jobs.insertOne(job);
  rejects("duplicate open job", 11000, () => d.catalog_jobs.insertOne({ ...job, _id: "22222222-2222-4222-8222-222222222222" }));
  rejects("invalid job target", 121, () => d.catalog_jobs.insertOne({ ...job, _id: "22222222-2222-4222-8222-222222222222", target: "invalid" }));
  const discoveryJob = { ...job, _id: "55555555-5555-4555-8555-555555555555", operation: "discovery", target: "discovery-source",
    approval_id: "test", discovery_mode: "category",
    discovery_counts: { new: NumberInt(1), duplicate: NumberInt(0), denied: NumberInt(0) } };
  d.catalog_jobs.insertOne(discoveryJob);
  rejects("negative discovery count", 121, () => d.catalog_jobs.insertOne({ ...discoveryJob, _id: "55555555-5555-4555-8555-555555555556",
    target: "other-source", discovery_counts: { new: NumberInt(-1), duplicate: NumberInt(0), denied: NumberInt(0) } }));
  d.catalog_request_keys.insertOne({ _id: requestID, operation: job.operation, target: job.target, job_id: job._id });
  rejects("invalid request key", 121, () => d.catalog_request_keys.insertOne({ _id: "invalid", operation: job.operation, target: job.target, job_id: job._id }));
  d.collection_attempts.insertOne(attempt);
  rejects("duplicate request", 11000, () => d.collection_attempts.insertOne(attempt));
  rejects("available without price", 121, () => d.price_observations.insertOne({ ...observation, price_cents: undefined }));
  rejects("unstructured evidence", 121, () => d.price_observations.insertOne({ ...observation, identity_evidence: { raw_page: "secret" } }));
  d.price_observations.insertOne(observation);
  rejects("duplicate observation", 11000, () => d.price_observations.insertOne(observation));
  const unknownID = "33333333-3333-4333-8333-333333333333";
  d.price_observations.insertOne({ ...observation, _id: unknownID, availability: "unknown" });
  d.price_observations.deleteOne({ _id: unknownID });
  d.offer_publications.insertOne(publication);
  rejects("duplicate publication", 11000, () => d.offer_publications.insertOne(publication));
  rejects("invalid decision", 121, () => d.offer_publications.insertOne({ ...publication, _id: "22222222-2222-4222-8222-222222222222", decision: "rejected" }));
  d.collection_evidence.insertOne(evidence);
  rejects("invalid evidence expiry", 121, () => d.collection_evidence.insertOne({ ...evidence, _id: "22222222-2222-4222-8222-222222222222", expires_at: now }));
  const review = { _id: "44444444-4444-4444-8444-444444444447", kind: "identity", offer_id: offer._id, observation_id: requestID, status: "pending", reason: "insufficient identity", created_at: now };
  d.catalog_reviews.insertOne(review);
  rejects("duplicate review observation", 11000, () => d.catalog_reviews.insertOne({ ...review, _id: "44444444-4444-4444-8444-444444444448" }));
  rejects("invalid review kind", 121, () => d.catalog_reviews.insertOne({ ...review, _id: "44444444-4444-4444-8444-444444444449", kind: "price" }));
  rejects("final review without actor", 121, () => d.catalog_reviews.insertOne({ ...review, _id: "44444444-4444-4444-8444-44444444444a", status: "approved", decided_at: now }));
  rejects("approved identity without evidence", 121, () => d.catalog_reviews.insertOne({ ...review, _id: "44444444-4444-4444-8444-44444444444b", status: "approved", actor: "manager", decided_at: now }));
  const reviewAudit = { _id: "44444444-4444-4444-8444-44444444444c", actor: "manager", action: "decide", entity: { type: "catalog_review", id: review._id }, time: now, before: review, after: { ...review, status: "approved" } };
  d.catalog_review_audit.insertOne(reviewAudit);
  rejects("invalid review audit action", 121, () => d.catalog_review_audit.insertOne({ ...reviewAudit, _id: "44444444-4444-4444-8444-44444444444d", action: "remove" }));
  print("catalog schema tests passed");
} finally {
  for (const name of ["collection_evidence", "offer_publications", "price_observations", "collection_attempts"]) d.getCollection(name).deleteOne({ _id: requestID });
  d.catalog_reviews.deleteMany({ _id: { $in: ["44444444-4444-4444-8444-444444444447", "44444444-4444-4444-8444-444444444448", "44444444-4444-4444-8444-444444444449", "44444444-4444-4444-8444-44444444444a", "44444444-4444-4444-8444-44444444444b"] } });
  d.catalog_review_audit.deleteMany({ _id: { $in: ["44444444-4444-4444-8444-44444444444c", "44444444-4444-4444-8444-44444444444d"] } });
  d.catalog_jobs.deleteMany({ _id: { $in: [requestID, "55555555-5555-4555-8555-555555555555", "55555555-5555-4555-8555-555555555556"] } });
  d.catalog_request_keys.deleteOne({ _id: requestID });
  d.catalog_offers.deleteOne({ _id: offer._id });
  d.source_request_state.deleteOne({ _id: source._id });
  d.source_offer_capacity.deleteMany({ _id: { $in: [source._id, "bad-capacity", "no-reservations"] } });
  d.catalog_policy_audit.deleteMany({ _id: { $in: [audit._id, "44444444-4444-4444-8444-444444444445", "44444444-4444-4444-8444-444444444446"] } });
  d.catalog_sources.deleteMany({ _id: { $in: [source._id, "other", discoverySource._id, "missing-entry", "missing-mode", "invalid-mode", "invalid-entry"] } });
}
