const monitoringSchema = {
  bsonType: "object",
  required: ["_id", "owner_id", "product_id", "active", "created_at", "updated_at"],
  additionalProperties: false,
  properties: {
    _id: { bsonType: "objectId", description: "Monitoring identity." },
    owner_id: { bsonType: "objectId", description: "Reference to exactly one user_profiles._id." },
    product_id: { bsonType: "objectId", description: "Reference to exactly one product_identities._id." },
    active: { bsonType: "bool", description: "Explicit true/false; strings and numbers rejected." },
    period_started_at: { bsonType: "date", description: "Start of the current evaluation period." },
    lifecycle_version: { bsonType: "long", description: "Monotonic lifecycle fence version." },
    deleting: { bsonType: "bool", description: "True while deletion recovery is in progress." },
    committed_notification_ids: {
      bsonType: "array",
      items: { bsonType: "objectId" },
      description: "Notification IDs committed but not yet visible.",
    },
    created_at: { bsonType: "date", description: "Creation time." },
    updated_at: { bsonType: "date", description: "Last modification time." },
  },
};

const monitoringValidation = {
  validator: { $jsonSchema: monitoringSchema },
  validationLevel: "strict",
  validationAction: "error",
};
