// Local stable identity; built-in unique index.
const userProfileSchema = {
  bsonType: "object",
  required: ["_id", "keycloak_subject", "name", "email", "created_at", "updated_at"],
  additionalProperties: false,
  properties: {
    _id: { bsonType: "objectId" },
    // Nonblank, case-sensitive external subject; unique.
    keycloak_subject: { bsonType: "string", pattern: "\\S" },
    // Nonblank display name.
    name: { bsonType: "string", pattern: "\\S" },
    // Nonblank contact value; no unique index or email-verification claim.
    email: { bsonType: "string", pattern: "\\S" },
    created_at: { bsonType: "date", description: "Initial creation time." },
    updated_at: { bsonType: "date", description: "Last modification time." },
  },
};

const userProfileValidation = {
  validator: { $jsonSchema: userProfileSchema },
  validationLevel: "strict",
  validationAction: "error",
};
