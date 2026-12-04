// Insert-only catalog change audit. One record per accepted catalog mutation.
// The application role may insert a record; only the administrator reads it.
//
// A changed product or offer keeps the same object as `pending_audit` until
// recovery inserts it here. The audit `_id` is the stable event ID. Recovery
// inserts the saved object unchanged, so a retry cannot duplicate the record.

const catalogAuditUUIDPattern = "^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$";
const catalogAuditActionEnum = ["product_create", "offer_create", "offer_link", "offer_reactivate", "display_correct"];
const catalogAuditEntityTypeEnum = ["product_identity", "catalog_offer"];

const catalogChangeAuditSchema = {
  bsonType: "object",
  required: ["_id", "actor", "action", "entity_type", "entity_id", "time", "before", "after"],
  additionalProperties: false,
  properties: {
    _id: { bsonType: "string", pattern: catalogAuditUUIDPattern },
    actor: { bsonType: "string", pattern: "\\S" },
    action: { enum: catalogAuditActionEnum },
    entity_type: { enum: catalogAuditEntityTypeEnum },
    entity_id: { bsonType: "string", pattern: "\\S" },
    time: { bsonType: "date" },
    before: { bsonType: ["object", "null"] },
    after: { bsonType: "object" },
  },
};

// The pending copy on the changed document equals its audit record.
const catalogPendingAuditSchema = { ...catalogChangeAuditSchema, bsonType: ["object", "null"] };

const catalogChangeAuditValidation = {
  validator: { $jsonSchema: catalogChangeAuditSchema },
  validationLevel: "strict",
  validationAction: "error",
};
