const collectionAttemptValidation = {
  validator: { $jsonSchema: {
    bsonType: "object",
    required: ["_id", "offer_id", "source_id", "actor_id", "started_at", "status"],
    additionalProperties: false,
    properties: {
      _id: { bsonType: "string", pattern: "^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$" },
      offer_id: { bsonType: "objectId" }, source_id: { bsonType: "string", pattern: "\\S" },
      actor_id: { bsonType: "objectId" }, started_at: { bsonType: "date" },
      status: { enum: ["processing", "published", "held", "failed", "interrupted"] },
      error_code: { bsonType: "string", pattern: "\\S" }, reason: { bsonType: "string", pattern: "\\S" }, retry_at: { bsonType: "date" },
      redirect_url: { bsonType: "string", pattern: "^https?://" },
      completed_at: { bsonType: "date" },
    },
  } }, validationLevel: "strict", validationAction: "error",
};

const priceObservationValidation = {
  validator: { $jsonSchema: {
    bsonType: "object",
    required: ["_id", "offer_id", "collected_at", "adapter_version", "identity_evidence", "stock_evidence", "availability"],
    additionalProperties: false,
    properties: {
      _id: { bsonType: "string", pattern: "^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$" },
      offer_id: { bsonType: "objectId" }, collected_at: { bsonType: "date" },
      adapter_version: { bsonType: "string", pattern: "\\S" },
      identity_evidence: {
        bsonType: "object", additionalProperties: false,
        properties: {
          gtin: { bsonType: "string", pattern: "^([0-9]{8}|[0-9]{12,14})$" },
          brand: { bsonType: "string", pattern: "\\S" }, model: { bsonType: "string", pattern: "\\S" },
          variant: { bsonType: "string", pattern: "\\S" }, packaging: { bsonType: "string", pattern: "\\S" },
          unit_count: { bsonType: "int", minimum: 1 },
          // Observed title and its folded key for literal search.
          title: { bsonType: "string", pattern: "\\S" },
          title_search: { bsonType: "string" },
        },
      },
      stock_evidence: {
        bsonType: "object", additionalProperties: false,
        properties: { signals: { bsonType: "array", items: { enum: ["available", "unavailable", "unknown"] } } },
      },
      availability: { enum: ["available", "unavailable", "unknown"] },
      price_cents: { bsonType: "long", minimum: NumberLong("1"), maximum: NumberLong("9007199254740991") },
      payment_condition: { bsonType: "string", pattern: "\\S" },
    },
    oneOf: [
      { properties: { availability: { enum: ["available"] } }, required: ["price_cents", "payment_condition"] },
      { properties: { availability: { enum: ["unavailable", "unknown"] } }, oneOf: [
        { required: ["price_cents", "payment_condition"] },
        { not: { anyOf: [{ required: ["price_cents"] }, { required: ["payment_condition"] }] } },
      ] },
    ],
  } }, validationLevel: "strict", validationAction: "error",
};
