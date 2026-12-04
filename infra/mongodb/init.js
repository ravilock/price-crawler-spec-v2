// Preserve documents and replace only the known legacy scope index.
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

  const database = authenticatedDatabase();
  const definitions = {
    user_profiles: userProfileValidation,
    product_identities: productIdentityValidation,
    monitorings: monitoringValidation,
    alert_rules: alertRuleValidation,
    alert_notifications: alertNotificationValidation,
    alert_publication_events: alertPublicationEventValidation,
    interest_groups: interestGroupValidation,
    interest_group_items: interestGroupItemValidation,
    monitoring_audit: monitoringAuditValidation,
    catalog_sources: catalogSourceValidation,
    source_offer_capacity: sourceOfferCapacityValidation,
    catalog_policy_audit: catalogPolicyAuditValidation,
    source_request_state: sourceRequestStateValidation,
    domain_request_state: sourceRequestStateValidation,
    catalog_offers: catalogOfferValidation,
    collection_attempts: collectionAttemptValidation,
    price_observations: priceObservationValidation,
    offer_publications: offerPublicationValidation,
    collection_evidence: collectionEvidenceValidation,
    discovery_schedules: discoveryScheduleValidation,
    catalog_jobs: catalogJobValidation,
    catalog_request_keys: catalogRequestKeyValidation,
    catalog_reviews: catalogReviewValidation,
    catalog_review_audit: catalogReviewAuditValidation,
    catalog_change_audit: catalogChangeAuditValidation,
  };

  for (const [name, validation] of Object.entries(definitions)) {
    try {
      const info = database.getCollectionInfos({ name });
      if (info.length && info[0].type !== "collection") {
        throw new Error("expected a collection");
      }
      if (info.length && info[0].options.collation && info[0].options.collation.locale !== "simple") {
        throw new Error("collection has a non-simple default collation");
      }

      if (info.length) {
        const collection = database.getCollection(name);
        if (collection.findOne({ $nor: [validation.validator] }, { _id: 1 })) {
          throw new Error("existing documents do not satisfy the expected schema");
        }
        let indexes = collection.getIndexes();
        if (name === "catalog_sources") {
          const legacy = indexes.find((index) => index.name === "uq_catalog_sources_scope");
          const expectedLegacy = { key: { scope: 1 }, options: { name: "uq_catalog_sources_scope", unique: true } };
          if (legacy && indexMatches(legacy, expectedLegacy)) {
            for (const actual of indexes) {
              if (actual.name === "_id_" || actual.name === legacy.name) continue;
              if (!indexSpecifications[name].some((expected) => indexMatches(actual, expected))) {
                throw new Error("existing index conflicts with the model");
              }
            }
            collection.dropIndex(legacy.name);
            indexes = collection.getIndexes();
          }
        }
        for (const actual of indexes) {
          if (actual.name === "_id_" && JSON.stringify(actual.key) === '{"_id":1}') continue;
          if (!indexSpecifications[name].some((expected) => indexMatches(actual, expected))) {
            throw new Error("existing index conflicts with the model");
          }
        }
        for (const expected of indexSpecifications[name]) {
          for (const actual of indexes) {
            const sameName = actual.name === expected.options.name;
            const sameKey = JSON.stringify(actual.key) === JSON.stringify(expected.key);
            if (!sameName && !sameKey) continue;
            if (!indexMatches(actual, expected)) {
              throw new Error("existing index conflicts with " + expected.options.name);
            }
          }
        }
        const result = database.runCommand({ collMod: name, ...validation });
        if (result.ok !== 1) throw new Error("validator reconciliation failed");
      } else {
        database.createCollection(name, validation);
      }

      const collection = database.getCollection(name);
      for (const index of indexSpecifications[name]) {
        collection.createIndex(index.key, index.options);
      }
      print("init: " + name + " ready");
    } catch (error) {
      // Never include documents, keys or server error details in command output.
      const safeErrors = ["expected a collection", "collection has a non-simple default colation", "existing documents do not satisfy the expected schema", "TTL index conflicts with the model", "validator reconciliation failed"];
      const reason = safeErrors.includes(error.message) || error.message.startsWith("existing index conflicts with ")
        ? error.message : "operation failed; inspect existing data and index definitions";
      print("init: " + name + ": " + reason);
      quit(1);
    }
  }
} catch (_) {
  print("init: could not authenticate or load initialization definitions");
  quit(1);
}
