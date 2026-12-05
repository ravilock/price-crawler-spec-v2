// Seed one controlled anomaly review for the T061 manager journey. The demo
// data has many pending identity reviews but no anomaly review. The script is
// idempotent: it reuses the fixed IDs.
//
// Run from the coordination checkout:
//   bash scripts/seed-t061-controlled.sh
const database = db.getSiblingDB("price_crawler");
const now = new Date();
const offerId = ObjectId("6a0000000000000000000001");
const observationId = "a0000000-0000-4000-8000-0000000000a1";
const reviewId = "b0000000-0000-4000-8000-0000000000a1";

database.catalog_offers.updateOne(
  { _id: offerId },
  {
    $setOnInsert: {
      _id: offerId,
      source_id: "robocore-3d",
      normalized_url: "https://www.robocore.net/t061-anomaly",
      active: true,
      created_at: now,
      updated_at: now,
    },
  },
  { upsert: true },
);

database.price_observations.updateOne(
  { _id: observationId },
  {
    $setOnInsert: {
      _id: observationId,
      offer_id: offerId,
      collected_at: now,
      adapter_version: "t061",
      identity_evidence: {
        title: "Filamento T061 anomalia",
        title_search: "filamento t061 anomalia",
        brand: "Marca T061",
        model: "T061-ANOM",
        gtin: "7891234567895",
        variant: "preto",
        packaging: "unidade",
        unit_count: NumberInt(1),
      },
      stock_evidence: { signals: ["available"] },
      availability: "available",
      price_cents: NumberLong(1999),
      payment_condition: "pix",
    },
  },
  { upsert: true },
);

database.catalog_reviews.updateOne(
  { _id: reviewId },
  {
    $setOnInsert: {
      _id: reviewId,
      kind: "anomaly",
      offer_id: offerId,
      observation_id: observationId,
      status: "pending",
      reason: "price_drop",
      created_at: now,
    },
  },
  { upsert: true },
);

print("t061 controlled anomaly review ready: " + reviewId);
