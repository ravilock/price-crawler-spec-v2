// Initialize existing storage without deleting or rewriting documents or indexes.
try {
  const base = "/opt/price-crawler/mongodb/";
  load(base + "bootstrap.js");
  load(base + "schemas/user-profile.js");
  load(base + "schemas/product-identity.js");
  load(base + "schemas/monitoring.js");
  load(base + "indexes.js");

  const database = authenticatedDatabase();
  const definitions = {
    user_profiles: userProfileValidation,
    product_identities: productIdentityValidation,
    monitorings: monitoringValidation,
  };

  for (const [name, validation] of Object.entries(definitions)) {
    try {
      const info = database.getCollectionInfos({ name });
      if (info.length && info[0].type !== "collection") {
        throw new Error("expected a collection");
      }
      if (info.length && info[0].options.collation && info[0].options.collation.locale !== "simple") {
        throw new Error("collection has a non-simple default collation");
      }

      if (info.length) {
        const collection = database.getCollection(name);
        if (collection.findOne({ $nor: [{ $jsonSchema: validation.validator.$jsonSchema }] }, { _id: 1 })) {
          throw new Error("existing documents do not satisfy the expected schema");
        }
        const indexes = collection.getIndexes();
        if (indexes.some((index) => index.expireAfterSeconds !== undefined)) {
          throw new Error("TTL index conflicts with the model");
        }
        for (const expected of indexSpecifications[name]) {
          for (const actual of indexes) {
            const sameName = actual.name === expected.options.name;
            const sameKey = JSON.stringify(actual.key) === JSON.stringify(expected.key);
            if (!sameName && !sameKey) continue;
            if (!sameName || !sameKey || Boolean(actual.unique) !== Boolean(expected.options.unique) ||
                actual.partialFilterExpression || actual.sparse || actual.hidden || actual.collation) {
              throw new Error("existing index conflicts with " + expected.options.name);
            }
          }
        }
        const result = database.runCommand({ collMod: name, ...validation });
        if (result.ok !== 1) throw new Error("validator reconciliation failed");
      } else {
        database.createCollection(name, validation);
      }

      const collection = database.getCollection(name);
      for (const index of indexSpecifications[name]) {
        collection.createIndex(index.key, index.options);
      }
      print("init: " + name + " ready");
    } catch (error) {
      // Never include documents, keys or server error details in command output.
      const safeErrors = ["expected a collection", "collection has a non-simple default colation", "existing documents do not satisfy the expected schema", "TTL index conflicts with the model", "validator reconciliation failed"];
      const reason = safeErrors.includes(error.message) || error.message.startsWith("existing index conflicts with ")
        ? error.message : "operation failed; inspect existing data and index definitions";
      print("init: " + name + ": " + reason);
      quit(1);
    }
  }
} catch (_) {
  print("init: could not authenticate or load initialization definitions");
  quit(1);
}
