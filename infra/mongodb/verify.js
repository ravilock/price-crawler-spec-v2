try {
  const base = "/opt/price-crawler/mongodb/";
  load(base + "bootstrap.js");
  load(base + "schemas/user-profile.js");
  load(base + "schemas/catalog-change-audit.js");
  load(base + "schemas/product-identity.js");
  load(base + "schemas/monitoring.js");
  load(base + "schemas/monitoring-alerts.js");
  load(base + "schemas/catalog-source.js");
  load(base + "schemas/catalog-offer.js");
  load(base + "schemas/catalog-collection.js");
  load(base + "schemas/catalog-publication.js");
  load(base + "schemas/catalog-jobs.js");
  load(base + "schemas/catalog-review.js");
  load(base + "indexes.js");
  const d = authenticatedDatabase();
  const definitions = { user_profiles: userProfileValidation, product_identities: productIdentityValidation, monitorings: monitoringValidation,
    alert_rules: alertRuleValidation, alert_notifications: alertNotificationValidation, alert_publication_events: alertPublicationEventValidation,
    interest_groups: interestGroupValidation, interest_group_items: interestGroupItemValidation, monitoring_audit: monitoringAuditValidation,
    catalog_sources: catalogSourceValidation, source_offer_capacity: sourceOfferCapacityValidation,
    catalog_policy_audit: catalogPolicyAuditValidation, source_request_state: sourceRequestStateValidation, domain_request_state: sourceRequestStateValidation,
    catalog_offers: catalogOfferValidation, collection_attempts: collectionAttemptValidation,
    price_observations: priceObservationValidation, offer_publications: offerPublicationValidation,
    collection_evidence: collectionEvidenceValidation, discovery_schedules: discoveryScheduleValidation,
    catalog_jobs: catalogJobValidation, catalog_request_keys: catalogRequestKeyValidation,
    catalog_reviews: catalogReviewValidation, catalog_review_audit: catalogReviewAuditValidation,
    catalog_change_audit: catalogChangeAuditValidation };
  const canonical = (value) => EJSON.stringify(value, { relaxed: false });
  for (const [name, expected] of Object.entries(definitions)) {
    const info = d.getCollectionInfos({ name });
    if (info.length !== 1 || canonical(info[0].options.validator) !== canonical(expected.validator) || info[0].options.validationLevel !== "strict" || info[0].options.validationAction !== "error") throw new Error(name + ": validator mismatch");
    const indexes = d.getCollection(name).getIndexes();
    for (const actual of indexes) {
      if (actual.name === "_id_" && canonical(actual.key) === canonical({ _id: 1 })) continue;
      if (!indexSpecifications[name].some((expected) => indexMatches(actual, expected))) throw new Error(name + ": index mismatch");
    }
    for (const index of indexSpecifications[name]) {
      const actual = indexes.find((item) => item.name === index.options.name);
      if (!actual || !indexMatches(actual, index)) throw new Error(name + ": index mismatch");
    }
    print("verify: " + name + " validator and indexes OK: " + indexes.map((index) => index.name).join(", "));
  }
  const referencesResolve = (m) => !!(d.user_profiles.findOne({ _id: m.owner_id }) && d.product_identities.findOne({ _id: m.product_id }));
  for (const number of ["1", "2"]) {
    const profile = d.user_profiles.findOne({ _id: ObjectId("65000000000000000000000" + number) });
    const product = d.product_identities.findOne({ _id: ObjectId("66000000000000000000000" + number) });
    const monitoring = d.monitorings.findOne({ _id: ObjectId("67000000000000000000000" + number) });
    if (!profile || !product || !monitoring || !referencesResolve(monitoring)) throw new Error("fixture inventory or references incomplete");
  }
  const now = new Date(), ownerId = ObjectId(), productId = ObjectId(), monitoringId = ObjectId();
  try {
    d.user_profiles.insertOne({ _id: ownerId, keycloak_subject: "fixture:verify:" + ownerId, name: "Verification", email: "verify@example.com", created_at: now, updated_at: now });
    d.product_identities.insertOne({ _id: productId, title_normalized: "verification", variant: { description: "Standard" }, packaging: { description: "One", unit_count: NumberInt(1) }, created_at: now, updated_at: now });
    d.monitorings.insertOne({ _id: monitoringId, owner_id: ownerId, product_id: productId, active: true, created_at: now, updated_at: now });
    const expectError = (label, code, operation) => {
      try { operation(); } catch (error) {
        if (error.code !== code) throw new Error(label + ": unexpected error code " + error.code);
        print("verify: " + label + " rejected with code " + code);
        return;
      }
      throw new Error(label + ": unexpectedly accepted");
    };
    const profile = { _id: ObjectId(), keycloak_subject: "fixture:verify:" + ObjectId(), name: "Test", email: "test@example.com", created_at: now, updated_at: now };
    const product = { _id: ObjectId(), title_normalized: "test", variant: { description: "Standard" }, packaging: { description: "One", unit_count: NumberInt(1) }, created_at: now, updated_at: now };
    const monitoring = { _id: ObjectId(), owner_id: ownerId, product_id: productId, active: true, created_at: now, updated_at: now };
    for (const [name, record, missing, wrong] of [
      ["user_profiles", profile, "name", { created_at: "invalid" }],
      ["product_identities", product, "variant", { packaging: { description: "One", unit_count: "1" } }],
      ["monitorings", monitoring, "active", { owner_id: "invalid" }],
    ]) {
      const c = d.getCollection(name), absent = { ...record }; delete absent[missing];
      expectError(name + " missing " + missing, 121, () => c.insertOne(absent));
      expectError(name + " wrong type", 121, () => c.insertOne({ ...record, ...wrong }));
      expectError(name + " undeclared field", 121, () => c.insertOne({ ...record, unexpected: true }));
    }
    const jobID = require("crypto").randomUUID();
    const secondJobID = require("crypto").randomUUID();
    const job = { _id: jobID, operation: "offer.collection", target: productId.toHexString(), open: true,
      due_at: now, origins: ["manual"], dispatch_state: "pending", attempt_count: NumberInt(0) };
    try {
      d.catalog_jobs.insertOne(job);
      expectError("invalid job target", 121, () => d.catalog_jobs.insertOne({ ...job, _id: secondJobID, target: "invalid" }));
      expectError("duplicate open job", 11000, () => d.catalog_jobs.insertOne({ ...job, _id: secondJobID }));
      expectError("invalid request key", 121, () => d.catalog_request_keys.insertOne({ _id: "invalid", operation: job.operation, target: job.target, job_id: jobID }));
    } finally { d.catalog_jobs.deleteOne({ _id: jobID }); }
    const offerID = ObjectId();
    const offer = { _id: offerID, source_id: "verify-source", normalized_url: "https://example.com/product", active: true, created_at: now, updated_at: now };
    try {
      d.catalog_offers.insertOne({ ...offer, image: { source_url: "https://example.com/i.png", content_type: "image/png", data_base64: "AAAA", fetched_at: now } });
      print("verify: offer image accepted");
      expectError("offer image wrong type", 121, () => d.catalog_offers.insertOne({ ...offer, _id: ObjectId(), image: { source_url: "https://example.com/i.svg", content_type: "image/svg+xml", data_base64: "AAAA", fetched_at: now } }));
    } finally { d.catalog_offers.deleteOne({ _id: offerID }); }
    const auditID = require("crypto").randomUUID();
    const changeAudit = { _id: auditID, actor: "system", action: "display_correct", entity_type: "product_identity", entity_id: productId.toHexString(), time: now, before: null, after: { display_variant: "Padrão" } };
    try {
      d.catalog_change_audit.insertOne(changeAudit);
      print("verify: catalog change audit accepted");
      expectError("duplicate change audit", 11000, () => d.catalog_change_audit.insertOne(changeAudit));
      expectError("invalid change action", 121, () => d.catalog_change_audit.insertOne({ ...changeAudit, _id: require("crypto").randomUUID(), action: "remove" }));
      expectError("wrong change entity type", 121, () => d.catalog_change_audit.insertOne({ ...changeAudit, _id: require("crypto").randomUUID(), entity_type: "catalog_source" }));
    } finally { d.catalog_change_audit.deleteOne({ _id: auditID }); }
    const displayID = ObjectId();
    try {
      d.product_identities.insertOne({ _id: displayID, title_normalized: "café", display_title: "Café", display_variant: "Padrão", display_packaging: "Uma unidade", search: { title: "cafe", brand: "", model: "" }, variant: { description: "Standard" }, packaging: { description: "One unit", unit_count: NumberInt(1) }, created_at: now, updated_at: now });
      print("verify: product display and search keys accepted");
      expectError("invalid search type", 121, () => d.product_identities.insertOne({ _id: ObjectId(), title_normalized: "x", search: "plain", variant: { description: "Standard" }, packaging: { description: "One", unit_count: NumberInt(1) }, created_at: now, updated_at: now }));
      expectError("invalid pending audit", 121, () => d.product_identities.insertOne({ _id: ObjectId(), title_normalized: "y", pending_audit: { _id: "not-a-uuid", actor: "a", action: "display_correct", entity_type: "product_identity", entity_id: "z", time: now, before: null, after: {} }, variant: { description: "Standard" }, packaging: { description: "One", unit_count: NumberInt(1) }, created_at: now, updated_at: now }));
    } finally { d.product_identities.deleteOne({ _id: displayID }); }
    const policyPending = { _id: require("crypto").randomUUID(), actor: "verify", action: "apply", entity: { type: "catalog_source", id: "verify-source" }, time: now, before: null, after: {}, approval_id: "verify" };
    const pendingOfferID = ObjectId();
    try {
      d.catalog_offers.insertOne({ ...offer, _id: pendingOfferID, normalized_url: "https://example.com/pending", pending_audit: changeAudit });
      print("verify: offer pending audit accepted");
      expectError("invalid offer pending audit", 121, () => d.catalog_offers.insertOne({ ...offer, _id: ObjectId(), normalized_url: "https://example.com/pending-bad", pending_audit: { ...changeAudit, _id: "bad-id" } }));
    } finally { d.catalog_offers.deleteOne({ _id: pendingOfferID }); }
    const verifySource = { _id: "verify-source", scope: "test", host: "verify.test", store_name: "Verify", category: "test", allowed_paths: ["/"], allowed_query_parameters: [], sample_urls: ["https://verify.test/"], data_use: "test", retention_days: NumberInt(30), block_policy: "stop", active: true, minimum_interval_seconds: NumberInt(10), active_offer_limit: NumberInt(100), redirect_hosts: [], adapter_version: "test", approval_id: "verify" };
    try {
      d.catalog_sources.insertOne({ ...verifySource, pending_audit: policyPending });
      print("verify: source pending audit accepted");
      expectError("invalid source pending audit", 121, () => d.catalog_sources.insertOne({ ...verifySource, _id: "verify-source-bad", host: "verify-bad.test", pending_audit: { ...policyPending, approval_id: "" } }));
    } finally { d.catalog_sources.deleteMany({ _id: { $in: ["verify-source", "verify-source-bad"] } }); }
    const requestStateID = "verify-request-state";
    try {
      d.source_request_state.insertOne({ _id: requestStateID, next_start_at: now, updated_at: now, pending_audit: policyPending });
      d.source_request_state.insertOne({ _id: requestStateID + "-null", next_start_at: now, updated_at: now, pending_audit: null });
      print("verify: request-state pending audit accepted");
      expectError("invalid request-state pending audit", 121, () => d.source_request_state.insertOne({ _id: requestStateID + "-bad", next_start_at: now, updated_at: now, pending_audit: { ...policyPending, action: "remove" } }));
    } finally { d.source_request_state.deleteMany({ _id: { $in: [requestStateID, requestStateID + "-null", requestStateID + "-bad"] } }); }
    expectError("monitoring nonboolean", 121, () => d.monitorings.insertOne({ ...monitoring, active: "true" }));
    expectError("invalid update", 121, () => d.monitorings.updateOne({ _id: monitoringId }, { $set: { active: "true" } }));
    expectError("duplicate subject", 11000, () => d.user_profiles.insertOne({ ...profile, keycloak_subject: "fixture:verify:" + ownerId }));
    expectError("duplicate inactive pair", 11000, () => d.monitorings.insertOne({ ...monitoring, active: false }));
    const secondOwner = ObjectId(), secondMonitoring = ObjectId();
    try {
      d.user_profiles.insertOne({ ...profile, _id: secondOwner });
      d.monitorings.insertOne({ ...monitoring, _id: secondMonitoring, owner_id: secondOwner });
      print("verify: cross-owner pair accepted");
    } finally { d.monitorings.deleteOne({ _id: secondMonitoring }); d.user_profiles.deleteOne({ _id: secondOwner }); }
    if (referencesResolve({ owner_id: ObjectId(), product_id: productId })) throw new Error("broken reference was not detected");
    print("verify: valid writes, optional identifiers, sample references and broken-reference detection OK");
  } finally {
    d.monitorings.deleteOne({ _id: monitoringId });
    d.user_profiles.deleteOne({ _id: ownerId });
    d.product_identities.deleteOne({ _id: productId });
  }
} catch (error) { print("verify: " + (/^[a-z_]+: (validator|index|unexpected)/.test(error.message) ? error.message : "verification failed; inspect setup and fixtures")); quit(1); }
