try {
  const base = "/opt/price-crawler/mongodb/";
  load(base + "bootstrap.js");
  load(base + "schemas/user-profile.js");
  load(base + "schemas/product-identity.js");
  load(base + "schemas/monitoring.js");
  load(base + "indexes.js");
  const d = authenticatedDatabase();
  const definitions = { user_profiles: userProfileValidation, product_identities: productIdentityValidation, monitorings: monitoringValidation };
  const canonical = (value) => EJSON.stringify(value, { relaxed: false });
  for (const [name, expected] of Object.entries(definitions)) {
    const info = d.getCollectionInfos({ name });
    if (info.length !== 1 || canonical(info[0].options.validator) !== canonical(expected.validator) || info[0].options.validationLevel !== "strict" || info[0].options.validationAction !== "error") throw new Error(name + ": validator mismatch");
    const indexes = d.getCollection(name).getIndexes();
    if (indexes.some((index) => index.expireAfterSeconds !== undefined)) throw new Error(name + ": unexpected TTL index");
    for (const index of indexSpecifications[name]) {
      const actual = indexes.find((item) => item.name === index.options.name);
      if (!actual || canonical(actual.key) !== canonical(index.key) || Boolean(actual.unique) !== Boolean(index.options.unique) || actual.partialFilterExpression || actual.sparse || actual.hidden || actual.collation) throw new Error(name + ": index mismatch");
    }
    print("verify: " + name + " validator and indexes OK: " + indexes.map((index) => index.name).join(", "));
  }
  for (const number of ["1", "2"]) {
    const profile = d.user_profiles.findOne({ _id: ObjectId("65000000000000000000000" + number) });
    const product = d.product_identities.findOne({ _id: ObjectId("66000000000000000000000" + number) });
    const monitoring = d.monitorings.findOne({ _id: ObjectId("67000000000000000000000" + number) });
    if (!profile || !product || !monitoring || !d.user_profiles.findOne({ _id: monitoring.owner_id }) || !d.product_identities.findOne({ _id: monitoring.product_id })) throw new Error("fixture inventory or references incomplete");
  }
  const now = new Date(), ownerId = ObjectId(), productId = ObjectId(), monitoringId = ObjectId();
  try {
    d.user_profiles.insertOne({ _id: ownerId, keycloak_subject: "fixture:verify:" + ownerId, name: "Verification", email: "verify@example.com", created_at: now, updated_at: now });
    d.product_identities.insertOne({ _id: productId, title_normalized: "verification", variant: { description: "Standard" }, packaging: { description: "One", unit_count: NumberInt(1) }, created_at: now, updated_at: now });
    d.monitorings.insertOne({ _id: monitoringId, owner_id: ownerId, product_id: productId, active: true, created_at: now, updated_at: now });
    print("verify: valid writes, optional identifiers, and fixture references OK");
  } finally {
    d.monitorings.deleteOne({ _id: monitoringId });
    d.user_profiles.deleteOne({ _id: ownerId });
    d.product_identities.deleteOne({ _id: productId });
  }
} catch (error) { print("verify: " + (/^[a-z_]+: (validator|index|unexpected)/.test(error.message) ? error.message : "verification failed; inspect setup and fixtures")); quit(1); }
