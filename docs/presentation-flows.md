# Presentation Flows & Guide Generator

This document lists the **9 flows** (5 User Flows + 4 Product Flows) for recording the Price Crawler v2 presentation videos and code walkthroughs, followed by a **reusable prompt** to generate each flow's recording script and curated code snippets.

---

## 1. Flow Catalog

### Part A — User Flows (Interactive Browser Journeys)

| ID | Flow | Persona / Role | What to Record |
| --- | --- | --- | --- |
| **UF-01** | Public Catalog Search, Filters & Price Comparison | Visitor / Consumer (anonymous) | Browse `/catalog`, search by title/brand/model/GTIN, filter by store & availability, sort by best price, open product detail, compare current offers, view published price history, and follow the store link. |
| **UF-02** | Product Monitoring, Alert Rules & Notifications | Entrepreneur | Sign in as an entrepreneur, create/toggle/delete a product monitoring (`/monitorings`), configure `target_price` and `any_drop` alert rules, open `/notifications` to inspect `productTitle` and `storeName` (plus missing-label fallback), open notification detail, mark as read, and refresh to show persisted read state. |
| **UF-03** | Operations Dashboard, Search & Saved Jobs | Manager / Admin | Sign in as manager/admin, open `/operations/catalog` dashboard, inspect the four live counts, drill down via `detailPath` links into filtered Offers/Jobs/Reviews, search offers and products, and inspect saved job details. |
| **UF-04** | Sources, Offer Registration, Product Creation & Manual Linking | Manager / Admin | View approved sources (`/operations/catalog/sources`), register an offer URL, create a canonical product, manually link an offer with GTIN or brand+model evidence, queue a collection, and reactivate a paused offer. |
| **UF-05** | Identity & Anomaly Reviews with Observation Preview | Manager / Admin | Filter `/operations/catalog/reviews` by kind/status/domain, open identity and anomaly reviews, inspect bounded `observationPreview` (and missing-observation resilience), and submit approve/reject decisions. |

### Part B — Product Flows (Automated / Backend / System Flows)

| ID | Flow | Primary Components | What to Record |
| --- | --- | --- | --- |
| **PF-01** | Parallel Worker Pool & RabbitMQ Job Execution | `JobTransport.Consume`, `worker`, `OperationsPage.tsx` (`Execuções`) | Scale `WORKER_CONCURRENCY=4` + `--scale worker=2`, click **Disparar coletas em paralelo** in the UI, watch live `Em andamento agora` / `Pico simultâneo` counters alongside `canonical_job_attempt` logs from multiple worker containers. |
| **PF-02** | Source Policy Enforcement, Rate Limiting & Web Crawling | `configure-catalog-sources.js`, `source_adapter.go`, `source_requests.go`, discovery jobs | Show approved source rules (allowed paths/query params/redirects, per-domain rate limit, block policy), bounded HTML decoding (UTF-8 & legacy Portuguese accents), and a discovery job finding offer URLs. |
| **PF-03** | Automated Price Collection, Identity Matching & Anomaly/Publication Rules | `cron`, `worker`, `collection.go`, `auto_link.go`, `publications.go`, `comparison.go` | Show scheduled/queued collection, automatic identity matching (GTIN or exact brand+model+variant+packaging), 24-hour freshness eligibility, 20% median-drop anomaly hold rule, and `current` vs `history_only` publication. |
| **PF-04** | Event-Driven Alert Evaluation, Deduplication & Crash Recovery | `publication_recorder.go`, `evaluator.go`, `delivery.go`, `reconciler.go` | Show publication event outbox (`alert_publication_events`), `publication.alert` RabbitMQ dispatch, rule evaluation against eligible prices, staging-to-visible notification commit, and background recovery preventing lost or duplicate alerts. |

---

## 2. Reusable Prompt Template

Pass one flow from the catalog above as `FLOW` (and optionally set `OUTPUT_PATH`, e.g. `docs/presentation/UF-01-public-catalog.md`):

