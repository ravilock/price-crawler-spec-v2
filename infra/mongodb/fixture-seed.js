// Shared fixture preflight and insert-only implementation.
function seedFixtures(d, manifest, options) {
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
  for (const record of manifest.monitorings) {
    for (const [collection, field] of [["user_profiles", "owner_id"], ["product_identities", "product_id"]]) {
      if (!manifest[collection].some((item) => item._id.equals(record[field])) && !d.getCollection(collection).findOne({ _id: record[field] })) {
        throw new Error("monitorings/" + record._id.toString() + ": missing " + field + " reference");
      }
    }
  }
  for (const [name, records] of Object.entries(manifest)) {
    for (const record of records) d.getCollection(name).updateOne({ _id: record._id }, { $setOnInsert: record }, { upsert: true });
    print("seed: " + name + " fixtures ready");
  }
  const backfill = backfillCatalogData(d, options);
  if (backfill.jobs + backfill.search + backfill.display + backfill.manifest > 0) {
    print("seed: catalog backfill " + JSON.stringify(backfill));
  }
}
