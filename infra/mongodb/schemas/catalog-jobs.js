const uuidPattern = "^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$";
const discoveryScheduleValidation = {
  validator: { $jsonSchema: {
    bsonType: "object", required: ["_id", "next_due_at"], additionalProperties: false,
    properties: { _id: { bsonType: "string", pattern: "\\S" }, next_due_at: { bsonType: "date" },
      approval_id: { bsonType: "string", pattern: "\\S" }, updated_at: { bsonType: "date" } },
  } }, validationLevel: "strict", validationAction: "error",
};
const catalogJobValidation = {
  validator: { $jsonSchema: {
    bsonType: "object", required: ["_id", "operation", "target", "open", "due_at", "origins", "dispatch_state", "attempt_count"], additionalProperties: false,
    properties: {
      _id: { bsonType: "string", pattern: uuidPattern },
      operation: { enum: ["discovery", "offer.collection"] },
      target: { bsonType: "string", pattern: "\\S" }, open: { bsonType: "bool" },
      due_at: { bsonType: "date" }, origins: { bsonType: "array", minItems: 1, items: { bsonType: "string", pattern: "\\S" } },
      dispatch_state: { enum: ["pending", "sending", "sent"] },
      dispatch_token: { bsonType: "string", pattern: "\\S" }, dispatch_lease_expires_at: { bsonType: "date" },
      claim_token: { bsonType: "string", pattern: "\\S" }, lease_expires_at: { bsonType: "date" },
      started_at: { bsonType: "date" },
      // Stable list order time. Set on insert and kept on retry; optional for retained jobs.
      listed_at: { bsonType: "date" },
      attempt_count: { bsonType: "int", minimum: 0 }, retry_at: { bsonType: "date" },
      request_count: { bsonType: "int", minimum: 0 },
      outcome: { bsonType: "string", pattern: "\\S" }, reason: { bsonType: "string", pattern: "\\S" },
      redirect_url: { bsonType: "string", pattern: "^https?://" }, collected_at: { bsonType: "date" },
      approval_id: { bsonType: "string", pattern: "\\S" },
      discovery_mode: { enum: ["category", "store_wide"] },
      discovery_counts: {
        bsonType: "object", required: ["new", "duplicate", "denied"], additionalProperties: false,
        properties: { new: { bsonType: "int", minimum: 0 }, duplicate: { bsonType: "int", minimum: 0 }, denied: { bsonType: "int", minimum: 0 } },
      },
    },
    oneOf: [
      { properties: { operation: { enum: ["discovery"] } } },
      { properties: { operation: { enum: ["offer.collection"] }, target: { pattern: "^[0-9a-f]{24}$" } } },
    ],
  } }, validationLevel: "strict", validationAction: "error",
};
const catalogRequestKeyValidation = {
  validator: { $jsonSchema: {
    bsonType: "object", required: ["_id", "operation", "target", "job_id"], additionalProperties: false,
    properties: { _id: { bsonType: "string", pattern: uuidPattern }, operation: { enum: ["discovery", "offer.collection"] },
      target: { bsonType: "string", pattern: "\\S" }, job_id: { bsonType: "string", pattern: uuidPattern } },
    oneOf: [
      { properties: { operation: { enum: ["discovery"] } } },
      { properties: { operation: { enum: ["offer.collection"] }, target: { pattern: "^[0-9a-f]{24}$" } } },
    ],
  } }, validationLevel: "strict", validationAction: "error",
};
