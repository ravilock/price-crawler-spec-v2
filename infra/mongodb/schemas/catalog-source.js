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
      active_offer_limit: { bsonType: "int", minimum: 1, maximum: 100 },
      redirect_hosts: { bsonType: "array", items: { bsonType: "string", pattern: "^[a-z0-9.-]+$" } },
      adapter_version: { bsonType: "string", pattern: "\\S" },
      approval_id: { bsonType: "string", pattern: "\\S" },
    },
  } },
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
    },
  } },
  validationLevel: "strict",
  validationAction: "error",
};
