// Apply one approved catalog source policy. The change and its audit entry are
// persisted together: the changed document keeps the audit as `pending_audit`
// until the audit insert succeeds. A prior pending entry is flushed first, so
// no staged audit is overwritten. Audit snapshots exclude credentials and URL
// query values.
try {
  load("/opt/price-crawler/mongodb/bootstrap.js");
  const crypto = require("crypto");
  const input = JSON.parse(require("fs").readFileSync(0, "utf8"));
  const database = authenticatedDatabase();
  const policy = input.policy;
  const approval = input.approval;
  if (!policy || policy.scope !== "live" || !approval || typeof approval.admin !== "string" || !approval.admin.trim()) throw new Error("invalid policy");
  for (const field of ["minimum_interval_seconds", "active_offer_limit", "retention_days"]) {
    if (!Number.isInteger(policy[field])) throw new Error("invalid policy");
    policy[field] = NumberInt(policy[field]);
  }
  const redact = (value) => {
    if (Array.isArray(value)) return value.map(redact);
    const prototype = value && typeof value === "object" ? Object.getPrototypeOf(value) : null;
    if (value && typeof value === "object" && (prototype === Object.prototype || prototype === null)) {
      const copy = {};
      for (const [key, item] of Object.entries(value)) {
        if (/secret|password|token/i.test(key)) continue;
        copy[key] = redact(item);
      }
      return copy;
    }
    if (typeof value === "string" && value.includes("://")) return value.split("?")[0];
    return value;
  };
  const makeAudit = (action, before, after) => ({
    _id: crypto.randomUUID(),
    actor: approval.admin.trim(),
    action,
    entity: { type: "catalog_source", id: policy._id },
    time: new Date(),
    before: before === undefined ? null : redact(before),
    after: redact(after),
    approval_id: policy.approval_id,
  });
  // flushPending saves a staged audit and clears the entry only after the audit
  // exists with the same event ID.
  const flushPending = (collection, id) => {
    const staged = database.getCollection(collection).findOne({ _id: id, "pending_audit._id": { $exists: true } });
    if (!staged || !staged.pending_audit) return;
    try {
      database.catalog_policy_audit.insertOne(staged.pending_audit);
    } catch (error) {
      if (error.code !== 11000) throw error;
    }
    database.getCollection(collection).updateOne({ _id: id, "pending_audit._id": staged.pending_audit._id }, { $unset: { pending_audit: "" } });
  };
  if (input.clear_block) {
    const decision = input.block_decision;
    if (!decision || decision.source_id !== policy._id || decision.action !== "clear" || !decision.block_id) throw new Error("missing block decision");
    // Flush a prior source audit before reading the saved policy, so the
    // comparison and the audit snapshot never include a stale pending entry.
    flushPending("catalog_sources", policy._id);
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
    flushPending("source_request_state", policy._id);
    flushPending("domain_request_state", policy.host);
    // The clear records the actual request-state change, not the source policy.
    const blockFields = (state) => state ? { block_id: state.block_id ?? null, block_reason: state.block_reason ?? null, retry_at: state.retry_at ?? null } : null;
    const sourceState = database.source_request_state.findOne({ _id: policy._id });
    const domainState = database.domain_request_state.findOne({ _id: policy.host });
    const before = { source: blockFields(sourceState), domain: blockFields(domainState) };
    const after = {
      source: { block_id: null, block_reason: null, retry_at: null, updated_at: now },
      domain: { block_id: null, block_reason: null, retry_at: null, updated_at: now },
    };
    const audit = makeAudit("clear_block", before, after);
    const clear = { $unset: { block_id: "", block_reason: "", retry_at: "", admission_request_id: "" }, $set: { updated_at: now, pending_audit: audit } };
    const sourceResult = database.source_request_state.updateOne(
      { _id: policy._id, block_id: decision.block_id, block_reason: { $exists: true }, retry_at: { $lte: now } }, clear);
    const domainResult = database.domain_request_state.updateOne(
      { _id: policy.host, block_id: decision.block_id, block_reason: { $exists: true }, retry_at: { $lte: now } }, clear);
    if (sourceResult.matchedCount + domainResult.matchedCount < 1) throw new Error("block cannot be cleared");
    flushPending("source_request_state", policy._id);
    flushPending("domain_request_state", policy.host);
  } else {
    // Flush a prior source audit before reading the saved policy, so the audit
    // before value is the saved policy without a stale pending entry.
    flushPending("catalog_sources", policy._id);
    const existing = database.catalog_sources.findOne({ _id: policy._id });
    const after = Object.assign({}, policy);
    policy.pending_audit = makeAudit("apply", existing, after);
    database.catalog_sources.replaceOne({ _id: policy._id }, policy, { upsert: true });
    flushPending("catalog_sources", policy._id);
  }
  print("catalog source: approved policy applied");
} catch (_) {
  print("catalog source: policy was not applied");
  quit(1);
}
