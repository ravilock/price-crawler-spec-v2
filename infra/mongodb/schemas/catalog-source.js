// Cap on a source's active offer limit. Configurable via MAX_ACTIVE_OFFER_LIMIT;
// defaults to 600 so it is not hard-capped in code.
const maxActiveOfferLimit = (() => {
  const raw = typeof process !== "undefined" && process.env ? process.env.MAX_ACTIVE_OFFER_LIMIT : "";
  const parsed = Number.parseInt(raw, 10);
  return Number.isInteger(parsed) && parsed >= 1 ? parsed : 600;
})();

// Source policy audit record. The same object is the `pending_audit` copy on a
// changed source or request-state document, so recovery inserts it unchanged.
const catalogPolicyAuditSchema = {
  bsonType: "object",
  required: ["_id", "actor", "action", "entity", "time", "before", "after", "approval_id"],
  additionalProperties: false,
  properties: {
    _id: { bsonType: "string", pattern: "^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$" },
    actor: { bsonType: "string", pattern: "\\S" },
    action: { enum: ["apply", "clear_block"] },
    entity: {
      bsonType: "object",
      required: ["type", "id"],
      additionalProperties: false,
      properties: { type: { enum: ["catalog_source"] }, id: { bsonType: "string", pattern: "\\S" } },
    },
    time: { bsonType: "date" },
    before: { bsonType: ["object", "null"] },
    after: { bsonType: "object" },
    approval_id: { bsonType: "string", pattern: "\\S" },
  },
};

const catalogSourceValidation = {
  validator: { $jsonSchema: {
    bsonType: "object",
    required: ["_id", "scope", "host", "store_name", "category", "allowed_paths", "allowed_query_parameters", "sample_urls", "data_use", "retention_days", "block_policy", "active", "minimum_interval_seconds", "active_offer_limit", "redirect_hosts", "adapter_version", "approval_id"],
    additionalProperties: false,
    properties: {
      _id: { bsonType: "string", pattern: "\\S" },
      scope: { enum: ["live", "test"] },
      host: { bsonType: "string", pattern: "^[a-z0-9.-]+$" },
      store_name: { bsonType: "string", pattern: "\\S" },
      category: { bsonType: "string", pattern: "\\S" },
      allowed_paths: { bsonType: "array", minItems: 1, items: { bsonType: "string", pattern: "^/" } },
      allowed_query_parameters: { bsonType: "array", items: { bsonType: "string", pattern: "\\S" } },
      sample_urls: { bsonType: "array", minItems: 1, items: { bsonType: "string", pattern: "^https?://" } },
      data_use: { bsonType: "string", pattern: "\\S" },
      retention_days: { bsonType: "int", minimum: 30 },
      block_policy: { bsonType: "string", pattern: "\\S" },
      active: { bsonType: "bool" },
      minimum_interval_seconds: { bsonType: "int", minimum: 10 },
      active_offer_limit: { bsonType: "int", minimum: 1, maximum: maxActiveOfferLimit },
      redirect_hosts: { bsonType: "array", items: { bsonType: "string", pattern: "^[a-z0-9.-]+$" } },
      adapter_version: { bsonType: "string", pattern: "\\S" },
      approval_id: { bsonType: "string", pattern: "\\S" },
      discovery_mode: { enum: ["category", "store_wide"] },
      entry_urls: { bsonType: "array", minItems: 1, items: { bsonType: "string", pattern: "^https?://" } },
      // One pending policy audit, flushed by the administrator recovery path.
      pending_audit: { ...catalogPolicyAuditSchema, bsonType: ["object", "null"] },
    },
    allOf: [
      { anyOf: [{ not: { required: ["discovery_mode"] } }, { required: ["entry_urls"] }] },
      { anyOf: [{ not: { required: ["entry_urls"] } }, { required: ["discovery_mode"] }] },
    ],
  } },
  validationLevel: "strict",
  validationAction: "error",
};

const sourceOfferCapacityValidation = {
  validator: { $jsonSchema: {
    bsonType: "object",
    required: ["_id", "active", "in_flight", "reservations", "updated_at"],
    additionalProperties: false,
    properties: {
      _id: { bsonType: "string", pattern: "\\S" },
      active: { bsonType: "int", minimum: 0 },
      in_flight: { bsonType: "int", minimum: 0 },
      reservations: {
        bsonType: "array",
        items: {
          bsonType: "object",
          required: ["token", "expires_at"],
          additionalProperties: false,
          properties: {
            token: { bsonType: "string", pattern: "^[A-Za-z0-9._:-]{1,128}$" },
            expires_at: { bsonType: "date" },
          },
        },
      },
      updated_at: { bsonType: "date" },
    },
  } },
  validationLevel: "strict",
  validationAction: "error",
};

const catalogPolicyAuditValidation = {
  validator: { $jsonSchema: catalogPolicyAuditSchema },
  validationLevel: "strict",
  validationAction: "error",
};

const sourceRequestStateValidation = {
  validator: { $jsonSchema: {
    bsonType: "object",
    required: ["_id", "next_start_at", "updated_at"],
    additionalProperties: false,
    properties: {
      _id: { bsonType: "string", pattern: "\\S" },
      next_start_at: { bsonType: "date" },
      lease_expires_at: { bsonType: "date" },
      last_start_at: { bsonType: "date" },
      admission_request_id: { bsonType: "string", pattern: "\\S" },
      block_id: { bsonType: "string", pattern: "\\S" },
      block_reason: { bsonType: "string", pattern: "\\S" },
      retry_at: { bsonType: "date" },
      updated_at: { bsonType: "date" },
      // One pending policy audit for a block clear, flushed by recovery.
      pending_audit: { ...catalogPolicyAuditSchema, bsonType: ["object", "null"] },
    },
  } },
  validationLevel: "strict",
  validationAction: "error",
};
