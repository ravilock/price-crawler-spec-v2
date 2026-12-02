load("/opt/price-crawler/mongodb/bootstrap.js");
const d = authenticatedDatabase();
const action = process.env.CATALOG_UPGRADE_DATA;
const date = new Date("2024-01-01T00:00:00Z");
const product = ObjectId("660000000000000000000099");
const owners = [ObjectId("650000000000000000000097"), ObjectId("650000000000000000000098")];
const offer = ObjectId("680000000000000000000099");
const cycle = "99999999-9999-4999-8999-999999999999";
const records = {
  user_profiles: owners.map((id, i) => ({ _id: id, keycloak_subject: "upgrade:owner-" + i, name: "Upgrade Owner", email: "upgrade" + i + "@example.com", created_at: date, updated_at: date })),
  product_identities: [{ _id: product, title_normalized: "upgrade product", variant: { description: "one" }, packaging: { description: "one", unit_count: NumberInt(1) }, created_at: date, updated_at: date }],
  catalog_sources: [{ _id: "upgrade-source", scope: "test", host: "upgrade.test", store_name: "Upgrade", category: "test", allowed_paths: ["/"], allowed_query_parameters: [], sample_urls: ["https://upgrade.test/"], data_use: "test", retention_days: NumberInt(30), block_policy: "stop", active: true, minimum_interval_seconds: NumberInt(10), active_offer_limit: NumberInt(100), redirect_hosts: [], adapter_version: "test", approval_id: "upgrade" }],
  catalog_offers: [{ _id: offer, source_id: "upgrade-source", normalized_url: "https://upgrade.test/item", active: true, created_at: date, updated_at: date, link: { product_id: product, evidence_method: "gtin", evidence_reference: "upgrade", actor_id: owners[0], verified_at: date, gtin: "00012345600012" } }],
  collection_attempts: [{ _id: cycle, offer_id: offer, source_id: "upgrade-source", actor_id: owners[0], started_at: date, status: "published" }],
  price_observations: [{ _id: cycle, offer_id: offer, collected_at: date, adapter_version: "test", identity_evidence: {}, stock_evidence: {}, availability: "unknown" }],
  offer_publications: [{ _id: cycle, offer_id: offer, collected_at: date, decided_at: date, decision: "published", reason: "accepted" }],
  monitorings: owners.map((owner, i) => ({ _id: ObjectId("67000000000000000000009" + (i + 7)), owner_id: owner, product_id: product, active: true, created_at: date, updated_at: date })),
};
if (action === "prepare") {
  d.catalog_sources.createIndex({ scope: 1 }, { name: "uq_catalog_sources_scope", unique: true });
  d.catalog_sources.createIndex({ host: 1 }, { name: "uq_catalog_sources_host", unique: true });
  d.catalog_offers.createIndex({ normalized_url: 1 }, { name: "uq_catalog_offers_url", unique: true });
}
for (const [name, documents] of Object.entries(records)) {
  for (const doc of documents) {
    if (action === "prepare") d[name].insertOne(doc);
    else if (action === "compare") {
      const saved = d[name].findOne({ _id: doc._id });
      if (EJSON.stringify(saved, { relaxed: false }) !== EJSON.stringify(doc, { relaxed: false })) throw new Error(name + " changed during upgrade");
    } else throw new Error("invalid upgrade data action");
  }
}
print("upgrade data " + action + " passed");
