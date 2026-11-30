load("/opt/price-crawler/mongodb/bootstrap.js");
const d = authenticatedDatabase();
const action = process.env.CATALOG_TEST_ACTION;
const source = "approval-test";
if (action === "snapshot") {
  print(EJSON.stringify({ source: d.catalog_sources.findOne({ _id: source }), state: d.source_request_state.findOne({ _id: source }) }, { relaxed: false }));
} else if (action === "block") {
  d.source_request_state.insertOne({ _id: source, next_start_at: new Date("2024-01-01"), updated_at: new Date("2024-01-01"), block_id: "block-1", block_reason: "blocked", retry_at: new Date("2099-01-01") });
} else if (action === "allow-retry") {
  d.source_request_state.updateOne({ _id: source }, { $set: { retry_at: new Date("2024-01-01") } });
} else if (action === "assert-clear") {
  const state = d.source_request_state.findOne({ _id: source });
  if (!state || state.block_id || state.block_reason || state.retry_at) throw new Error("block was not cleared");
} else if (action === "cleanup") {
  d.source_request_state.deleteOne({ _id: source });
  d.catalog_sources.deleteOne({ _id: source });
} else {
  throw new Error("invalid test action");
}
