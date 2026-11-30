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
denied("source policy write", () => app.catalog_sources.insertOne({}));
denied("product update", () => app.product_identities.updateOne({}, { $set: { title_normalized: "changed" } }));
denied("product deletion", () => app.product_identities.deleteOne({}));
denied("observation update", () => app.price_observations.updateOne({}, { $set: { availability: "unknown" } }));
denied("publication deletion", () => app.offer_publications.deleteOne({}));
print("catalog role tests passed");
