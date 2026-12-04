// Retained approval scan. The app role reads the retained database after the
// Sprint 6 role upgrade. The merged eligibility scan must see a current
// approval even when its publication row is absent (T081). Run one order per
// invocation: "approval" asserts the approval-only observation, and
// "publication" asserts the publication-backed observation.
const connection = new Mongo("mongodb://127.0.0.1:27017/");
const app = connection.getDB("price_crawler");
if (!app.auth("price_crawler_app", "isolated-test-password")) throw new Error("application credentials rejected");

const order = process.env.CATALOG_APPROVAL_ORDER;
const targets = {
  approval: { observation: "88888888-8888-4888-8888-888888888888", price: 1000 },
  publication: { observation: "66666666-6666-4666-8666-666666666666", price: 1000 },
};
const target = targets[order];
if (!target) throw new Error("invalid scan order " + order);

const product = ObjectId("660000000000000000000099");
const current = { $elemMatch: { status: "approved", publication_effect: "current" } };
const historyOnly = { $elemMatch: { status: "approved", publication_effect: "history_only" } };
const approved = { $filter: { input: "$reviews", as: "r", cond: { $and: [{ $eq: ["$$r.status", "approved"] }, { $eq: ["$$r.publication_effect", "current"] }] } } };
const visibleAt = { $cond: [{ $gt: [{ $size: approved }, 0] }, { $let: { vars: { rev: { $arrayElemAt: [approved, 0] } }, in: "$$rev.decided_at" } }, "$publications.decided_at"] };

const rows = app.catalog_offers.aggregate([
  { $match: { "link.product_id": product } },
  { $lookup: { from: "offer_publications", localField: "_id", foreignField: "offer_id", as: "publications" } },
  { $unwind: "$publications" },
  { $lookup: { from: "catalog_reviews", localField: "publications._id", foreignField: "observation_id", as: "reviews" } },
  { $match: { $or: [{ reviews: current }, { "publications.decision": "published", reviews: { $not: historyOnly } }] } },
  { $project: { _id: 0, offer_id: "$_id", observation_id: "$publications._id", visible_at: visibleAt } },
  { $unionWith: { coll: "catalog_reviews", pipeline: [
    { $match: { status: "approved", publication_effect: "current" } },
    { $lookup: { from: "catalog_offers", localField: "offer_id", foreignField: "_id", as: "offer" } },
    { $unwind: "$offer" },
    { $match: { "offer.link.product_id": product } },
    { $project: { _id: 0, offer_id: "$offer_id", observation_id: "$observation_id", visible_at: "$decided_at" } },
  ] } },
  { $lookup: { from: "price_observations", localField: "observation_id", foreignField: "_id", as: "observation" } },
  { $unwind: "$observation" },
  { $match: { $expr: { $eq: ["$observation.offer_id", "$offer_id"] } } },
  { $sort: { "observation.collected_at": -1, "observation._id": -1 } },
  { $group: { _id: "$offer_id", row: { $first: { offer_id: "$offer_id", observation_id: "$observation._id", price_cents: "$observation.price_cents", availability: "$observation.availability" } } } },
  { $replaceRoot: { newRoot: "$row" } },
  { $match: { availability: "available", price_cents: { $gte: NumberLong("1") } } },
]).toArray();

const matched = rows.filter((row) => row.observation_id === target.observation);
if (matched.length !== 1 || Number(matched[0].price_cents) !== target.price) {
  throw new Error(order + " scan did not find one retained price");
}
print("monitoring approval scan (" + order + ") passed");
