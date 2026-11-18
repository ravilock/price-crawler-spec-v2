// Retain the built-in _id_ index on every collection.
// Use default simple/case-sensitive index semantics. No TTL indexes.
const indexSpecifications = {
  user_profiles: [
    { key: { keycloak_subject: 1 }, options: { name: "uq_user_profiles_subject", unique: true } },
  ],
  product_identities: [],
  monitorings: [
    // No partial filter or activation in the key.
    { key: { owner_id: 1, product_id: 1 }, options: { name: "uq_monitorings_owner_product", unique: true } },
    { key: { product_id: 1 }, options: { name: "ix_monitorings_product" } },
  ],
};
