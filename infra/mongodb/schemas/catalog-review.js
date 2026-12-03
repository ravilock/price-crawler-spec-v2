// Identity and anomaly reviews. One record holds the observations of one
// review; a final manual decision updates it in place and is immutable after.
const reviewUUIDPattern = "^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$";
const observedIdentityValidation = {
  bsonType: "object",
  additionalProperties: false,
  properties: {
    gtin: { bsonType: "string", pattern: "^([0-9]{8}|[0-9]{12,14})$" },
    brand: { bsonType: "string", pattern: "\\S" },
    model: { bsonType: "string", pattern: "\\S" },
    variant: { bsonType: "string", pattern: "\\S" },
    packaging: { bsonType: "string", pattern: "\\S" },
    unit_count: { bsonType: "int", minimum: 1 },
  },
};
const catalogReviewValidation = {
  validator: { $jsonSchema: {
    bsonType: "object",
    required: ["_id", "kind", "offer_id", "observation_id", "status", "reason", "created_at"],
    additionalProperties: false,
    properties: {
      _id: { bsonType: "string", pattern: reviewUUIDPattern },
      kind: { enum: ["identity", "anomaly"] },
      offer_id: { bsonType: "objectId" },
      observation_id: { bsonType: "string", pattern: reviewUUIDPattern },
      product_id: { bsonType: "objectId" },
      status: { enum: ["pending", "approved", "rejected"] },
      reason: { bsonType: "string", pattern: "\\S" },
      actor: { bsonType: "string", pattern: "\\S" },
      collected_at: { bsonType: "date" },
      created_at: { bsonType: "date" },
      decided_at: { bsonType: "date" },
      evidence_method: { enum: ["gtin", "brand_model"] },
      evidence_reference: { bsonType: "string", pattern: "\\S" },
      observed: observedIdentityValidation,
      publication_effect: { enum: ["current", "history_only", "none"] },
      pending: {
        bsonType: "object",
        required: ["reason"],
        additionalProperties: false,
        properties: {
          reason: { bsonType: "string", pattern: "\\S" },
          product_id: { bsonType: "objectId" },
          collected_at: { bsonType: "date" },
        },
      },
    },
    allOf: [
      { anyOf: [
        { not: { properties: { status: { enum: ["approved", "rejected"] } }, required: ["status"] } },
        { required: ["actor", "decided_at"] },
      ] },
      { anyOf: [
        { not: { properties: { kind: { enum: ["identity"] }, status: { enum: ["approved"] } }, required: ["kind", "status"] } },
        { required: ["product_id", "evidence_method", "evidence_reference"] },
      ] },
    ],
  } },
  validationLevel: "strict",
  validationAction: "error",
};

const catalogReviewAuditValidation = {
  validator: { $jsonSchema: {
    bsonType: "object",
    required: ["_id", "actor", "action", "entity", "time", "before", "after"],
    additionalProperties: false,
    properties: {
      _id: { bsonType: "string", pattern: reviewUUIDPattern },
      actor: { bsonType: "string", pattern: "\\S" },
      action: { enum: ["decide"] },
      entity: {
        bsonType: "object",
        required: ["type", "id"],
        additionalProperties: false,
        properties: { type: { enum: ["catalog_review"] }, id: { bsonType: "string", pattern: "\\S" } },
      },
      time: { bsonType: "date" },
      before: { bsonType: ["object", "null"] },
      after: { bsonType: "object" },
    },
  } },
  validationLevel: "strict",
  validationAction: "error",
};
