try {
  load("/opt/price-crawler/mongodb/bootstrap.js");
  const database = authenticatedDatabase();
  const username = process.env.MONGO_APP_USERNAME;
  const password = require("fs").readFileSync(0, "utf8").replace(/\n+$/, "");
  if (!username || !password) throw new Error("application credentials missing");

  const role = "price_crawler_application";
  const previousPrivileges = [
    { resource: { db: database.getName(), collection: "user_profiles" }, actions: ["find", "insert"] },
    { resource: { db: database.getName(), collection: "product_identities" }, actions: ["find"] },
    { resource: { db: database.getName(), collection: "monitorings" }, actions: ["find", "insert", "remove", "update"] },
  ];
  const sprint4Privileges = [
    ...previousPrivileges.filter(({ resource }) => resource.collection !== "product_identities"),
    { resource: { db: database.getName(), collection: "product_identities" }, actions: ["find", "insert"] },
    { resource: { db: database.getName(), collection: "catalog_sources" }, actions: ["find"] },
    ...["source_request_state", "catalog_offers", "collection_attempts"].map((collection) =>
      ({ resource: { db: database.getName(), collection }, actions: ["find", "insert", "update"] })),
    ...["price_observations", "offer_publications", "collection_evidence"].map((collection) =>
      ({ resource: { db: database.getName(), collection }, actions: ["find", "insert"] })),
  ];
  const phase2Privileges = [
    ...sprint4Privileges,
    ...["discovery_schedules", "catalog_jobs", "catalog_request_keys", "domain_request_state"].map((collection) =>
      ({ resource: { db: database.getName(), collection }, actions: ["find", "insert", "update"] })),
  ];
  const phase5Privileges = [
    ...phase2Privileges,
    { resource: { db: database.getName(), collection: "source_offer_capacity" }, actions: ["find", "insert", "update"] },
  ];
  const sprint5Privileges = [
    ...phase5Privileges,
    { resource: { db: database.getName(), collection: "catalog_reviews" }, actions: ["find", "insert", "update"] },
    { resource: { db: database.getName(), collection: "catalog_review_audit" }, actions: ["find", "insert"] },
  ];
  const sprint6Privileges = [
    ...sprint5Privileges,
    { resource: { db: database.getName(), collection: "alert_rules" }, actions: ["find", "insert", "update", "remove"] },
    { resource: { db: database.getName(), collection: "alert_notifications" }, actions: ["find", "insert", "update", "remove"] },
    { resource: { db: database.getName(), collection: "alert_publication_events" }, actions: ["find", "insert", "update"] },
    { resource: { db: database.getName(), collection: "interest_groups" }, actions: ["find", "insert", "update", "remove"] },
    { resource: { db: database.getName(), collection: "interest_group_items" }, actions: ["find", "insert", "update", "remove"] },
    { resource: { db: database.getName(), collection: "monitoring_audit" }, actions: ["find", "insert"] },
  ];
  const privileges = [
    ...sprint6Privileges,
    // Insert the catalog change audit; allow the minimum recovery read on it.
    { resource: { db: database.getName(), collection: "catalog_change_audit" }, actions: ["find", "insert"] },
  ];
  const normalize = (entries) => entries.map(({ resource, actions }) =>
    JSON.stringify([resource.db, resource.collection, [...actions].sort()])).sort().join("\n");
  const savedRole = database.getRole(role, { showPrivileges: true });
  if (!savedRole) {
    database.createRole({ role, privileges, roles: [] });
  } else if (!savedRole.roles.length && (normalize(savedRole.privileges) === normalize(previousPrivileges) || normalize(savedRole.privileges) === normalize(sprint4Privileges) || normalize(savedRole.privileges) === normalize(phase2Privileges) || normalize(savedRole.privileges) === normalize(phase5Privileges) || normalize(savedRole.privileges) === normalize(sprint5Privileges) || normalize(savedRole.privileges) === normalize(sprint6Privileges))) {
    database.updateRole(role, { privileges, roles: [] });
  }
  const finalRole = database.getRole(role, { showPrivileges: true });
  if (!finalRole || finalRole.roles.length || normalize(finalRole.privileges) !== normalize(privileges)) {
    const actual = finalRole ? normalize(finalRole.privileges).split("\n") : [];
    const expected = normalize(privileges).split("\n");
    print("init: application role has missing grants: " + JSON.stringify(expected.filter((item) => !actual.includes(item))));
    print("init: application role has extra grants: " + JSON.stringify(actual.filter((item) => !expected.includes(item))));
    if (finalRole && finalRole.roles.length) print("init: application role has inherited roles");
    throw new Error("application role differs from the expected privileges");
  }

  const savedUser = database.getUser(username);
  if (!savedUser) {
    database.createUser({ user: username, pwd: password, roles: [role] });
  } else if (savedUser.roles.length !== 1 || savedUser.roles[0].role !== role || savedUser.roles[0].db !== database.getName()) {
    throw new Error("application user differs from the expected role assignment");
  }

  const connection = new Mongo("mongodb://127.0.0.1:27017/");
  const auth = connection.getDB(database.getName()).auth(username, password);
  if (auth !== 1 && auth?.ok !== 1) throw new Error("application credentials rejected");
  print("init: restricted application account ready");
} catch (_) {
  print("init: application account failed; check the password file, role privileges and user assignment");
  quit(1);
}
