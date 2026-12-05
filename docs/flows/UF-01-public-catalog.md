# UF-01: busca no catálogo e comparação de preços

## 1. Visão geral do fluxo

- ID e nome: UF-01, busca, filtros e comparação de preços no catálogo público.
- Tipo: fluxo de usuário.
- Ator: visitante anônimo, sem conta ou sessão iniciada.

O visitante encontra produtos e compara ofertas publicadas por lojas. Ele também consulta o histórico publicado e acessa a página da loja escolhida.

### Pré-requisitos e preparação do ambiente

Instale GNU Make, Docker Engine com Compose, Bash, OpenSSL e Python 3. Use as versões de Go, Node e npm indicadas em [desenvolvimento local](../local-development.md). Mantenha os repositórios do backend e do frontend nos caminhos indicados nessa página.

Na raiz do repositório de coordenação, execute:

```sh
make setup
make build
make run-db
make init-db
make seed-db
make verify-db
make run-all
```

Esses comandos preparam e iniciam o ambiente local. Em um banco existente, preserve as credenciais originais e siga as instruções de armazenamento existente em [desenvolvimento local](../local-development.md).

Antes de gravar, encontre no catálogo um produto com pelo menos duas ofertas publicadas, uma oferta elegível e observações publicadas no histórico. Uma oferta elegível tem preço aceito para a comparação atual. Escolha ofertas de lojas diferentes para tornar a comparação e o filtro de loja visíveis. Anote o nome, a marca, o modelo ou o GTIN completo desse produto e escolha uma loja com link acessível. GTIN é o identificador numérico comercial do produto.

A carga `make seed-db` cria produtos de exemplo e monitoramentos, mas não cria as ofertas e publicações necessárias para esta demonstração. Use dados publicados já existentes no ambiente ou prepare-os pelo fluxo de operação e coleta antes de gravar. Não há neste guia um comando de carga que garanta esses dados. Se aparecer “Nenhum produto publicado ainda.”, prepare os dados antes de continuar.

A URL padrão do frontend é `http://127.0.0.1:8080`. Use uma janela anônima para manter a sessão desconectada. A barra pública mostra “Catálogo”, “Entrar” e “Criar conta”. As áreas de monitoramento, notificações, grupos e operação exigem entrada.

## 2. Roteiro passo a passo para gravação de tela

1. Abra `http://127.0.0.1:8080/catalog` em uma janela anônima. Mostre o título “Catálogo” e a mensagem “Preços publicados, sem precisar entrar.” Narração: “O catálogo público pode ser consultado sem uma conta.”
2. Em “Buscar produto”, digite o nome, a marca, o modelo ou o GTIN completo do produto escolhido. Mostre a lista atualizada. Narração: “A busca encontra produtos pelo nome, pela marca, pelo modelo ou pelo GTIN completo.”
3. Limpe a busca e preencha “Marca” com a marca do produto. Mostre os resultados dessa marca. Narração: “O filtro de marca restringe os produtos apresentados.”
4. Em “Loja”, selecione uma loja com oferta para o produto. Em “Disponibilidade”, selecione “Disponível”. Mostre os resultados atualizados. Narração: “Os filtros de loja e disponibilidade ajudam a encontrar ofertas relevantes.”
5. Em “Ordenar”, selecione “Menor preço”. Mostre a ordem dos produtos e os preços visíveis. Narração: “A lista pode ser ordenada pelo menor preço elegível.”
6. Clique em “Limpar filtros” e abra o cartão do produto escolhido. A rota passa a ser `/catalog/<id-do-produto>`. Narração: “A página do produto reúne as ofertas publicadas para comparação.”
7. Mostre “Menor preço” e a seção “Ofertas”. Aponte a loja, o preço, a disponibilidade e as marcas “Elegível” ou “Fora da disputa”. Narração: “A comparação destaca o menor preço elegível e mostra as condições das ofertas.”
8. Role até “Histórico de preços” e mostre as observações publicadas. Em “Loja” ou “Oferta”, selecione um valor com histórico e mostre a lista atualizada. Narração: “O histórico permite consultar preços publicados por oferta ou loja.”
9. Volte à seção “Ofertas” e clique em “Ver na loja ↗” na oferta escolhida. Mostre a nova aba aberta no endereço da loja. Narração: “O link leva o visitante à página da oferta na loja.”

