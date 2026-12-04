# Frontend UX/UI Critique — Sprint 005

- **Date:** 2026-12-04
- **Target:** `services/frontend` (`services/frontend/src/App.tsx`)
- **Method:** Dual-agent Impeccable critique (`A: ses_dbe1cb87fffe0LgAd3JwGP1rmq` · `B: ses_dbe1cb87cffeqtFqoey1z4m8UC`)
- **Inspected surfaces:** Source review of `services/frontend/src/*`, `index.html`, `src/style.css`; live rendered screenshots at `http://127.0.0.1:8080`, `/catalog` (`1440×900`, `390×844`), and `/catalog/:id` (`1440×900`); deterministic `impeccable detect` scans on `services/frontend/src` and live URLs at `1280×800` and `390×844`; cross-referenced against `services/backend/docs/swagger.json`.

---

## 1. Design Health Score

| # | Heuristic | Score | Key Issue |
|---|-----------|:-----:|-----------|
| 1 | Visibility of System Status | **2 / 4** | `PublicBar` lacks active state; most mutations give no success confirmation; catalog search loops silently up to 20 pages (`F5`, `F8` → 3) |
| 2 | Match System / Real World | **1 / 4** | Raw ObjectIds in alerts, English labels (`Jobs`, `Standard`, `One unit`), UTF-8 mojibake (`acessrios`), and Keycloak/admin jargon on `/` (`F2`, `F3`, `F6`, `F13` → 2) |
| 3 | User Control and Freedom | **2 / 4** | Rule deletion is one-click irreversible; invalid detail routes dead-end with no back link; logged-out `/` hides the public catalog (`F4`, `F7`, `F13` → 3) |
| 4 | Consistency and Standards | **2 / 4** | Colliding `.product-thumb` CSS rules break catalog cards; `MonitoringPage` uses `<h2>` instead of `<h1>`; 3 different product pickers across the app (`F1`, `F7`, `F9`, `F11` → 3) |
| 5 | Error Prevention | **2 / 4** | No delete confirmation on alert rules; `Pedir descoberta` enabled when `discoveryMode` is null; raw 24-char ObjectId input in `GroupsPage` (`F7`, `F9`, `F10` → 3) |
| 6 | Recognition Rather Than Recall | **1 / 4** | Notifications omit product name & store; catalog cards omit prices; `Jobs` tab requires pasting a 36-char UUID from memory (`F2`, `F6`, `F15` → 2) |
| 7 | Flexibility and Efficiency | **1 / 4** | No "Monitorar" / "Salvar em grupo" shortcut from `CatalogDetail`; no filter on Monitorings/Offers/Products; client-side 20-page search loop (`F8`, `F12`, `F14` → 2) |
| 8 | Aesthetic and Minimalist Design | **2 / 4** | Broken 56×56px thumbnails & clipped placeholder; raw URL outweighs price on `CatalogDetail`; unaligned inline list rows; WCAG AA contrast failures (`F1`, `F3`, `F16` → 3) |
| 9 | Error Recovery | **3 / 4** | Strong `pt-BR` error code mapping and `409` offer link, but `fieldErrors` leaks raw camelCase keys and invalid routes lack recovery links (`F13` → 4) |
| 10 | Help and Documentation | **1 / 4** | Operations forms lack hints/placeholders for domain concepts (`Evidência`, `Coletar agora` vs `Enfileirar coleta`); bare empty states (`F10`, `F13` → 2) |
| **Total** | | **17 / 40** | **Needs Significant Work** |

### Cognitive Load Assessment
- **Checklist score:** **7 / 8 failures (High cognitive load)** — only basic `.panel` grouping passes marginally.
- **Decision points with >4 visible options:**
  1. `ProfileNavigation` sidebar (6 top-level links + `Sair` = 7 destinations).
  2. `OperationsPage` subnav (5 sibling tabs under 6 sidebar items).
  3. Unfiltered native `<select>` dropdowns in `MonitoringPage` and `GroupsPage` (up to 100+ products).
  4. `ProductSearchPicker` in `OperationsPage` (renders up to 50 buttons open before typing).
  5. `Products` and `ReviewDetail` forms (7–10 ungrouped fields in a single vertical stack).

---

## 2. Design Specificity Verdict

