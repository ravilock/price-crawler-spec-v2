try {
  load("/opt/price-crawler/mongodb/bootstrap.js");
  const input = JSON.parse(require("fs").readFileSync(0, "utf8"));
  const database = authenticatedDatabase();
  const policy = input.policy;
  const approval = input.approval;
  if (!policy || policy.scope !== "live" || !approval || typeof approval.admin !== "string" || !approval.admin.trim()) throw new Error("invalid policy");
  for (const field of ["minimum_interval_seconds", "active_offer_limit", "retention_days"]) {
    if (!Number.isInteger(policy[field])) throw new Error("invalid policy");
    policy[field] = NumberInt(policy[field]);
  }
  const audit = (action, before, after) => {
    database.catalog_policy_audit.insertOne({
      _id: require("crypto").randomUUID(),
      actor: approval.admin.trim(),
      action,
      entity: { type: "catalog_source", id: policy._id },
      time: new Date(),
      before: before === undefined ? null : before,
      after,
      approval_id: policy.approval_id,
    });
  };
  if (input.clear_block) {
    const decision = input.block_decision;
    if (!decision || decision.source_id !== policy._id || decision.action !== "clear" || !decision.block_id) throw new Error("missing block decision");
    const existing = database.catalog_sources.findOne({ _id: policy._id });
    const canonical = (value) => {
      const ordered = (item) => {
        if (Array.isArray(item)) return item.map(ordered);
        if (item && typeof item === "object") return Object.fromEntries(Object.keys(item).sort().map((key) => [key, ordered(item[key])]));
        return item;
      };
      return JSON.stringify(ordered(EJSON.serialize(value, { relaxed: false })));
    };
    if (!existing || canonical(existing) !== canonical(policy)) throw new Error("policy differs from saved policy");
    const now = new Date();
    const clear = { $unset: { block_id: "", block_reason: "", retry_at: "", admission_request_id: "" }, $set: { updated_at: now } };
    const sourceResult = database.source_request_state.updateOne(
      { _id: policy._id, block_id: decision.block_id, block_reason: { $exists: true }, retry_at: { $lte: now } }, clear);
    const domainResult = database.domain_request_state.updateOne(
      { _id: policy.host, block_id: decision.block_id, block_reason: { $exists: true }, retry_at: { $lte: now } }, clear);
    if (sourceResult.matchedCount + domainResult.matchedCount < 1) throw new Error("block cannot be cleared");
    audit("clear_block", existing, existing);
  } else {
    const existing = database.catalog_sources.findOne({ _id: policy._id });
    database.catalog_sources.replaceOne({ _id: policy._id }, policy, { upsert: true });
    audit("apply", existing, policy);
  }
  print("catalog source: approved policy applied");
} catch (_) {
  print("catalog source: policy was not applied");
  quit(1);
}