Se uma busca não retornar resultados, a tela mostra “Nenhum produto encontrado com esses filtros.” Use “Limpar filtros” ou “Ver todos os produtos” para voltar à lista. Se o histórico estiver vazio para os filtros escolhidos, a tela mostra “Nenhuma observação publicada.”

## 3. Trechos de código e explicações

### 1. Atualização da lista a partir dos filtros

Arquivo: `services/frontend/src/catalog/CatalogPage.tsx:102-119`

```tsx
  useEffect(() => {
    const request = new AbortController()
    setLoading(true)
    setNotice('')
    void catalogAPI.products(request.signal, {
      q: q.trim(), brand: brand.trim(), store, availability, sort, cursor: currentCursor, limit: pageSize,
    }).then((page) => {
      if (request.signal.aborted) return
      setItems(page.items)
      setNextCursor(page.nextCursor ?? null)
      setLoading(false)
    }, (error) => {
      if (request.signal.aborted) return
      setNotice(explainError(error, 'Não foi possível carregar o catálogo.'))
      setLoading(false)
    })
    return () => request.abort()
  }, [q, brand, store, availability, sort, currentCursor, pageSize])
```

A página solicita produtos sempre que a busca, os filtros, a ordenação ou a página mudam. O cancelamento evita aplicar uma resposta depois que a consulta anterior perde validade.

### 2. Parâmetros e rotas públicas

Arquivo: `services/frontend/src/catalog/api.ts:96-118`

```ts
function catalogQuery(filter: CatalogQuery) {
  const params = new URLSearchParams()
  if (filter.cursor) params.set('cursor', filter.cursor)
  if (filter.limit !== undefined) params.set('limit', String(filter.limit))
  if (filter.q) params.set('q', filter.q)
  if (filter.brand) params.set('brand', filter.brand)
  if (filter.store) params.set('store', filter.store)
  if (filter.availability) params.set('availability', filter.availability)
  if (filter.sort) params.set('sort', filter.sort)
  const text = params.toString()
  return text ? `?${text}` : ''
}

export const catalogAPI = {
  products: (signal: AbortSignal, filter: CatalogQuery = {}) =>
    publicRequest<ProductPage>(`/api/v1/catalog/products${catalogQuery(filter)}`, signal),
  stores: (signal: AbortSignal, cursor?: string, limit?: number) =>
    publicRequest<StorePage>(`/api/v1/catalog/stores${query(cursor, limit)}`, signal),
  compare: (id: string, signal: AbortSignal) =>
    publicRequest<Comparison>(`/api/v1/catalog/products/${encodeURIComponent(id)}`, signal),
  history: (id: string, signal: AbortSignal, filter: HistoryQuery = {}) =>
    publicRequest<HistoryPage>(`/api/v1/catalog/products/${encodeURIComponent(id)}/history${historyQuery(filter)}`, signal),
}
```

O cliente transforma os filtros em parâmetros de URL e chama as rotas públicas do catálogo. As rotas separadas fornecem produtos, lojas, comparação e histórico.

### 3. Entrada da comparação na API

Arquivo: `services/backend/internal/catalog/handlers/public.go:80-90`

```go
func (h PublicHandler) Compare(c *echo.Context) error {
	id, err := requests.BindProductPath(c)
	if err != nil {
		return catalogReadError(c, catalog.ErrInvalidInput)
	}
	result, err := h.store.Compare(c.Request().Context(), id, time.Now().UTC())
	if err != nil {
		return catalogReadError(c, err)
	}
	return c.JSON(200, result)
}
```

O handler valida o identificador do produto e chama o serviço de comparação. Ele retorna o resultado em JSON para a interface.

### 4. Escolha do menor preço elegível

Arquivo: `services/backend/internal/catalog/services/public.go:64-90`

