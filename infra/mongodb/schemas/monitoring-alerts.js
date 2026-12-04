// Sprint 6 alert rules, notifications, publication events, groups, and audit.
// Keep every record strict so missing lifecycle fields fail at write time.
const alertUUIDPattern = "^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$";
const priceCentsSchema = { bsonType: "long", minimum: NumberLong("1") };
const nullablePriceCentsSchema = { bsonType: ["long", "null"], minimum: NumberLong("1") };
const nullableDateSchema = { bsonType: ["date", "null"] };
const auditActionEnum = ["rule_create", "rule_delete", "group_create", "group_rename", "group_delete", "group_item_add", "group_item_remove"];
const auditEntityTypeEnum = ["alert_rule", "interest_group", "interest_group_item"];

// groupNamePattern matches one trimmed group name. The boundary class lists the
// code points Go's strings.TrimSpace removes: ASCII space, \t, \n, \v, \f, \r,
// U+0085, U+00A0, U+1680, U+2000 to U+200A, U+2028, U+2029, U+202F, U+205F,
// and U+3000. The inner class rejects CR, LF, U+2028, and U+2029 anywhere.
const groupNameBoundary = "[^\\s\\x{0085}\\x{00A0}\\x{1680}\\x{2000}-\\x{200A}\\x{2028}\\x{2029}\\x{202F}\\x{205F}\\x{3000}]";
const groupNameInner = "[^\\r\\n\\x{2028}\\x{2029}]";
// \z is the absolute end. A plain $ would accept a name with a final line feed.
const groupNamePattern = "^" + groupNameBoundary + "(" + groupNameInner + "*" + groupNameBoundary + ")?\\z";

const pendingAuditSchema = {
  bsonType: "object",
  required: ["event_key", "action", "actor_id", "entity_id", "entity_type", "time"],
  additionalProperties: false,
  properties: {
    event_key: { bsonType: "string", pattern: "\\S" },
    action: { enum: auditActionEnum },
    actor_id: { bsonType: "objectId" },
    entity_id: { bsonType: "objectId" },
    entity_type: { enum: auditEntityTypeEnum },
    time: { bsonType: "date" },
    before: { bsonType: ["object", "null"] },
    after: { bsonType: "object" },
  },
};

// Keep the full notification payload so recovery can rebuild the staging record.
const pendingNotificationSchema = {
  bsonType: "object",
  required: [
    "event_key", "notification_id", "staged_lifecycle_version", "rule_committed",
    "occurred_at", "best_price_cents", "cause_offer_id", "tied_offer_ids",
  ],
  additionalProperties: false,
  properties: {
    event_key: { bsonType: "string", pattern: "\\S" },
    notification_id: { bsonType: "objectId" },
    staged_lifecycle_version: { bsonType: "long" },
    rule_committed: { bsonType: "bool" },
    observation_id: { bsonType: "string", pattern: alertUUIDPattern },
    occurred_at: { bsonType: "date" },
    best_price_cents: priceCentsSchema,
    target_price_cents: nullablePriceCentsSchema,
    previous_price_cents: nullablePriceCentsSchema,
    cause_offer_id: { bsonType: "objectId" },
    tied_offer_ids: { bsonType: "array", minItems: 1, items: { bsonType: "objectId" } },
  },
};

const alertRuleValidation = {
  validator: { $jsonSchema: {
    bsonType: "object",
    required: [
      "_id", "monitoring_id", "owner_id", "product_id", "type", "armed",
      "monitoring_active", "lifecycle_version", "initial_eval_pending",
      "period_started_at", "created_at", "updated_at",
    ],
    additionalProperties: false,
    properties: {
      _id: { bsonType: "objectId" },
      monitoring_id: { bsonType: "objectId" },
      owner_id: { bsonType: "objectId" },
      product_id: { bsonType: "objectId" },
      type: { enum: ["target_price", "any_drop"] },
      target_price_cents: priceCentsSchema,
      armed: { bsonType: "bool" },
      monitoring_active: { bsonType: "bool" },
      lifecycle_version: { bsonType: "long" },
      initial_eval_pending: { bsonType: "bool" },
      deleted_at: nullableDateSchema,
      last_effective_at: nullableDateSchema,
      last_collected_at: nullableDateSchema,
      last_event_id: { bsonType: "string" },
      reference_price_cents: nullablePriceCentsSchema,
      reference_at: nullableDateSchema,
      eligible_until: nullableDateSchema,
      last_notified_at: nullableDateSchema,
      pending_notification: { ...pendingNotificationSchema, bsonType: ["object", "null"] },
      pending_audits: { bsonType: "array", items: pendingAuditSchema },
      period_started_at: { bsonType: "date" },
      created_at: { bsonType: "date" },
      updated_at: { bsonType: "date" },
    },
    oneOf: [
      { properties: { type: { enum: ["target_price"] } }, required: ["target_price_cents"] },
      { properties: { type: { enum: ["any_drop"] } }, not: { required: ["target_price_cents"] } },
    ],
  } },
  validationLevel: "strict",
  validationAction: "error",
};

