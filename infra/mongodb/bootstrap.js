// Credentials stay in the container and are never passed as command-line arguments.
function authenticatedDatabase() {
  const fs = require("fs");
  const username = process.env.MONGO_INITDB_ROOT_USERNAME;
  const secretPath = process.env.MONGO_INITDB_ROOT_PASSWORD_FILE;
  if (!username || !secretPath) throw new Error("MongoDB credentials are not configured");

  // Match the official image's password-file handling (shell command substitution).
  const password = fs.readFileSync(secretPath, "utf8").replace(/\n+$/, "");
  if (!password) throw new Error("MongoDB password file is empty");

  const connection = new Mongo("mongodb://127.0.0.1:27017/admin");
  const admin = connection.getDB("admin");
  const result = admin.auth(username, password);
  if (result !== 1 && result?.ok !== 1) throw new Error("MongoDB authentication failed");
  return connection.getDB("price_crawler");
}
