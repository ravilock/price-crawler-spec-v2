load("/opt/price-crawler/mongodb/bootstrap.js");
const d = authenticatedDatabase();
const action = process.env.CATALOG_TEST_ACTION;
const source = "approval-test";
const host = "example.com";
if (action === "snapshot") {
  print(EJSON.stringify({
    source: d.catalog_sources.findOne({ _id: source }),
    state: d.source_request_state.findOne({ _id: source }),
    domain: d.domain_request_state.findOne({ _id: host }),
    audit: d.catalog_policy_audit.find({ "entity.id": source }).sort({ time: -1, _id: -1 }).toArray(),
  }, { relaxed: false }));
} else if (action === "block") {
  for (const [collection, id] of [["source_request_state", source], ["domain_request_state", host]]) {
    d.getCollection(collection).insertOne({ _id: id, next_start_at: new Date("2024-01-01"), updated_at: new Date("2024-01-01"), block_id: "block-1", block_reason: "blocked", retry_at: new Date("2099-01-01") });
  }
} else if (action === "allow-retry") {
  d.source_request_state.updateOne({ _id: source }, { $set: { retry_at: new Date("2024-01-01") } });
  d.domain_request_state.updateOne({ _id: host }, { $set: { retry_at: new Date("2024-01-01") } });
} else if (action === "assert-clear") {
  for (const collection of ["source_request_state", "domain_request_state"]) {
    const state = d.getCollection(collection).findOne({ block_id: "block-1" });
    if (state) throw new Error("block was not cleared");
  }
} else if (action === "assert-audit") {
  const actions = d.catalog_policy_audit.find({ "entity.id": source }).toArray().map((record) => record.action).sort();
  if (actions.join(",") !== "apply,clear_block") throw new Error("policy audit differs: " + actions.join(","));
} else if (action === "assert-recovered") {
  for (const collection of ["catalog_sources", "source_request_state", "domain_request_state"]) {
    const id = collection === "domain_request_state" ? host : source;
    if (d.getCollection(collection).findOne({ _id: id, "pending_audit._id": { $exists: true } })) throw new Error("pending policy audit was not recovered in " + collection);
  }
  const records = d.catalog_policy_audit.countDocuments({ "entity.id": source, approval_id: { $exists: true } });
  if (records < 2) throw new Error("policy audit entries are missing");
  const leaked = d.catalog_policy_audit.findOne({ "entity.id": source, $or: [{ "after.sample_urls": /[?]/ }, { "before.sample_urls": /[?]/ }] });
  if (leaked) throw new Error("policy audit kept a URL query value");
} else if (action === "cleanup") {
  d.source_request_state.deleteMany({ _id: source });
  d.domain_request_state.deleteMany({ _id: host });
  d.catalog_policy_audit.deleteMany({ "entity.id": source });
  d.catalog_sources.deleteOne({ _id: source });
} else {
  throw new Error("invalid test action");
}
