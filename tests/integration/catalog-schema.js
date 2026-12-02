load("/opt/price-crawler/mongodb/bootstrap.js");
const d = authenticatedDatabase();
const now = new Date();
const source = { _id: "test-source", scope: "test", host: "store.test", store_name: "Test", category: "test", allowed_paths: ["/offer/"], allowed_query_parameters: [], sample_urls: ["https://store.test/offer/1"], data_use: "test", retention_days: NumberInt(30), block_policy: "stop", active: true, minimum_interval_seconds: NumberInt(10), active_offer_limit: NumberInt(100), redirect_hosts: [], adapter_version: "test", approval_id: "test" };
const offer = { _id: ObjectId(), source_id: source._id, normalized_url: "https://store.test/offer/1", active: true, created_at: now, updated_at: now };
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
  d.catalog_sources.insertOne(source);
  d.catalog_sources.insertOne({ ...source, _id: "other", host: "other.test" });
  rejects("duplicate host", 11000, () => d.catalog_sources.insertOne({ ...source, _id: "other", scope: "live" }));
  d.source_request_state.insertOne({ _id: source._id, next_start_at: now, updated_at: now });
  rejects("duplicate admission state", 11000, () => d.source_request_state.insertOne({ _id: source._id, next_start_at: now, updated_at: now }));
  d.catalog_offers.insertOne(offer);
  rejects("duplicate URL", 11000, () => d.catalog_offers.insertOne({ ...offer, _id: ObjectId() }));
  const job = { _id: requestID, operation: "offer.collection", target: offer._id.toHexString(), open: true,
    due_at: now, origins: ["manual"], dispatch_state: "pending", attempt_count: NumberInt(0) };
  d.catalog_jobs.insertOne(job);
  rejects("duplicate open job", 11000, () => d.catalog_jobs.insertOne({ ...job, _id: "22222222-2222-4222-8222-222222222222" }));
  rejects("invalid job target", 121, () => d.catalog_jobs.insertOne({ ...job, _id: "22222222-2222-4222-8222-222222222222", target: "invalid" }));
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
  print("catalog schema tests passed");
} finally {
  for (const name of ["collection_evidence", "offer_publications", "price_observations", "collection_attempts"]) d.getCollection(name).deleteOne({ _id: requestID });
  d.catalog_jobs.deleteOne({ _id: requestID });
  d.catalog_request_keys.deleteOne({ _id: requestID });
  d.catalog_offers.deleteOne({ _id: offer._id });
  d.source_request_state.deleteOne({ _id: source._id });
  d.catalog_sources.deleteMany({ _id: { $in: [source._id, "other"] } });
}
