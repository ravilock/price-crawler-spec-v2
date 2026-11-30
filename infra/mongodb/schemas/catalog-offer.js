const catalogOfferValidation = {
  validator: { $jsonSchema: {
    bsonType: "object",
    required: ["_id", "source_id", "normalized_url", "active", "created_at", "updated_at"],
    additionalProperties: false,
    properties: {
      _id: { bsonType: "objectId" },
      source_id: { bsonType: "string", pattern: "\\S" },
      normalized_url: { bsonType: "string", pattern: "^https?://" },
      active: { bsonType: "bool" },
      created_at: { bsonType: "date" },
      updated_at: { bsonType: "date" },
      link: {
        bsonType: "object",
        required: ["product_id", "evidence_method", "evidence_reference", "actor_id", "verified_at", "variant", "packaging", "unit_count"],
        additionalProperties: false,
        properties: {
          product_id: { bsonType: "objectId" },
          evidence_method: { enum: ["gtin", "brand_model"] },
          evidence_reference: { bsonType: "string", pattern: "\\S" },
          actor_id: { bsonType: "objectId" },
          verified_at: { bsonType: "date" },
          variant: { bsonType: "string", pattern: "\\S" },
          packaging: { bsonType: "string", pattern: "\\S" },
          unit_count: { bsonType: "int", minimum: 1 },
          gtin: { bsonType: "string", pattern: "^([0-9]{8}|[0-9]{12,14})$" },
          brand: { bsonType: "string", pattern: "\\S" },
          model: { bsonType: "string", pattern: "\\S" },
        },
        oneOf: [
          { properties: { evidence_method: { enum: ["gtin"] } }, required: ["gtin"] },
          { properties: { evidence_method: { enum: ["brand_model"] } }, required: ["brand", "model"] },
        ],
      },
    },
  } },
  validationLevel: "strict",
  validationAction: "error",
};
