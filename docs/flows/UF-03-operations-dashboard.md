# UF-03: Painel de operações, busca e execuções salvas

## 1. Visão Geral do Fluxo

- ID e nome: UF-03, Painel de operações, busca e execuções salvas.
- Tipo: Fluxo de Usuário.
- Ator: pessoa com o papel `manager` ou `admin` no cliente `price-crawler-api`.
- Objetivo: A pessoa acompanha ofertas, coletas e revisões no painel. Ela usa os filtros para investigar registros e consultar o resultado de uma execução salva.

### Pré-requisitos e Preparação do Ambiente

Use Docker Engine com Compose, GNU Make, Bash, OpenSSL, Python 3 e as versões de Go, Node e npm indicadas em [desenvolvimento local](../local-development.md). Execute os comandos na raiz do repositório de coordenação. Os diretórios `services/backend/` e `services/frontend/` precisam conter os projetos correspondentes.

Para um ambiente local novo, execute:

```sh
make setup
make build
make run-db
make init-db
make seed-db
make verify-db
make run-all
```

Em um ambiente existente, preserve as credenciais e os dados. Consulte [desenvolvimento local](../local-development.md) antes de inicializar ou popular novamente o banco.

Com a aplicação iniciada e o administrador local padrão `local_identity_admin`, prepare as contas de teste:

```sh
python3 scripts/setup-t061-accounts.py
```

O script usa `.secrets/keycloak-admin-password` e cria ou atualiza quatro contas de teste. Ele redefine as senhas dessas contas e atribui seus papéis. Se precisar preservar as senhas atuais, não execute o script. Para este roteiro, entre com `t061.manager@example.com` e `T061-manager-pass`. Uma conta `admin` também pode acessar o fluxo.

A carga inicial não garante ofertas, coletas falhadas ou execuções salvas. Prepare ofertas e execuções pelo fluxo operacional antes da gravação, conforme o [roteiro T061](../../specs/006-operations-and-acceptance/t061-runbook.md). Uma revisão de anomalia controlada pode ser preparada com o comando abaixo, na raiz do repositório e com o banco iniciado:

```sh
bash scripts/seed-t061-controlled.sh
```

Esse comando grava dados de demonstração no banco. Ele não garante todos os tipos de contagem nem uma execução salva. Use registros existentes para os demais passos. As contagens podem ser zero, e as listas podem estar vazias.

## 2. Roteiro Passo a Passo para Gravação de Tela

1. Abra `http://127.0.0.1:8080`, clique em “Entrar” e use a conta `manager` preparada. Mostre “Operação” no menu. Narração: “Esta conta de gerente tem acesso às ferramentas de operação.”
2. Clique em “Operação” ou abra `http://127.0.0.1:8080/operations`. Mostre “Painel”, “Fontes”, “Ofertas”, “Produtos”, “Revisões” e “Execuções”. Narração: “O painel reúne os indicadores e as áreas de trabalho da operação.”
3. Deixe “Domínio” vazio e “Situação” em “Todas”. Mostre “Dados em” e os quatro cartões: “Ofertas atuais”, “Ofertas expiradas”, “Coletas falhadas” e “Revisões pendentes”. Narração: “Os cartões mostram as contagens calculadas para o momento da consulta.”
4. Informe em “Domínio” o domínio de uma fonte existente. Selecione “Ofertas atuais” em “Situação” e mostre o cartão filtrado. Volte para “Todas”. Narração: “Eu posso limitar as contagens por domínio e escolher uma situação.”
5. Clique em “Ofertas atuais” e mostre a lista com “Preço” em “Atual”. Volte ao “Painel”, clique em “Ofertas expiradas” e mostre “Preço” em “Expirado”. O domínio informado acompanha os links. Narração: “Cada contagem abre a lista correspondente com o filtro aplicado.”
6. Volte ao “Painel” e clique em “Coletas falhadas”. Mostre “Operação” em “Coleta de produto” e “Situação” em “Falhou”. Volte ao “Painel”, clique em “Revisões pendentes” e mostre a lista filtrada. Narração: “As coletas falhadas e as revisões pendentes também levam às suas listas.”
7. Abra “Ofertas” em `http://127.0.0.1:8080/operations/offers`. Limpe os filtros anteriores e digite parte do título ou da URL de uma oferta existente em “Buscar”. Mostre a lista atualizada e, se necessário, “Nenhuma oferta neste filtro.” Narração: “A busca ajuda a localizar uma oferta pelo título ou pela URL.”
8. Abra “Produtos” em `http://127.0.0.1:8080/operations/products`. Em “Buscar produto”, digite parte de um título, marca, modelo ou GTIN existente. Mostre o resultado ou “Nenhum produto neste filtro.” Narração: “A busca de produtos aceita diferentes dados de identificação.”
9. Abra “Execuções” em `http://127.0.0.1:8080/operations/jobs`. Limpe os filtros e clique no identificador abreviado de uma execução salva. Mostre “Operação”, “Situação” e “Tentativas”, além dos demais campos disponíveis. Se a lista estiver vazia, aparecerá “Nenhuma execução neste filtro.” Narração: “O detalhe apresenta o estado e o resultado registrados para a execução.”
10. Clique em “Atualizar status” no detalhe. Mostre os dados retornados após a atualização. Narração: “Eu posso consultar novamente a situação da execução salva.”

