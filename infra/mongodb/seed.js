// Preflight every fixture before performing insert-only writes.
try {
  const base = "/opt/price-crawler/mongodb/";
  load(base + "bootstrap.js");
  load(base + "schemas/user-profile.js");
  load(base + "schemas/product-identity.js");
  load(base + "schemas/monitoring.js");
  const d = authenticatedDatabase();
  const now = new Date();
  const id = (value) => ObjectId(value);
  const dates = { created_at: now, updated_at: now };
  const manifest = {
    user_profiles: [
      { _id: id("650000000000000000000001"), keycloak_subject: "fixture:owner-1", name: "Example Owner One", email: "owner1@example.com", ...dates },
      { _id: id("650000000000000000000002"), keycloak_subject: "fixture:owner-2", name: "Example Owner Two", email: "owner2@example.com", ...dates },
    ],
    product_identities: [
      { _id: id("660000000000000000000001"), title_normalized: "example coffee", brand: "Example", model: "Coffee", variant: { description: "Standard" }, packaging: { description: "One 500g package", unit_count: NumberInt(1) }, ...dates },
      { _id: id("660000000000000000000002"), title_normalized: "example tea", brand: "Example", model: "Tea", variant: { description: "Standard" }, packaging: { description: "One box", unit_count: NumberInt(1) }, ...dates },
    ],
    monitorings: [
      { _id: id("670000000000000000000001"), owner_id: id("650000000000000000000001"), product_id: id("660000000000000000000001"), active: true, ...dates },
      { _id: id("670000000000000000000002"), owner_id: id("650000000000000000000002"), product_id: id("660000000000000000000001"), active: true, ...dates },
    ],
  };
  const schemas = { user_profiles: userProfileSchema, product_identities: productIdentitySchema, monitorings: monitoringSchema };
  const fixed = { user_profiles: ["keycloak_subject"], product_identities: ["brand", "model", "gtin", "variant", "packaging"], monitorings: ["owner_id", "product_id"] };
  const canonical = (value) => EJSON.stringify(value, { relaxed: false });
  for (const [name, records] of Object.entries(manifest)) {
    const c = d.getCollection(name);
    if (!d.getCollectionInfos({ name }).length) throw new Error(name + ": missing collection; run init");
    for (const expected of records) {
      const current = c.findOne({ _id: expected._id });
      const label = name + "/" + expected._id.toString();
      if (current) {
        if (!c.findOne({ _id: expected._id, $jsonSchema: schemas[name] })) throw new Error(label + ": invalid schema");
        if (current.updated_at < current.created_at) throw new Error(label + ": invalid timestamps");
        for (const field of fixed[name]) {
          if (canonical(current[field]) !== canonical(expected[field])) throw new Error(label + ": incompatible " + field);
        }
        if (name === "user_profiles" && !/^[^@]+@(?:[a-z0-9-]+\.)*example\.(?:com|org|net)$/i.test(current.email)) throw new Error(label + ": email must use a reserved example domain");
        if (name === "product_identities" && current.title_normalized !== current.title_normalized.trim().replace(/\s+/g, " ").toLowerCase()) throw new Error(label + ": title is not normalized");
      }
      const key = name === "user_profiles" ? { keycloak_subject: expected.keycloak_subject } : name === "monitorings" ? { owner_id: expected.owner_id, product_id: expected.product_id } : null;
      if (key) {
        const collision = c.findOne(key);
        if (collision && !collision._id.equals(expected._id)) throw new Error(label + ": reserved unique key collision");
      }
    }
  }
  for (const [name, records] of Object.entries(manifest)) {
    for (const record of records) d.getCollection(name).updateOne({ _id: record._id }, { $setOnInsert: record }, { upsert: true });
    print("seed: " + name + " fixtures ready");
  }
} catch (error) {
  // Errors generated above contain only collection names, fixture IDs, and field names.
  const message = /^(user_profiles|product_identities|monitorings)[/:]/.test(error.message) ? error.message : "operation failed; fixture insertion may be incomplete and can be retried";
  print("seed: " + message);
  quit(1);
}
