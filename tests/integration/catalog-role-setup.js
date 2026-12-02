load("/opt/price-crawler/mongodb/bootstrap.js");
const d = authenticatedDatabase();
const database = d.getName();
const role = "price_crawler_application";
d.createRole({ role, roles: [], privileges: [
  { resource: { db: database, collection: "user_profiles" }, actions: ["find", "insert"] },
  { resource: { db: database, collection: "product_identities" }, actions: ["find", "insert"] },
  { resource: { db: database, collection: "monitorings" }, actions: ["find", "insert", "remove", "update"] },
  { resource: { db: database, collection: "catalog_sources" }, actions: ["find"] },
  ...["source_request_state", "catalog_offers", "collection_attempts"].map((collection) => ({ resource: { db: database, collection }, actions: ["find", "insert", "update"] })),
  ...["price_observations", "offer_publications", "collection_evidence"].map((collection) => ({ resource: { db: database, collection }, actions: ["find", "insert"] })),
] });
d.createUser({ user: "price_crawler_app", pwd: "isolated-test-password", roles: [role] });