- **LLM assessment:** The chromatic palette (`#3a1468` plum, `#ff2f86` magenta, `#f5f3f8` lilac neutral, Manrope) is cohesive, but the interface is built like a generic CRUD admin panel rather than a price-comparison product. `/catalog` shows zero prices or store counts; `/catalog/:id` renders raw scraped URLs heavier than prices; `/` is a split-screen login wall explaining Keycloak/admin-role rules instead of showcasing live local price comparisons.
- **Deterministic scan (`impeccable detect`):**
  - `services/frontend/src` (static source): `0` findings.
  - `http://127.0.0.1:8080` & `/catalog` (`1280×800` and `390×844`):
    - `low-contrast` (warning): `.btn` (`#ffffff` on `#ff2f86`) = **3.5:1** (need 4.5:1); `.product-thumb-empty` (`#8b819d` on `#f7f4fb`) = **3.4:1** (need 4.5:1) → `F16`.
    - `unbalanced-heading` (advisory, desktop): `.auth-aside h1` last line is 33% width (missing `text-wrap: balance`) → `F17`.
    - `straggler` (advisory, desktop): `p.lead` strands `"identidade."` on its own line (missing `text-wrap: pretty`) → `F17`.
    - `ai-color-palette` (warning): `aside.auth-aside` uses `linear-gradient(180deg, #43186f 0%, #2d0d4e 100%)` (intentional dark plum brand tone; flattening to solid `#3a1468` resolves the trigger cleanly).

---

## 3. What's Working

1. **Plain-Portuguese API error recovery (`services/frontend/src/http/client.ts`):** Translates 22 backend error codes into clear `pt-BR`, formats `retryAt` timestamps, and surfaces a direct *"Abrir oferta existente"* link on `409 duplicate_offer` in `OperationsPage.tsx`.
2. **Semantic HTML & async discipline:** Consistent use of `<header>`, `<nav aria-label>`, `<dl>/<dt>/<dd>`, `<time dateTime>`, `aria-busy`, `role="alert"`, `role="status"`, and `AbortController` cleanup.
3. **Distinct brand palette:** Deep plum (`#3a1468`) on soft lilac neutral (`#f5f3f8`) avoids generic blue/slate SaaS defaults.

---

## 4. Scope Breakdown: Frontend-Only vs. Requires Backend Change

| Scope | Findings | Summary of Changes |
|---|---|---|
| **Frontend-only** (no API changes) | `F1`, `F3` (layout/chart), `F4`, `F5`, `F7`, `F9`, `F10` (gating/hints), `F11`, `F12`, `F13`, `F14` (monitorings), `F16`, `F17` | Fix `.product-thumb` CSS collision & mobile `.pill` wrapping; fix `.btn` & placeholder WCAG AA contrast; add `:focus-visible` rings, `PublicBar` active state, and mutation confirmation banners; add `text-wrap: balance`/`pretty`; redesign `/` to surface public catalog & remove Keycloak jargon; elevate prices + `Ver na loja ↗` + SVG history chart on `CatalogDetail`; add `"Monitorar"` / `"Salvar em grupo"` bridge from `CatalogDetail`; add rule-delete confirmation & `.btn.danger`; unify `ProductSearchPicker` & remove raw ObjectId input in `GroupsPage`; replace unaligned flex rows with aligned grids/tables + `tabular-nums`; fix `MonitoringPage` `<h1>`; gate invalid Operations buttons & translate English labels/fieldErrors; add client-side search/filter on `MonitoringPage`. |
| **Requires backend change** | `F2`, `F3` (data encoding/i18n), `F6`, `F8`, `F10` (review preview), `F14` (ops search), `F15` | Add `bestPrice` / `offerCount` to `GET /api/v1/catalog/products`; fix UTF-8 mojibake & English `Standard`/`One unit` defaults in ingestion; enrich `responses.Notification` with `productTitle` & `storeName`; add server-side `q`/sort/filter params to `GET /api/v1/catalog/products` (and ops `/offers`, `/products`); include scraped observation preview fields on `catalog.Review`; add `GET /api/v1/operations/catalog/jobs` list endpoint. |

---

## 5. All Findings (`F1`–`F17`)