## 3. Trechos de Código e Explicações

### 1. Contagens e links no painel

Arquivo: `services/frontend/src/operations/OperationsPage.tsx:106-118`

```tsx
const dashboardOrder: Array<{ key: 'freshOffers' | 'expiredOffers' | 'failedCollections' | 'pendingReviews'; label: string }> = [
  { key: 'freshOffers', label: 'Ofertas atuais' },
  { key: 'expiredOffers', label: 'Ofertas expiradas' },
  { key: 'failedCollections', label: 'Coletas falhadas' },
  { key: 'pendingReviews', label: 'Revisões pendentes' },
]

// detailLink maps an API detail path to the matching in-app route, so the
// dashboard link carries the same query as its count.
function detailLink(path: string) {
  const prefix = '/api/v1/operations/catalog'
  return path.startsWith(prefix) ? operationsPath + path.slice(prefix.length) : path
}
```

A interface define os quatro cartões e transforma cada caminho da API em uma rota da aplicação. Assim, o link preserva os filtros associados à contagem.

### 2. Solicitações da interface

Arquivo: `services/frontend/src/operations/api.ts:149-163`

```ts
const root = '/api/v1/operations/catalog'

export function operationsAPI(client: Pick<Keycloak, 'token'>, expire: () => void) {
  const request = authorizedRequest(client, expire)
  const empty = { 'Idempotency-Key': '' }
  return {
    sources: (signal: AbortSignal, cursor?: string, limit?: number) =>
      request<Page<OperatorSource>>(`${root}/sources${pageQuery(cursor, undefined, limit)}`, signal),
    offers: (signal: AbortSignal, filter: { q?: string; domain?: string; status?: string; freshness?: string; cursor?: string; limit?: number } = {}) =>
      request<Page<OperatorOffer>>(`${root}/offers${pageQuery(filter.cursor, { q: filter.q ?? '', domain: filter.domain ?? '', status: filter.status ?? '', freshness: filter.freshness ?? '' }, filter.limit)}`, signal),
    dashboard: (signal: AbortSignal, filter: { domain?: string; status?: string } = {}) =>
      request<OperatorDashboard>(`${root}/dashboard${pageQuery(undefined, { domain: filter.domain ?? '', status: filter.status ?? '' })}`, signal),
    jobs: (signal: AbortSignal, filter: { domain?: string; status?: string; operation?: string; cursor?: string; limit?: number } = {}) =>
      request<Page<CollectionJob>>(`${root}/jobs${pageQuery(filter.cursor, { domain: filter.domain ?? '', status: filter.status ?? '', operation: filter.operation ?? '' }, filter.limit)}`, signal),
    offer: (id: string, signal: AbortSignal) =>
```

O cliente envia os filtros para as rotas de ofertas, painel e execuções. Essas chamadas alimentam as telas usadas na gravação.

### 3. Rotas protegidas

Arquivo: `services/backend/internal/httpapi/catalog.go:33-47`

```go
func RegisterOperatorProducts(server *echo.Echo, store OperatorProducts, verify identity.VerifyAccessToken, profiles identity.ProfileStore, logger *slog.Logger) {
	RegisterOperatorProductsHandler(server, handlers.NewOperatorProducts(store), verify, profiles, logger)
}

func RegisterOperatorProductsHandler(server *echo.Echo, handler *handlers.OperatorProductHandler, verify identity.VerifyAccessToken, profiles identity.ProfileStore, logger *slog.Logger) {
	group := server.Group("/api/v1/operations/catalog", identity.AuthenticateToken(verify), identity.AuthorizeCatalogProfile(profiles, logger))
	group.GET("/dashboard", handler.Dashboard)
	group.GET("/sources", handler.ListSources)
	group.GET("/offers", handler.ListOffers)
	group.GET("/offers/:id", handler.GetOffer)
	group.POST("/offers", handler.RegisterOffer)
	group.PUT("/offers/:id/link", handler.ApproveLink)
	group.GET("/products", handler.ListProducts)
	group.PUT("/products/:id", handler.CreateProduct)
}
```