```markdown
You are preparing a video-recording and code-walkthrough guide for one specific flow of the Price Crawler v2 repository.

## Input
- **FLOW:** <PASTE FLOW ID, NAME, AND ROW FROM THE CATALOG ABOVE>
- **OUTPUT_PATH (optional):** <e.g., docs/presentation/UF-01-public-catalog.md, or "reply in chat only">

## Repository Layout
- Coordination repo (Compose, MongoDB schemas/scripts, specs): `.`
- Backend (Go / Echo / MongoDB / RabbitMQ): `services/backend/`
- Frontend (React / TypeScript / Vite): `services/frontend/`

## Language Requirement
- Write the **entire generated document in Brazilian Portuguese (pt-BR)** — including the flow overview, step-by-step screen-recording instructions, video narration / talking points, and the 1–2 sentence code explanations.
- Keep all **code snippets verbatim as written in the repository** (in English, without translating identifiers, comments, or strings).

## Rules
1. **Verify everything in the actual codebase.** Do not invent routes, UI labels, environment variables, or code. Read the real files before writing.
2. **Use exact UI text** (Portuguese labels/buttons as written in `services/frontend/src/`) so the presenter can follow the screen-recording steps verbatim.
3. **Keep code snippets focused and presentation-ready:**
   - Select **4 to 7** of the most relevant snippets for this flow, ordered logically from entry point → business logic → persistence/messaging (or UI → API client → backend handler → service → repository).
   - Each snippet should be **10 to 35 lines** of verbatim code copied from the repo, with exact `path/to/file:startLine-endLine` citations.
   - Immediately after each snippet, write **1 to 2 concise sentences in Portuguese (pt-BR)** explaining *what* that code does and *why* it matters for this flow (avoid filler and unnecessary jargon).
4. **Highlight role/access context naturally:** For User Flows, specify which role/account to sign in with (or anonymous) and note what menu/routes are visible to that role.
5. **Do not modify application code.** Only write the output Markdown document if `OUTPUT_PATH` is provided.

## Required Document Structure (write headings and prose in Portuguese pt-BR)

### 1. Visão Geral do Fluxo
- **ID e Nome do Fluxo**
- **Tipo:** Fluxo de Usuário ou Fluxo de Produto
- **Ator / Papel(is):** Quem interage com o sistema (ou qual serviço em segundo plano executa)
- **Objetivo:** 2–3 frases explicando o valor deste fluxo para o usuário ou para o produto
- **Pré-requisitos e Preparação do Ambiente:** Comandos exatos para subir serviços, popular dados ou configurar variáveis de ambiente (ex.: `WORKER_CONCURRENCY`, contas/papéis de teste)

### 2. Roteiro Passo a Passo para Gravação de Tela
Passos numerados para seguir durante a gravação:
- Para **Fluxos de Usuário:** URL/rota exata para abrir, rótulos exatos de botões/campos para clicar ou preencher, o que muda visivelmente na tela e **1 frase de narração em português** para falar durante o passo.
- Para **Fluxos de Produto:** gatilhos exatos (terminal ou UI), comandos de log/banco/UI para manter visíveis durante a gravação, prova observável na tela e **1 frase de narração em português** para falar durante o passo.

### 3. Trechos de Código e Explicações
Para cada um dos 4–7 trechos:
- **Título do passo em português** (ex.: *"1. Pool limitado de goroutines no consumidor RabbitMQ"*)
- **Arquivo:** `` `path/to/file:start-end` ``
- **Bloco de código:** trecho verbatim copiado do repositório com tag de linguagem (`go`, `tsx`, `ts`, `js`, `yaml`, etc.)
- **Explicação (pt-BR):** 1–2 frases diretas explicando o que o código faz e por que ele é essencial neste fluxo.

### 4. Checklist da Gravação
3–5 confirmações visuais ou de log concretas para conferir antes de encerrar a gravação.
```
