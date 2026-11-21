try {
  load("/opt/price-crawler/mongodb/bootstrap.js");
  const database = authenticatedDatabase();
  const username = process.env.MONGO_APP_USERNAME;
  const password = require("fs").readFileSync(0, "utf8").replace(/\n+$/, "");
  if (!username || !password) throw new Error("application credentials missing");

  const role = "price_crawler_application";
  const privileges = [
    { resource: { db: database.getName(), collection: "user_profiles" }, actions: ["find", "insert"] },
    { resource: { db: database.getName(), collection: "product_identities" }, actions: ["find"] },
    { resource: { db: database.getName(), collection: "monitorings" }, actions: ["find", "insert", "remove", "update"] },
  ];
  const normalize = (entries) => entries.map(({ resource, actions }) =>
    JSON.stringify([resource.db, resource.collection, [...actions].sort()])).sort().join("\n");
  const savedRole = database.getRole(role, { showPrivileges: true });
  if (!savedRole) {
    database.createRole({ role, privileges, roles: [] });
  } else if (savedRole.roles.length || normalize(savedRole.privileges) !== normalize(privileges)) {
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
