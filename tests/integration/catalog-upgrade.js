load("/opt/price-crawler/mongodb/bootstrap.js");
const d = authenticatedDatabase();
const action = process.env.CATALOG_UPGRADE_DATA;
const date = new Date("2024-01-01T00:00:00Z");
const later = new Date("2024-01-01T01:00:00Z");
const product = ObjectId("660000000000000000000099");
const owners = [ObjectId("650000000000000000000097"), ObjectId("650000000000000000000098")];
const offer = ObjectId("680000000000000000000099");
const offerApproval = ObjectId("680000000000000000000098");
const cycle = "99999999-9999-4999-8999-999999999999";
const approval = "88888888-8888-4888-8888-888888888888";
const publication = "66666666-6666-4666-8666-666666666666";
const review = "77777777-7777-4777-8777-777777777777";
const job = "abcdefab-cdef-4abc-8def-abcdefabcdef";

// Retained legacy records. They predate the Sprint 7 fields, so init must accept
// them and the seed backfill must fill the missing values without changing keys.
const records = {
  user_profiles: owners.map((id, i) => ({ _id: id, keycloak_subject: "upgrade:owner-" + i, name: "Upgrade Owner", email: "upgrade" + i + "@example.com", created_at: date, updated_at: date })),
  product_identities: [{ _id: product, title_normalized: "upgrade product", variant: { description: "Standard" }, packaging: { description: "One unit", unit_count: NumberInt(1) }, created_at: date, updated_at: date }],
  catalog_sources: [{ _id: "upgrade-source", scope: "test", host: "upgrade.test", store_name: "Upgrade", category: "test", allowed_paths: ["/"], allowed_query_parameters: [], sample_urls: ["https://upgrade.test/"], data_use: "test", retention_days: NumberInt(30), block_policy: "stop", active: true, minimum_interval_seconds: NumberInt(10), active_offer_limit: NumberInt(100), redirect_hosts: [], adapter_version: "test", approval_id: "upgrade" }],
  catalog_offers: [
    { _id: offer, source_id: "upgrade-source", normalized_url: "https://upgrade.test/item", active: true, created_at: date, updated_at: date, link: { product_id: product, evidence_method: "gtin", evidence_reference: "upgrade", actor_id: owners[0], verified_at: date, gtin: "00012345600012" } },
    { _id: offerApproval, source_id: "upgrade-source", normalized_url: "https://upgrade.test/approval", active: true, created_at: date, updated_at: date, link: { product_id: product, evidence_method: "gtin", evidence_reference: "upgrade-approval", actor_id: owners[0], verified_at: date, gtin: "00012345600013" } },
  ],
  collection_attempts: [{ _id: cycle, offer_id: offer, source_id: "upgrade-source", actor_id: owners[0], started_at: date, status: "published" }],
  price_observations: [
    { _id: cycle, offer_id: offer, collected_at: date, adapter_version: "test", identity_evidence: {}, stock_evidence: {}, availability: "unknown" },
    // A retained publication feeds the publication-first scan order.
    { _id: publication, offer_id: offer, collected_at: later, adapter_version: "test", identity_evidence: {}, stock_evidence: {}, availability: "available", price_cents: NumberLong("1000"), payment_condition: "cash" },
    // A retained approval has no publication row, so the migration must keep it
    // readable for the merged eligibility scan (T081).
    { _id: approval, offer_id: offerApproval, collected_at: date, adapter_version: "test", identity_evidence: {}, stock_evidence: {}, availability: "available", price_cents: NumberLong("1000"), payment_condition: "cash" },
  ],
  offer_publications: [
    { _id: cycle, offer_id: offer, collected_at: date, decided_at: date, decision: "published", reason: "accepted" },
    { _id: publication, offer_id: offer, collected_at: later, decided_at: later, decision: "published", reason: "accepted" },
  ],
  catalog_reviews: [{ _id: review, kind: "anomaly", offer_id: offerApproval, observation_id: approval, status: "approved", publication_effect: "current", reason: "retained approval", actor: "upgrade", collected_at: date, created_at: date, decided_at: date }],
  monitorings: owners.map((owner, i) => ({ _id: ObjectId("67000000000000000000009" + (i + 7)), owner_id: owner, product_id: product, active: true, created_at: date, updated_at: date })),
  // A retained job has no list order time. Backfill must copy started_at.
  catalog_jobs: [{ _id: job, operation: "offer.collection", target: offer.toHexString(), open: true, due_at: date, started_at: date, origins: ["manual"], dispatch_state: "pending", attempt_count: NumberInt(0) }],
};

