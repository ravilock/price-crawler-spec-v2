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

// Fold a text value for literal search: remove case and accent differences.
// The Go writer uses the same steps, so stored and query keys stay comparable.
function foldCatalogText(value) {
  if (typeof value !== "string") return "";
  return value.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase().trim().replace(/\s+/g, " ");
}

// Folded keys for a product identity. Empty when the source value is absent.
function catalogSearchKeys(record) {
  return {
    title: foldCatalogText(record.title_normalized),
    brand: foldCatalogText(record.brand),
    model: foldCatalogText(record.model),
  };
}

// Deterministic audit event ID. A retry reuses the ID, so the insert is idempotent.
function catalogAuditId(key) {
  const hex = require("crypto").createHash("sha256").update(key).digest("hex").slice(0, 32);
  return hex.slice(0, 8) + "-" + hex.slice(8, 12) + "-" + hex.slice(12, 16) + "-" + hex.slice(16, 20) + "-" + hex.slice(20, 32);
}

// Insert one catalog change audit unless it already exists. Insert only, so the
// application role grant stays insert-only.
function recordCatalogChange(database, entry) {
  if (database.catalog_change_audit.findOne({ _id: entry._id }, { _id: 1 })) return false;
  try {
    database.catalog_change_audit.insertOne(entry);
    return true;
  } catch (error) {
    if (error.code === 11000) return false;
    throw error;
  }
}

// Read the optional local repair manifest. Accept an array, inline JSON, or a file path.
function readCatalogManifest(options) {
  const source = options && options.manifest !== undefined
    ? options.manifest
    : (typeof process !== "undefined" && process.env ? process.env.CATALOG_DISPLAY_MANIFEST : undefined);
  if (!source) return [];
  if (Array.isArray(source)) return source;
  const text = String(source);
  try {
    return JSON.parse(text);
  } catch (_) {
    return JSON.parse(require("fs").readFileSync(text, "utf8"));
  }
}

// Idempotent catalog backfill. Fill only missing values, so a second run is a
// no-op. Record each display correction in catalog_change_audit.
function backfillCatalogData(database, options) {
  const settings = options || {};
  const actor = typeof settings.actor === "string" && settings.actor.trim() ? settings.actor.trim() : "system";
  const manifest = readCatalogManifest(settings);
  const summary = { jobs: 0, search: 0, display: 0, manifest: 0, audits: 0 };

  for (const job of database.catalog_jobs.find({ listed_at: { $exists: false } }, { _id: 1, started_at: 1, due_at: 1 }).toArray()) {
    const listed = job.started_at || job.due_at;
    if (!listed) continue;
    database.catalog_jobs.updateOne({ _id: job._id, listed_at: { $exists: false } }, { $set: { listed_at: listed } });
    summary.jobs += 1;
  }

  const corrections = [];
  for (const product of database.product_identities.find({}).toArray()) {
    const set = {};
    if (product.display_variant === undefined && product.variant && product.variant.description === "Standard") {
      set.display_variant = "Padrão";
      corrections.push({ field: "display_variant", after: { display_variant: set.display_variant } });
    }
    if (product.display_packaging === undefined && product.packaging && product.packaging.description === "One unit") {
      set.display_packaging = "Uma unidade";
      corrections.push({ field: "display_packaging", after: { display_packaging: set.display_packaging } });
    }
    // Fill each missing search key, so a partial object becomes complete.
    const searchKeys = catalogSearchKeys(product);
    const existingSearch = product.search && typeof product.search === "object" ? product.search : null;
    const search = existingSearch ? { ...existingSearch } : {};
    let searchChanged = existingSearch === null;
    for (const key of ["title", "brand", "model"]) {
      if (search[key] === undefined) {
        search[key] = searchKeys[key];
        searchChanged = true;
      }
    }
    if (searchChanged) {
      set.search = search;
      summary.search += 1;
    }
    if (Object.keys(set).length === 0) continue;
    database.product_identities.updateOne({ _id: product._id }, { $set: set });
    for (const correction of corrections.splice(0)) {
      const entry = {
        _id: catalogAuditId("display_correct:" + product._id.toString() + ":" + correction.field + ":" + JSON.stringify(correction.after)),
        actor,
        action: "display_correct",
        entity_type: "product_identity",
        entity_id: product._id.toString(),
        time: new Date(),
        before: null,
        after: correction.after,
      };
      if (recordCatalogChange(database, entry)) summary.audits += 1;
      summary.display += 1;
    }
  }

  for (const item of manifest) {
    if (!item || item.product_id === undefined || typeof item.expected_title !== "string" || typeof item.display_title !== "string") continue;
    let productId;
    try {
      productId = ObjectId(item.product_id);
    } catch (_) {
      continue;
    }
    const product = database.product_identities.findOne({ _id: productId });
    if (!product || product.title_normalized !== item.expected_title || product.display_title !== undefined) continue;
    database.product_identities.updateOne({ _id: productId, display_title: { $exists: false } }, { $set: { display_title: item.display_title } });
    const entry = {
      _id: catalogAuditId("display_correct:" + productId.toString() + ":display_title:" + JSON.stringify({ display_title: item.display_title })),
      actor,
      action: "display_correct",
      entity_type: "product_identity",
      entity_id: productId.toString(),
      time: new Date(),
      before: { display_title: item.expected_title },
      after: { display_title: item.display_title },
    };
    if (recordCatalogChange(database, entry)) summary.audits += 1;
    summary.manifest += 1;
  }

  return summary;
}

