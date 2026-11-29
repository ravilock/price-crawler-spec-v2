# Frontend Handoff — Catalog and Comparison

The project partner owns frontend implementation and browser verification. Use the [API contract](api.md) for routes, response fields, roles, errors and recovery behavior. The [feature specification](../spec.md) remains the source for user journeys and acceptance criteria.

- **Public journey.** The anonymous endpoints provide catalog items, a comparison with stable product and offer IDs, the eligible minimum or ties, payment and availability details, published history and an approved store URL. Public API reads remain available during a Keycloak outage when storage is healthy.
- **Operator journey.** The protected endpoints cover product and offer intake, link confirmation, collection and durable outcome lookup. Responses carry field errors, existing-offer references, retry timing and status by collection key.
- **Browser evidence.** For integrated sprint acceptance, record the live store and controlled two-offer walkthroughs, form feedback and recovery, operator-to-public navigation, return paths, deep links, refresh and browser Back. Record the frontend revision used and share the evidence with the sprint report.
