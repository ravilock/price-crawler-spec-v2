load("/opt/price-crawler/mongodb/bootstrap.js");
const d = authenticatedDatabase();
const database = d.getName();
const role = "price_crawler_application";
d.createRole({ role, roles: [], privileges: [
  { resource: { db: database, collection: "user_profiles" }, actions: ["find", "insert"] },
  { resource: { db: database, collection: "product_identities" }, actions: ["find"] },
  { resource: { db: database, collection: "monitorings" }, actions: ["find", "insert", "remove", "update"] },
] });
d.createUser({ user: "price_crawler_app", pwd: "isolated-test-password", roles: [role] });
