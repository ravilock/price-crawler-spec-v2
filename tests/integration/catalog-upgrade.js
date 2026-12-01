load("/opt/price-crawler/mongodb/bootstrap.js");
const d = authenticatedDatabase();
const action = process.env.CATALOG_UPGRADE_DATA;
const date = new Date("2024-01-01T00:00:00Z");
const product = ObjectId("660000000000000000000099");
const owners = [ObjectId("650000000000000000000097"), ObjectId("650000000000000000000098")];
const records = {
  user_profiles: owners.map((id, i) => ({ _id: id, keycloak_subject: "upgrade:owner-" + i, name: "Upgrade Owner", email: "upgrade" + i + "@example.com", created_at: date, updated_at: date })),
  product_identities: [{ _id: product, title_normalized: "upgrade product", variant: { description: "one" }, packaging: { description: "one", unit_count: NumberInt(1) }, created_at: date, updated_at: date }],
  monitorings: owners.map((owner, i) => ({ _id: ObjectId("67000000000000000000009" + (i + 7)), owner_id: owner, product_id: product, active: true, created_at: date, updated_at: date })),
};
for (const [name, documents] of Object.entries(records)) {
  for (const doc of documents) {
    if (action === "prepare") d[name].insertOne(doc);
    else if (action === "compare") {
      const saved = d[name].findOne({ _id: doc._id });
      if (EJSON.stringify(saved, { relaxed: false }) !== EJSON.stringify(doc, { relaxed: false })) throw new Error(name + " changed during upgrade");
    } else throw new Error("invalid upgrade data action");
  }
}
print("upgrade data " + action + " passed");
