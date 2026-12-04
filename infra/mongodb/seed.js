// Preflight every fixture before performing insert-only writes.
try {
  const base = "/opt/price-crawler/mongodb/";
  load(base + "bootstrap.js");
  load(base + "schemas/user-profile.js");
  load(base + "schemas/catalog-change-audit.js");
  load(base + "schemas/product-identity.js");
  load(base + "schemas/monitoring.js");
  load(base + "fixture-seed.js");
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
  seedFixtures(d, manifest, { manifest: readCatalogManifest({}) });
} catch (error) {
  // Errors generated above contain only collection names, fixture IDs, and field names.
  const message = /^(user_profiles|product_identities|monitorings)[/:]/.test(error.message) ? error.message : "operation failed; fixture insertion may be incomplete and can be retried";
  print("seed: " + message);
  quit(1);
}
