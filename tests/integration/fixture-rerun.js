try {
  const base = "/opt/price-crawler/mongodb/";
  load(base + "bootstrap.js");
  load(base + "schemas/user-profile.js");
  load(base + "schemas/catalog-change-audit.js");
  load(base + "schemas/product-identity.js");
  load(base + "schemas/monitoring.js");
  load(base + "fixture-seed.js");
  const d = authenticatedDatabase(), now = new Date("2024-01-01T00:00:00Z");
  const owner = ObjectId(), product = ObjectId(), monitoring = ObjectId(), missing = ObjectId(), collision = ObjectId();
  const subject = "fixture:test:" + owner;
  const manifest = {
    user_profiles: [{ _id: owner, keycloak_subject: subject, name: "Test", email: "test@example.com", created_at: now, updated_at: now }],
    product_identities: [{ _id: product, title_normalized: "test", variant: { description: "Standard" }, packaging: { description: "One", unit_count: NumberInt(1) }, created_at: now, updated_at: now }],
    monitorings: [{ _id: monitoring, owner_id: owner, product_id: product, active: true, created_at: now, updated_at: now }],
  };
  const canonical = (x) => EJSON.stringify(x, { relaxed: false });
  const expectFailure = (label, fn, fragment) => {
    try { fn(); } catch (e) { if (!e.message.includes(fragment)) throw e; print("fixture test: " + label + " rejected (" + fragment + ")"); return; }
    throw new Error(label + " unexpectedly succeeded");
  };
  try {
    seedFixtures(d, manifest);
    d.user_profiles.updateOne({ _id: owner }, { $set: { name: "Changed", email: "changed@example.org" } });
    d.product_identities.updateOne({ _id: product }, { $set: { title_normalized: "changed title" } });
    d.monitorings.updateOne({ _id: monitoring }, { $set: { active: false } });
    const snapshot = () => canonical([d.user_profiles.findOne({ _id: owner }), d.product_identities.findOne({ _id: product }), d.monitorings.findOne({ _id: monitoring })]);
    const before = snapshot(); seedFixtures(d, manifest);
    if (snapshot() !== before) throw new Error("compatible edits or dates changed");
    print("fixture test: compatible edits and timestamps preserved");
    d.user_profiles.updateOne({ _id: owner }, { $set: { updated_at: new Date("2023-01-01") } });
    expectFailure("timestamp order", () => seedFixtures(d, manifest), "invalid timestamps");
    d.user_profiles.updateOne({ _id: owner }, { $set: { updated_at: now } });
    d.user_profiles.updateOne({ _id: owner }, { $set: { updated_at: "invalid" } }, { bypassDocumentValidation: true });
    expectFailure("invalid date type", () => seedFixtures(d, manifest), "invalid schema");
    d.user_profiles.updateOne({ _id: owner }, { $set: { updated_at: now } });
    d.user_profiles.updateOne({ _id: owner }, { $set: { name: 5 } }, { bypassDocumentValidation: true });
    expectFailure("invalid schema", () => seedFixtures(d, manifest), "invalid schema");
    d.user_profiles.updateOne({ _id: owner }, { $set: { name: "Changed" } });
    d.product_identities.updateOne({ _id: product }, { $set: { variant: { description: "Changed" } } });
    const extra = { ...manifest.user_profiles[0], _id: missing, keycloak_subject: subject + ":missing" };
    const expanded = { ...manifest, user_profiles: [...manifest.user_profiles, extra] };
    expectFailure("fixed field and preflight", () => seedFixtures(d, expanded), "incompatible variant");
    if (d.user_profiles.findOne({ _id: missing })) throw new Error("preflight inserted a record");
    d.product_identities.updateOne({ _id: product }, { $set: { variant: { description: "Standard" } } });
    d.monitorings.updateOne({ _id: monitoring }, { $set: { owner_id: collision } });
    expectFailure("fixed reference", () => seedFixtures(d, manifest), "incompatible owner_id");
    d.monitorings.updateOne({ _id: monitoring }, { $set: { owner_id: owner } });
    const broken = { ...manifest, monitorings: [{ ...manifest.monitorings[0], _id: missing, owner_id: collision }] };
    expectFailure("missing reference", () => seedFixtures(d, broken), "missing owner_id reference");
    d.user_profiles.deleteOne({ _id: owner });
    d.user_profiles.insertOne({ ...manifest.user_profiles[0], _id: collision });
    expectFailure("reserved subject", () => seedFixtures(d, manifest), "reserved unique key collision");
    d.user_profiles.deleteOne({ _id: collision });
    d.user_profiles.insertOne(manifest.user_profiles[0]);
    d.monitorings.deleteOne({ _id: monitoring });
    d.monitorings.insertOne({ ...manifest.monitorings[0], _id: collision });
    expectFailure("reserved monitoring pair", () => seedFixtures(d, manifest), "reserved unique key collision");
    print("fixture test: all compatibility cases passed");
  } finally {
    d.monitorings.deleteMany({ _id: { $in: [monitoring, missing, collision] } });
    d.user_profiles.deleteMany({ _id: { $in: [owner, missing, collision] } });
    d.product_identities.deleteOne({ _id: product });
  }
} catch (e) { print("fixture test: " + e.message); quit(1); }