// The identity and link fields must never change during an upgrade.
const legacyFields = {
  user_profiles: ["keycloak_subject", "name", "email", "created_at", "updated_at"],
  product_identities: ["title_normalized", "variant", "packaging", "created_at", "updated_at"],
  catalog_sources: ["scope", "host", "store_name", "active", "approval_id"],
  catalog_offers: ["source_id", "normalized_url", "active", "link", "created_at", "updated_at"],
  collection_attempts: ["offer_id", "source_id", "actor_id", "started_at", "status"],
  price_observations: ["offer_id", "collected_at", "availability", "price_cents", "payment_condition"],
  offer_publications: ["offer_id", "collected_at", "decided_at", "decision", "reason"],
  catalog_reviews: ["kind", "offer_id", "observation_id", "status", "publication_effect", "decided_at"],
  monitorings: ["owner_id", "product_id", "active", "created_at", "updated_at"],
  catalog_jobs: ["operation", "target", "open", "origins", "dispatch_state", "attempt_count"],
};

const canonical = (value) => EJSON.stringify(value, { relaxed: false });

// The backfill result is either absent (before seed) or the expected value.
function assertBackfill() {
  const saved = d.product_identities.findOne({ _id: product });
  if (saved.search !== undefined) {
    const expected = { title: foldCatalogText(saved.title_normalized), brand: foldCatalogText(saved.brand), model: foldCatalogText(saved.model) };
    if (canonical(saved.search) !== canonical(expected)) throw new Error("product_identities search key mismatch");
  }
  if (saved.display_variant !== undefined && saved.display_variant !== "Padrão") throw new Error("product_identities display_variant mismatch");
  if (saved.display_packaging !== undefined && saved.display_packaging !== "Uma unidade") throw new Error("product_identities display_packaging mismatch");
  const savedJob = d.catalog_jobs.findOne({ _id: job });
  if (savedJob.listed_at !== undefined && canonical(savedJob.listed_at) !== canonical(savedJob.started_at)) throw new Error("catalog_jobs listed_at mismatch");
  // One audit per correction. A repeat backfill cannot add another.
  const corrections = [];
  if (saved.display_variant !== undefined) corrections.push({ field: "display_variant", after: { display_variant: saved.display_variant } });
  if (saved.display_packaging !== undefined) corrections.push({ field: "display_packaging", after: { display_packaging: saved.display_packaging } });
  for (const correction of corrections) {
    const id = catalogAuditId("display_correct:" + product.toString() + ":" + correction.field + ":" + JSON.stringify(correction.after));
    const count = d.catalog_change_audit.countDocuments({ _id: id });
    if (count > 1) throw new Error("duplicate catalog change audit");
    if (saved.search !== undefined && count !== 1) throw new Error("missing catalog change audit");
  }
}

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
      if (!saved) throw new Error(name + " record missing after upgrade");
      for (const field of legacyFields[name]) {
        if (canonical(saved[field]) !== canonical(doc[field])) throw new Error(name + " legacy field " + field + " changed during upgrade");
      }
    } else throw new Error("invalid upgrade data action");
  }
}
if (action === "compare") assertBackfill();
print("upgrade data " + action + " passed");