const alertNotificationValidation = {
  validator: { $jsonSchema: {
    bsonType: "object",
    required: [
      "_id", "rule_id", "monitoring_id", "owner_id", "product_id", "rule_type",
      "event_key", "status", "cause_offer_id", "tied_offer_ids",
      "best_price_cents", "occurred_at", "created_at",
    ],
    additionalProperties: false,
    properties: {
      _id: { bsonType: "objectId" },
      rule_id: { bsonType: "objectId" },
      monitoring_id: { bsonType: "objectId" },
      owner_id: { bsonType: "objectId" },
      product_id: { bsonType: "objectId" },
      rule_type: { enum: ["target_price", "any_drop"] },
      event_key: { bsonType: "string", pattern: "\\S" },
      observation_id: { bsonType: "string", pattern: alertUUIDPattern },
      status: { enum: ["staging", "visible"] },
      cause_offer_id: { bsonType: "objectId" },
      tied_offer_ids: { bsonType: "array", minItems: 1, items: { bsonType: "objectId" } },
      best_price_cents: priceCentsSchema,
      target_price_cents: nullablePriceCentsSchema,
      previous_price_cents: nullablePriceCentsSchema,
      occurred_at: { bsonType: "date" },
      read_at: nullableDateSchema,
      created_at: { bsonType: "date" },
    },
  } },
  validationLevel: "strict",
  validationAction: "error",
};

const alertPublicationEventValidation = {
  validator: { $jsonSchema: {
    bsonType: "object",
    required: [
      "_id", "offer_id", "product_id", "collected_at", "visible_at",
      "effective_at", "status", "dispatch_state", "created_at", "updated_at",
    ],
    additionalProperties: false,
    properties: {
      _id: { bsonType: "string", pattern: alertUUIDPattern },
      offer_id: { bsonType: "objectId" },
      product_id: { bsonType: "objectId" },
      collected_at: { bsonType: "date" },
      visible_at: { bsonType: "date" },
      effective_at: { bsonType: "date" },
      status: { enum: ["pending", "processing", "completed"] },
      dispatch_state: { enum: ["pending", "claiming", "sent"] },
      dispatch_claim_token: { bsonType: "string", pattern: "\\S" },
      dispatch_lease_expires_at: { bsonType: "date" },
      claim_token: { bsonType: "string", pattern: "\\S" },
      lease_expires_at: { bsonType: "date" },
      created_at: { bsonType: "date" },
      updated_at: { bsonType: "date" },
      completed_at: { bsonType: "date" },
    },
  } },
  validationLevel: "strict",
  validationAction: "error",
};

const interestGroupValidation = {
  validator: { $jsonSchema: {
    bsonType: "object",
    required: ["_id", "owner_id", "name", "created_at", "updated_at"],
    additionalProperties: false,
    properties: {
      _id: { bsonType: "objectId" },
      owner_id: { bsonType: "objectId" },
      // The API trims the name with strings.TrimSpace before it writes. The
      // schema rejects the same boundary characters, so a name without a
      // service trim cannot store leading or trailing whitespace. The inner
      // class rejects CR, LF, U+2028, and U+2029 anywhere in the name.
      name: { bsonType: "string", minLength: 1, maxLength: 100, pattern: groupNamePattern },
      deleted_at: nullableDateSchema,
      pending_audits: { bsonType: "array", items: pendingAuditSchema },
      created_at: { bsonType: "date" },
      updated_at: { bsonType: "date" },
    },
  } },
  validationLevel: "strict",
  validationAction: "error",
};

const interestGroupItemValidation = {
  validator: { $jsonSchema: {
    bsonType: "object",
    required: ["_id", "group_id", "owner_id", "product_id", "created_at"],
    additionalProperties: false,
    properties: {
      _id: { bsonType: "objectId" },
      group_id: { bsonType: "objectId" },
      owner_id: { bsonType: "objectId" },
      product_id: { bsonType: "objectId" },
      deleted_at: nullableDateSchema,
      pending_audits: { bsonType: "array", items: pendingAuditSchema },
      created_at: { bsonType: "date" },
    },
  } },
  validationLevel: "strict",
  validationAction: "error",
};

const monitoringAuditValidation = {
  validator: { $jsonSchema: {
    bsonType: "object",
    required: ["_id", "event_key", "actor_id", "action", "entity_id", "entity_type", "time"],
    additionalProperties: false,
    properties: {
      _id: { bsonType: "objectId" },
      event_key: { bsonType: "string", pattern: "\\S" },
      actor_id: { bsonType: "objectId" },
      action: { enum: auditActionEnum },
      entity_id: { bsonType: "objectId" },
      entity_type: { enum: auditEntityTypeEnum },
      time: { bsonType: "date" },
      before: { bsonType: ["object", "null"] },
      after: { bsonType: "object" },
    },
  } },
  validationLevel: "strict",
  validationAction: "error",
};