| ID | P | H | Scope | Where | What | Fix |
|---|---|---|---|---|---|---|
| `F1` | P0 | H4, H8 | Frontend-only | `services/frontend/src/style.css:30-37,182,235-252` | Duplicate `.product-thumb` collapses card images to 56×56px and clips `"Sem imagem"`; mobile `.pill` wraps | Scope list thumb to `.list-thumb`, set `.product-thumb { width: 100%; height: auto; aspect-ratio: 4 / 3; }`, add `white-space: nowrap` on `.pill` |
| `F2` | P0 | H2, H6, H8 | Backend + FE | `services/frontend/src/catalog/CatalogPage.tsx:214-243` | Catalog grid cards show zero prices, store counts, or availability | Add `bestPrice`/`eligibleOfferCount`/`offerCount` to `catalog.Product` API and render price + store count on `.product-card` |
| `F3` | P1 | H2, H8 | Mixed | `services/frontend/src/catalog/CatalogPage.tsx:305-359` | Bold raw URLs overpower prices; no hero best-price block or history chart; mojibake (`acessrios`) & English tags (`Standard`, `One unit`) | Add hero price block, `Ver na loja ↗` external CTA (`target="_blank" rel="noopener noreferrer"`), `tabular-nums`, SVG history chart (FE); fix backend text encoding/defaults (BE) |
| `F4` | P1 | H2, H3, H8 | Frontend-only | `services/frontend/src/App.tsx:71-147` | Logged-out `/` is a login wall with Keycloak/admin jargon hiding the public catalog | Land `/` on public catalog or add prominent `"Explorar catálogo público"` CTA and rewrite copy in plain language |
| `F5` | P1 | H1, H4 | Frontend-only | `services/frontend/src/style.css`, `src/App.tsx:131`, `RulesPanel.tsx`, `GroupsPage.tsx` | Missing `:focus-visible` rings, missing `PublicBar` active state, silent mutation successes | Add high-contrast `:focus-visible` outline, `aria-current="page"` on `PublicBar`, and `role="status"` confirmation banners |
| `F6` | P1 | H2, H6 | Backend + FE | `services/frontend/src/alerts/NotificationsPage.tsx:169-189,246-259` | Notifications omit product name & store and expose raw 24-char ObjectIds | Add `productTitle` & `storeName` to `responses.Notification`; show them prominently and tuck raw IDs away |
| `F7` | P1 | H3, H4, H5 | Frontend-only | `services/frontend/src/alerts/RulesPanel.tsx:84-97,134` | Rule `Excluir` deletes immediately with no confirmation; delete confirms reuse positive magenta `.btn` | Add inline two-step confirm/cancel for rule delete and a `.btn.danger` style for all destructive confirms |
| `F8` | P1 | H1, H7 | Backend + FE | `services/frontend/src/catalog/CatalogPage.tsx:87-129` | Catalog search fetches up to 20 sequential pages (2,000 items w/ base64 images) client-side; no sort/filter | Add server-side `q`, `sort`, `brand`, `availableOnly` to `GET /api/v1/catalog/products` and debounce input |
| `F9` | P2 | H4, H5, H6 | Frontend-only | `GroupsPage.tsx:242`, `MonitoringPage.tsx:157`, `OperationsPage.tsx:331` | 3 inconsistent product pickers; `GroupsPage` exposes raw 24-char ObjectId input; picker dumps 50 buttons open | Extract shared combobox `ProductSearchPicker` (open on focus/type, keyboard nav), reuse everywhere, drop raw ObjectId input |
| `F10` | P2 | H5, H10 | Mixed | `services/frontend/src/operations/OperationsPage.tsx:180,571,903` | `Pedir descoberta` enabled without `discoveryMode`; forms always expanded; `ReviewDetail` lacks scraped observation preview | Gate/collapse state-dependent forms and add field hints (FE); include scraped observation preview on `catalog.Review` (BE) |
| `F11` | P2 | H4, H8 | Frontend-only | `services/frontend/src/style.css:172-181`, `MonitoringPage.tsx:139` | Unaligned wrapping flex list rows, no `tabular-nums`, `MonitoringPage` uses `<h2>` instead of `<h1>` | Use aligned CSS Grid/table rows with `tabular-nums` and right-aligned actions; change `MonitoringPage` heading to `<h1>` |
| `F12` | P2 | H3, H7 | Frontend-only | `services/frontend/src/App.tsx:165`, `CatalogPage.tsx:258` | Signed-in entrepreneurs cannot monitor or add to group from `CatalogDetail` | Pass session/callbacks into `CatalogPage` and add `"Monitorar produto"` + `"Salvar em grupo"` actions |
| `F13` | P2 | H2, H3, H9 | Frontend-only | `CatalogPage.tsx:40`, `GroupsPage.tsx:19`, `client.ts:79`, `OperationsPage.tsx:63` | Invalid-ID views lack back links; raw `fieldErrors` keys; English `Jobs`/status codes; raw role keys on home | Add back/home links to invalid/denied views, translate `fieldErrors` keys & Operations labels to `pt-BR`, remove raw role keys |
| `F14` | P2 | H4, H7 | Mixed | `MonitoringPage.tsx:175`, `OperationsPage.tsx:307,706` | No search/filter on Monitorings, Offers, or Products; inconsistent pagination (`Anterior/Próxima` vs `Carregar mais`) | Add client-side search/filter to `MonitoringPage` (FE); add query filters to ops `/offers` & `/products` (BE) |
| `F15` | P3 | H6, H7 | Backend + FE | `services/frontend/src/operations/OperationsPage.tsx:969-1087` | `Jobs` tab requires manually pasting a 36-char UUID with no recent jobs list | Add `GET /api/v1/operations/catalog/jobs` list endpoint (or temporary `sessionStorage` recent-jobs list) |
| `F16` | P1 | H8 | Frontend-only | `services/frontend/src/style.css:96-103,248-251` | WCAG AA contrast fail: `.btn` (`#fff` on `#ff2f86` = 3.5:1) and `.product-thumb-empty` (`#8b819d` on `#f7f4fb` = 3.4:1) | Darken `.btn` to `#c8176b` (≥5.0:1, hover `#a81158`) and `.product-thumb-empty` to `#635975` (≥6.0:1) |
| `F17` | P3 | H8 | Frontend-only | `services/frontend/src/style.css:67,82-83` | Desktop heading balance (`.auth-aside h1` 33% last line) and `p.lead` straggler word `"identidade."` | Add `text-wrap: balance` to `.auth-aside h1` and `text-wrap: pretty` to `.lead` |

