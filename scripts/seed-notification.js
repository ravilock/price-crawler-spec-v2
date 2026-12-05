// Create one visible, synthetic notification for a local presentation.
const database = db.getSiblingDB("price_crawler");
const email = process.env.FIXTURE_EMAIL;
const monitoringID = process.env.FIXTURE_MONITORING_ID;
if (!email || !email.trim()) throw new Error("An exact profile email is required.");

// Email is not unique in user_profiles. Never select an ambiguous owner.
const profiles = database.user_profiles.find({ email }).limit(2).toArray();
if (profiles.length !== 1) {
  throw new Error(profiles.length ? "Email matches multiple profiles." : "Profile not found. Sign in and create a monitoring first.");
}
const owner = profiles[0];
if (!monitoringID) {
  const records = database.monitorings.find({ owner_id: owner._id, deleting: { $ne: true } }).toArray();
  print("Profile: " + owner.email + " (" + owner._id + ")");
  if (!records.length) print("No monitorings found.");
  for (const record of records) {
    const product = database.product_identities.findOne({ _id: record.product_id });
    print("Monitoring: " + record._id + " | Product: " + (product?.display_title || product?.title_normalized || record.product_id) + " | Active: " + record.active);
  }
} else {
  if (!/^[0-9a-f]{24}$/i.test(monitoringID)) throw new Error("Invalid monitoring ID.");
  const monitoring = database.monitorings.findOne({ _id: ObjectId(monitoringID), owner_id: owner._id, deleting: { $ne: true } });
  if (!monitoring) throw new Error("Monitoring not found for this profile.");
  const rule = database.alert_rules.findOne({ monitoring_id: monitoring._id, owner_id: owner._id, product_id: monitoring.product_id, deleted_at: null });
  if (!rule) throw new Error("Create an alert rule for this monitoring first.");
  const offer = database.catalog_offers.findOne({ "link.product_id": monitoring.product_id });
  const offerID = offer?._id || ObjectId();
  const id = ObjectId();
  const now = new Date();
  const notification = {
    _id: id, rule_id: rule._id, monitoring_id: monitoring._id,
    owner_id: owner._id, product_id: monitoring.product_id, rule_type: rule.type,
    event_key: "presentation-fixture:" + id, status: "visible",
    cause_offer_id: offerID, tied_offer_ids: [offerID],
    best_price_cents: rule.target_price_cents || NumberLong(1990),
    occurred_at: now, created_at: now,
  };
  if (rule.type === "target_price") notification.target_price_cents = rule.target_price_cents;
  database.alert_notifications.insertOne(notification);
  print("Created synthetic unread notification: " + id);
  print("Monitoring: " + monitoring._id + " | Rule: " + rule._id);
  if (!offer) print("No linked offer found; the store label will be missing.");
  else print("Linked offer: " + offerID + " (the store name depends on its source).");
}
