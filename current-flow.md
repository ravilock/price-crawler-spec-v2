You are preparing a video-recording and code-walkthrough guide for one specific flow of the Price Crawler v2 repository.

## Input
- **FLOW:** UF-05
- **OUTPUT_PATH (optional):** /home/raylok/projects/price-crawler-v2/docs/flows/FLOW_NAME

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

