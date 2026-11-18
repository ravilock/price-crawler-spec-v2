try {
  load("/opt/price-crawler/mongodb/bootstrap.js");
  const database = authenticatedDatabase();
  if (database.runCommand({ ping: 1 }).ok !== 1) throw new Error("MongoDB ping failed");
} catch (_) {
  // Do not print authentication errors, connection details, or credential material.
  print("MongoDB authenticated healthcheck failed");
  quit(1);
}