O servidor exige autenticação e autorização para as rotas de operação. Ele encaminha as leituras do painel, das ofertas e dos produtos aos seus respectivos handlers.

### 4. Leitura do painel

Arquivo: `services/backend/internal/catalog/handlers/operator.go:190-200`

```go
func (h OperatorProductHandler) Dashboard(c *echo.Context) error {
	domain, status, err := requests.BindDashboardQuery(c)
	if err != nil {
		return writeCatalogError(c, "invalid_input", nil, "", nil)
	}
	dashboard, err := h.store.Dashboard(c.Request().Context(), domain, status)
	if err != nil {
		return catalogReadError(c, err)
	}
	return c.JSON(http.StatusOK, dashboard)
}
```

O handler interpreta os filtros e solicita o painel ao serviço. Ele devolve as contagens ou uma resposta de erro.

### 5. Contagens e destinos filtrados

Arquivo: `services/backend/internal/catalog/services/operator.go:50-74`

```go
func (s *Operator) Dashboard(ctx context.Context, domain, status string) (catalog.OperatorDashboard, error) {
	status = strings.ToLower(strings.TrimSpace(status))
	switch status {
	case "", "current", "expired", "failed", "pending":
	default:
		return catalog.OperatorDashboard{}, catalog.ErrInvalidInput
	}
	domain = strings.ToLower(strings.TrimSpace(domain))
	asOf := s.now()
	counts, err := s.DashboardCounts(ctx, domain, asOf)
	if err != nil {
		return catalog.OperatorDashboard{}, err
	}
	dashboard := catalog.OperatorDashboard{AsOf: asOf.UTC().Format(time.RFC3339)}
	const base = "/api/v1/operations/catalog"
	domainQuery := ""
	if domain != "" {
		domainQuery = "&domain=" + url.QueryEscape(domain)
	}
	entries := map[string]*catalog.OperatorCount{
		"current": {Count: counts.FreshOffers, DetailPath: base + "/offers?freshness=current" + domainQuery},
		"expired": {Count: counts.ExpiredOffers, DetailPath: base + "/offers?freshness=expired" + domainQuery},
		"failed":  {Count: counts.FailedCollections, DetailPath: base + "/jobs?operation=product_retrieval&status=failed" + domainQuery},
		"pending": {Count: counts.PendingReviews, DetailPath: base + "/reviews?status=pending" + domainQuery},
	}
```

O serviço valida os filtros e consulta as contagens. Ele associa cada contagem a uma lista com os filtros correspondentes.

### 6. Consulta de execuções salvas

Arquivo: `services/backend/internal/catalog/services/job_service.go:99-118`

```go
// ListJobs returns one page of the operator job list. The filters use the same
// predicates as the dashboard counts.
func (s *JobService) ListJobs(ctx context.Context, query catalog.JobListQuery) (catalog.JobPage, error) {
	if query.Status != "" && !isOperatorJobStatus(query.Status) {
		return catalog.JobPage{}, catalog.ErrInvalidInput
	}
	if query.Operation != "" && !isOperatorJobOperation(query.Operation) {
		return catalog.JobPage{}, catalog.ErrInvalidInput
	}
	now := s.now()
	jobs, next, err := s.jobs.ListJobs(ctx, query, now)
	if err != nil {
		return catalog.JobPage{}, err
	}
	page := catalog.JobPage{Items: []catalog.CollectionJobView{}, NextCursor: next}
	for _, job := range jobs {
		page.Items = append(page.Items, collectionJobView(job, now))
	}
	return page, nil
}
```

O serviço valida os filtros e consulta as execuções armazenadas. Ele prepara os registros para exibição na lista.

## 4. Checklist da Gravação

- Os quatro cartões e o horário dos dados aparecem no painel.
- Os links abrem ofertas, execuções e revisões com os filtros correspondentes.
- As buscas de ofertas e produtos mostram resultados ou o estado vazio.
- O detalhe de uma execução salva mostra operação, situação e tentativas.
