const offerPublicationValidation = {
  validator: { $jsonSchema: {
    bsonType: "object",
    required: ["_id", "offer_id", "collected_at", "decided_at", "decision", "reason"],
    additionalProperties: false,
    properties: {
      _id: { bsonType: "string", pattern: "^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$" },
      offer_id: { bsonType: "objectId" }, collected_at: { bsonType: "date" },
      decided_at: { bsonType: "date" }, decision: { enum: ["published", "held"] },
      reason: { bsonType: "string", pattern: "\\S" },
    },
  } }, validationLevel: "strict", validationAction: "error",
};

const collectionEvidenceValidation = {
  validator: { $jsonSchema: {
    bsonType: "object",
    required: ["_id", "excerpt", "captured_at", "expires_at"],
    additionalProperties: false,
    properties: {
      _id: { bsonType: "string", pattern: "^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$" },
      excerpt: { bsonType: "string", maxLength: 4096 },
      captured_at: { bsonType: "date" }, expires_at: { bsonType: "date" },
    },
  }, $expr: { $eq: ["$expires_at", { $dateAdd: { startDate: "$captured_at", unit: "day", amount: 30 } }] } },
  validationLevel: "strict", validationAction: "error",
};