---

## 6. Detailed Priority Breakdown

### `[F1 · P0]` `.product-thumb` CSS collision & mobile `.pill` wrapping *(Frontend-only)*
- **Suggested command:** `/impeccable polish`
- **Detail:** `style.css:182` defines `.product-thumb { width: 56px; height: 56px; }` for list rows, and `style.css:235` redefines `.product-thumb` for catalog cards without resetting `width`/`height`, collapsing every card image into a 56×56px top-left square and clipping `"Sem imagem"`.

### `[F2 · P0]` Catalog grid cards omit prices, store counts, and availability *(Requires backend change)*
- **Suggested command:** `/impeccable polish`
- **Detail:** `GET /api/v1/catalog/products` only returns `id, title, brand, model, variant, packaging, image`. Adding `bestPrice`, `eligibleOfferCount`, and `offerCount` lets shoppers scan prices directly in the grid without N+1 calls.

### `[F16 · P1]` WCAG AA contrast failures on `.btn` and `.product-thumb-empty` *(Frontend-only)*
- **Suggested command:** `/impeccable audit`
- **Detail:** `#ffffff` on `#ff2f86` measures `3.5:1` and `#8b819d` on `#f7f4fb` measures `3.4:1` (both below 4.5:1 AA).

### `[F3 · P1]` Product comparison hierarchy & history visualization *(Mixed)*
- **Suggested command:** `/impeccable layout`
- **Detail:** On `/catalog/:id`, bold raw URLs overpower prices, external links stay in-tab, `Voltar ao catálogo` is below `<h1>`, and price history is a flat text list. Live data also exhibits UTF-8 mojibake (`acessrios`) and English defaults (`Standard`, `One unit`).

### `[F6 · P1]` Notifications omit product title and store name *(Requires backend change)*
- **Suggested command:** `/impeccable clarify`
- **Detail:** `responses.Notification` returns only IDs (`productId`, `causeOfferId`, `ruleId`, `monitoringId`), making multi-product alert triage impossible without clicking into every item.

---

## 7. Persona Red Flags

- **Jordan (First-Timer / Shopper):** Hits an auth wall at `/` with Keycloak/admin jargon; opens `/catalog` to find broken 56px thumbnails, garbled text (`acessrios`), and zero prices; sees unexplained terms (`Elegível` vs `Fora da disputa`); gets no confirmation after saving a rule or renaming a group.
- **Alex (Power User / Operator):** Cannot monitor a product from `/catalog/:id`; cannot see which product triggered an alert in `NotificationsList`; cannot filter offers/products or list recent jobs without copying 36-char UUIDs; must re-type 8–9 observed fields in `ReviewDetail` without seeing scraped data; zero keyboard shortcuts.
- **Sam (Keyboard & Screen Reader):** Zero `:focus-visible` styles in `style.css`; `MonitoringPage` uses `<h2>` with no `<h1>`; `PublicBar` omits `aria-current="page"`; notification checkboxes announce 24-char hex IDs; pressing Enter on rule `Excluir` deletes immediately with no confirmation.

---

## 8. Minor Observations & Questions to Consider

### Minor Observations
- `SignedInPage` home (`services/frontend/src/App.tsx:200-219`) duplicates every sidebar link vertically and prints raw role keys (`end_user`, `entrepreneur`) under each badge.
- `ProductSearchPicker` renders up to 50 product buttons expanded before typing.
- Empty states across Monitorings, Alerts, Groups, and Operations are single muted lines with no next-step CTA.
- `MonitoringGuard` / `OperationGuard` denial panels have no link back to `/catalog` or `/`.

### Questions to Consider
1. **Should `/` be the public Catalog instead of a login wall?** Precifica's tagline is *"Preços publicados, sem precisar entrar."*
2. **Why does the catalog list API embed inline base64 images on every item, yet omit a 4-byte `bestPriceCents`?**
3. **Who is `NotificationsPage` designed for — an entrepreneur or a backend debugger?** Showing raw IDs while omitting product name and store makes it read like an internal audit log.
