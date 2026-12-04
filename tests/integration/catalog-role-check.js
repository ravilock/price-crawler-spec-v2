const connection = new Mongo("mongodb://127.0.0.1:27017/");
const app = connection.getDB("price_crawler");
if (!app.auth("price_crawler_app", "isolated-test-password")) throw new Error("application credentials rejected");

function denied(label, operation) {
  try { operation(); } catch (error) {
    if (error.code === 13) return;
    throw new Error(label + ": wrong error code " + error.code);
  }
  throw new Error(label + ": unexpectedly accepted");
}

app.catalog_sources.findOne({});
for (const name of ["discovery_schedules", "catalog_jobs", "catalog_request_keys", "domain_request_state", "source_offer_capacity", "catalog_reviews", "catalog_review_audit", "catalog_change_audit"]) {
  app.getCollection(name).findOne({});
  denied(name + " deletion", () => app.getCollection(name).deleteOne({}));
}
denied("policy audit read", () => app.catalog_policy_audit.findOne({}));
const offer = app.catalog_offers.findOne({ _id: ObjectId("680000000000000000000099") });
const attempt = app.collection_attempts.findOne({ _id: "99999999-9999-4999-8999-999999999999" });
if (!offer || !offer.link || attempt?.status !== "published") throw new Error("upgrade status missing");
denied("source policy write", () => app.catalog_sources.insertOne({}));
denied("product update", () => app.product_identities.updateOne({}, { $set: { title_normalized: "changed" } }));
denied("product deletion", () => app.product_identities.deleteOne({}));
denied("observation update", () => app.price_observations.updateOne({}, { $set: { availability: "unknown" } }));
denied("publication deletion", () => app.offer_publications.deleteOne({}));
print("catalog role tests passed");
