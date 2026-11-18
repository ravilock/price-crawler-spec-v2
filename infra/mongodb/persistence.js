// Snapshot content is transferred via standard streams; no host paths enter mongosh.
try {
  load("/opt/price-crawler/mongodb/bootstrap.js");
  const d = authenticatedDatabase();
  const fs = require("fs");
  const mode = process.env.PERSISTENCE_MODE;
  const canonical = (v) => EJSON.stringify(v, { relaxed: false });
  const fixtures = () => ({
    profiles: d.user_profiles.find({ _id: { $in: [ObjectId("650000000000000000000001"), ObjectId("650000000000000000000002")] } }).sort({ _id: 1 }).toArray(),
    products: d.product_identities.find({ _id: { $in: [ObjectId("660000000000000000000001"), ObjectId("660000000000000000000002")] } }).sort({ _id: 1 }).toArray(),
    monitorings: d.monitorings.find({ _id: { $in: [ObjectId("670000000000000000000001"), ObjectId("670000000000000000000002")] } }).sort({ _id: 1 }).toArray(),
  });
  if (mode === "snapshot") {
    const product = d.product_identities.findOne({ _id: ObjectId("660000000000000000000001") });
    if (!product) throw new Error("seeded product missing");
    const now = new Date();
    const owner = { _id: ObjectId(), keycloak_subject: "fixture:witness:" + ObjectId().toString(), name: "Persistence witness", email: "witness@example.com", created_at: now, updated_at: now };
    const monitoring = { _id: ObjectId(), owner_id: owner._id, product_id: product._id, active: true, created_at: now, updated_at: now };
    d.user_profiles.insertOne(owner);
    d.monitorings.insertOne(monitoring);
    print(canonical({ owner, monitoring, product, fixtures: fixtures() }));
  } else if (mode === "assert") {
    const expected = EJSON.parse(fs.readFileSync(0, "utf8"), { relaxed: false });
    const owner = d.user_profiles.findOne({ _id: expected.owner._id });
    const monitoring = d.monitorings.findOne({ _id: expected.monitoring._id });
    const product = d.product_identities.findOne({ _id: expected.product._id });
    if (!owner || !monitoring || !product || canonical({ owner, monitoring, product, fixtures: fixtures() }) !== canonical(expected)) throw new Error("witness missing or changed");
    print("snapshot: witness unchanged");
  } else throw new Error("unsupported mode");
} catch (_) { print("snapshot: operation failed or witness missing or changed"); quit(1); }
