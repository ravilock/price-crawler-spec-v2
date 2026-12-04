load("/opt/price-crawler/mongodb/bootstrap.js");
const d = authenticatedDatabase();
const action = process.env.CATALOG_UPGRADE_ACTION;
const resource = { db: d.getName(), collection: "catalog_sources" };
if (action === "add-index") {
  d.catalog_offers.createIndex({ created_at: 1 }, { name: "unexpected_index" });
} else if (action === "drop-index") {
  d.catalog_offers.dropIndex("unexpected_index");
} else if (action === "add-privilege") {
  d.grantPrivilegesToRole("price_crawler_application", [{ resource, actions: ["update"] }]);
} else if (action === "drop-privilege") {
  d.revokePrivilegesFromRole("price_crawler_application", [{ resource, actions: ["update"] }]);
} else if (action === "role-snapshot") {
  const role = d.getRole("price_crawler_application", { showPrivileges: true });
  print(EJSON.stringify({ roles: role.roles, privileges: role.privileges }, { relaxed: false }));
} else if (action === "audit-count") {
  // A stable count proves that a repeat init or seed added no audit record.
  print(String(d.catalog_change_audit.countDocuments({})));
} else if (action === "index-snapshot") {
  const snapshot = {};
  for (const name of ["catalog_change_audit", "product_identities", "catalog_offers", "price_observations", "catalog_jobs"]) {
    snapshot[name] = d.getCollection(name).getIndexes().map((index) => index.name).sort();
  }
  print(EJSON.stringify(snapshot, { relaxed: false }));
} else {
  throw new Error("invalid upgrade test action");
}
