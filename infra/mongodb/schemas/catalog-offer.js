// One pending change audit on a changed offer. Mirrors catalog_change_audit,
// so recovery inserts the saved object unchanged. Defined locally to keep this
// schema file self-contained.
const offerPendingAuditSchema = {
  bsonType: ["object", "null"],
  required: ["_id", "actor", "action", "entity_type", "entity_id", "time", "before", "after"],
  additionalProperties: false,
  properties: {
    _id: { bsonType: "string", pattern: "^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$" },
    actor: { bsonType: "string", pattern: "\\S" },
    action: { enum: ["product_create", "offer_create", "offer_link", "offer_reactivate", "display_correct"] },
    entity_type: { enum: ["product_identity", "catalog_offer"] },
    entity_id: { bsonType: "string", pattern: "\\S" },
    time: { bsonType: "date" },
    before: { bsonType: ["object", "null"] },
    after: { bsonType: "object" },
  },
};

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
      next_due_at: { bsonType: "date" },
      paused: { bsonType: "bool" },
      failed_cycles: { bsonType: "int", minimum: 0 },
      last_failed_cycle: { bsonType: "string", pattern: "^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$" },
      pause_reason: { bsonType: "string", pattern: "\\S" },
      last_reactivation_reason: { bsonType: "string", pattern: "\\S" },
      reactivated_at: { bsonType: "date" },
      created_at: { bsonType: "date" },
      updated_at: { bsonType: "date" },
      // One pending change audit, flushed by recovery. Mirrors catalog_change_audit.
      pending_audit: offerPendingAuditSchema,
      image: {
        bsonType: "object",
        required: ["source_url", "content_type", "data_base64", "fetched_at"],
        additionalProperties: false,
        properties: {
          source_url: { bsonType: "string", pattern: "^https?://" },
          content_type: { enum: ["image/jpeg", "image/png", "image/webp"] },
          data_base64: { bsonType: "string", pattern: "\\S" },
          fetched_at: { bsonType: "date" },
        },
      },
      link: {
        bsonType: "object",
        required: ["product_id", "evidence_method", "evidence_reference", "actor_id", "verified_at"],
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
