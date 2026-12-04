const productIdentitySchema = {
  bsonType: "object",
  required: ["_id", "title_normalized", "variant", "packaging", "created_at", "updated_at"],
  additionalProperties: false,
  properties: {
    _id: { bsonType: "objectId", description: "Shared canonical product identity." },
    // Nonblank title; fixture writer trims, collapses whitespace and lowercases consistently. This does not establish identity matching.
    title_normalized: { bsonType: "string", pattern: "\\S" },
    brand: { bsonType: "string", pattern: "\\S", description: "Nonblank when known." },
    model: { bsonType: "string", pattern: "\\S", description: "Nonblank model/MPN when known." },
    // User-visible text. Absent values fall back to the identity value on read.
    display_title: { bsonType: "string", pattern: "\\S" },
    display_variant: { bsonType: "string", pattern: "\\S" },
    display_packaging: { bsonType: "string", pattern: "\\S" },
    // Folded keys for literal search: case and accents removed. Query uses the same fold.
    search: {
      bsonType: "object",
      additionalProperties: false,
      properties: {
        title: { bsonType: "string" },
        brand: { bsonType: "string" },
        model: { bsonType: "string" },
      },
    },
    // One pending change audit, flushed by recovery. Mirrors catalog_change_audit.
    pending_audit: catalogPendingAuditSchema,
    // Preserve leading zeros; digits only with length 8, 12, 13 or 14 when supplied. Checksum/semantic identity verification belongs to catalogue/matching work, not this structural rule.
    gtin: { bsonType: "string", pattern: "^(?:[0-9]{8}|[0-9]{12,14})$" },
    // Required nonblank `description` string describing the specific variant, including an explicit standard variant when applicable.
    variant: {
      bsonType: "object",
      required: ["description"],
      additionalProperties: false,
      properties: { description: { bsonType: "string", pattern: "\\S" } },
    },
    // Required nonblank `description` string and BSON int `unit_count` ≥1. Description identifies relevant content/presentation; unit count alone is not package equivalence.
    packaging: {
      bsonType: "object",
      required: ["description", "unit_count"],
      additionalProperties: false,
      properties: {
        description: { bsonType: "string", pattern: "\\S" },
        unit_count: { bsonType: "int", minimum: 1 },
      },
    },
    created_at: { bsonType: "date", description: "Creation time." },
    updated_at: { bsonType: "date", description: "Last modification time." },
  },
};

const productIdentityValidation = {
  validator: { $jsonSchema: productIdentitySchema },
  validationLevel: "strict",
  validationAction: "error",
};