```go
	seen := make(map[bson.ObjectID]bool)
	var lowest int64
	for _, row := range rows {
		if seen[row.OfferID] {
			continue
		}
		seen[row.OfferID] = true
		evaluation := repositories.CurrentPriceEvaluation{
			CurrentSource: row.CurrentSource,
			CollectedAt:   row.CollectedAt.UTC(),
			Availability:  row.Availability,
			PriceCents:    row.PriceCents,
		}
		freshness, eligible := evaluation.Freshness(now), evaluation.Eligible(now)
		offer := assemblers.Offer(row, freshness, eligible)
		result.Offers = append(result.Offers, offer)
		if !eligible {
			continue
		}
		if len(result.BestOfferIDs) == 0 || offer.Price.AmountCents < lowest {
			lowest = offer.Price.AmountCents
			result.BestOfferIDs = []string{offer.ID}
		} else if offer.Price.AmountCents == lowest {
			result.BestOfferIDs = append(result.BestOfferIDs, offer.ID)
		}
	}
	return result
```

O serviço avalia cada oferta e reúne as que participam da comparação. Ele guarda todos os identificadores empatados no menor preço elegível.

### 5. Leitura das publicações no catálogo

Arquivo: `services/backend/internal/catalog/repositories/public_store.go:266-280`

```go
	pipeline := publishedPipeline(productMatch(query))
	pipeline = append(pipeline,
		// One row per offer: its latest visible observation.
		bson.D{{Key: "$sort", Value: bson.D{
			{Key: "_id", Value: 1}, {Key: "offer._id", Value: 1},
			{Key: "observation.collected_at", Value: -1}, {Key: "observation._id", Value: -1},
		}}},
		bson.D{{Key: "$group", Value: bson.D{
			{Key: "_id", Value: bson.D{{Key: "product", Value: "$_id"}, {Key: "offer", Value: "$offer._id"}}},
			{Key: "latest", Value: bson.D{{Key: "$first", Value: "$$ROOT"}}},
		}}},
		bson.D{{Key: "$replaceRoot", Value: bson.D{{Key: "newRoot", Value: "$latest"}}}},
		bson.D{{Key: "$addFields", Value: bson.D{
			{Key: "eligible", Value: eligibleExpression(asOf)},
			{Key: "matched", Value: matchedExpression(query.Store, query.Availability)},
```

A consulta parte dos dados publicados e seleciona a observação visível mais recente de cada oferta. Ela calcula a elegibilidade e aplica os critérios de loja e disponibilidade.

### 6. Filtros do histórico publicado

Arquivo: `services/backend/internal/catalog/repositories/public_store.go:480-504`

```go
	product = id.Hex()
	filters := requests.CanonicalFilters(map[string]string{
		"offerId":      query.OfferID,
		"store":        query.Store,
		"availability": query.Availability,
		"from":         formatQueryTime(query.From),
		"to":           formatQueryTime(query.To),
	})
	pipeline := publishedPipeline(bson.D{{Key: "_id", Value: id}})
	if query.OfferID != "" {
		offer, _ := bson.ObjectIDFromHex(query.OfferID)
		pipeline = append(pipeline, bson.D{{Key: "$match", Value: bson.D{{Key: "offer._id", Value: offer}}}})
	}
	if query.Store != "" {
		pipeline = append(pipeline, bson.D{{Key: "$match", Value: bson.D{{Key: "offer.source_id", Value: query.Store}}}})
	}
	if query.Availability != "" {
		pipeline = append(pipeline, bson.D{{Key: "$match", Value: bson.D{{Key: "observation.availability", Value: query.Availability}}}})
	}
	if query.From != nil {
		pipeline = append(pipeline, bson.D{{Key: "$match", Value: bson.D{{Key: "observation.collected_at", Value: bson.D{{Key: "$gte", Value: *query.From}}}}}})
	}
	if query.To != nil {
		pipeline = append(pipeline, bson.D{{Key: "$match", Value: bson.D{{Key: "observation.collected_at", Value: bson.D{{Key: "$lt", Value: *query.To}}}}}})
	}
```

O repositório parte das publicações do produto e aplica os filtros de oferta, loja, disponibilidade e período. O início do período é inclusivo e o fim é exclusivo.

## 4. Checklist da gravação

- [ ] A barra pública e o catálogo aparecem sem sessão iniciada.
- [ ] A busca e os filtros atualizam a lista de produtos.
- [ ] A comparação mostra pelo menos duas ofertas e destaca um menor preço elegível.
- [ ] O histórico mostra observações publicadas para o produto escolhido.
- [ ] O link “Ver na loja ↗” abre a página da oferta em outra aba.
