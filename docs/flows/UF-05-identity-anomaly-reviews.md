# UF-05: Revisões de identidade e anomalia

## 1. Visão Geral do Fluxo

- ID e nome: UF-05, Revisões de identidade e anomalia com evidência observada.
- Tipo: Fluxo de Usuário.
- Ator: pessoa com papel `manager` ou `admin` no cliente `price-crawler-api`.
- Objetivo: A pessoa analisa revisões geradas pelas coletas e registra uma decisão. A tela mostra os dados disponíveis da observação para apoiar essa decisão.

### Pré-requisitos e preparação do ambiente

Instale Docker Engine com Compose, GNU Make, Bash, OpenSSL, Python 3 e as versões de Go, Node e npm indicadas em [desenvolvimento local](../local-development.md). Mantenha os projetos de aplicação em `services/backend/` e `services/frontend/`. Execute os comandos abaixo na raiz do repositório para um ambiente novo:

```sh
make setup
make build
make run-db
make init-db
make seed-db
make verify-db
make run-all
```

Para um ambiente existente, siga as instruções de [desenvolvimento local](../local-development.md) e preserve os dados e credenciais. A interface local usa `http://127.0.0.1:8080`.

Use uma conta existente com o papel indicado. Para criar contas de teste, inicie a aplicação com o administrador local padrão `local_identity_admin` e execute:

```sh
python3 scripts/setup-t061-accounts.py
```

O script usa `.secrets/keycloak-admin-password` e cria ou atualiza quatro contas. Ele redefine as senhas e os papéis dessas contas. Para este roteiro, use `t061.manager@example.com` e `T061-manager-pass`.

Prepare uma revisão pendente de identidade e outra de anomalia com observações disponíveis. Para aprovar a identidade, separe um produto existente e evidência compatível com seus dados. Para mostrar os dois resultados, use revisões pendentes distintas. As decisões alteram os dados e não podem ser trocadas depois de registradas.

A carga inicial não garante essas revisões. Elas dependem de coletas e dos dados existentes. Use um ambiente de demonstração com registros apropriados. Se faltar uma revisão, informe a limitação na gravação e não simule o resultado. Para demonstrar a ausência de observação na interface, use somente uma revisão já existente nesse estado. O teste `TestReviewObservationPreviewEndToEnd` em `services/backend/tests/integration/catalog_review_e2e_test.go` também cobre essa condição em um ambiente isolado.

## 2. Roteiro Passo a Passo para Gravação de Tela

1. Abra `http://127.0.0.1:8080`, clique em “Entrar” e use a conta preparada. Mostre “Operação” no menu. Narração: “A conta de gerente tem acesso às revisões da operação.”
2. Clique em “Operação” e depois em “Revisões”, ou abra `http://127.0.0.1:8080/operations/reviews`. Mostre as seções “Painel”, “Fontes”, “Ofertas”, “Produtos”, “Revisões” e “Execuções”. Narração: “A lista reúne revisões que precisam de análise.”
3. Em “Tipo”, selecione “Identidade”. Em “Situação”, selecione “Pendentes”. Em “Domínio”, informe o domínio de uma loja com revisão preparada. Mostre a lista filtrada. Limpe o domínio se precisar ampliar a busca. Narração: “Os filtros ajudam a encontrar revisões por tipo, situação e loja.”
4. Clique em “Identidade” para abrir a revisão. Mostre “Situação”, “Motivo”, “Oferta” e os campos disponíveis em “Evidência observada”. A prévia pode mostrar “Título”, “Marca”, “Modelo”, “GTIN”, “Variante”, “Embalagem”, “Disponibilidade”, “Preço” e “Coletado em”. Narração: “A evidência observada mostra os dados salvos pela coleta.”
5. Em “Decisão”, escolha “Aprovar” em “Resultado” e preencha “Motivo”. Selecione o produto correspondente. Em “Evidência”, escolha “GTIN” ou “Marca e modelo” e preencha “Referência” e os campos observados correspondentes. Preencha “Variante observada”, “Embalagem observada” e “Unidades” com os dados compatíveis. Clique em “Registrar decisão” e mostre “Aprovada” e a “Publicação” retornada. Narração: “A aprovação de identidade registra o produto e a evidência que sustenta a ligação.”
6. Clique em “Voltar às revisões”. Em “Tipo”, selecione “Anomalia” e mantenha “Pendentes” em “Situação”. Abra uma revisão e mostre os dados disponíveis em “Evidência observada”. Em “Decisão”, escolha “Recusar”, preencha “Motivo” e clique em “Registrar decisão”. Mostre “Recusada” e “Sem publicação”. Narração: “A recusa registra a decisão e mantém a observação sem publicação.”
7. Se existir uma revisão sem a observação salva, abra seu detalhe e mostre que a revisão continua acessível sem a seção “Evidência observada”. Se não existir, mostre o teste indicado nos pré-requisitos e informe que essa condição não foi demonstrada na interface. Narração: “A revisão continua acessível mesmo quando a observação não está disponível.”
8. Volte à lista e altere “Situação” para “Aprovadas” e depois para “Recusadas”. Abra as revisões usadas e mostre o estado persistido após atualizar a página. Narração: “As decisões registradas permanecem disponíveis para consulta.”

## 3. Trechos de Código e Explicações

### 1. Filtros da lista

Arquivo: `services/frontend/src/operations/OperationsPage.tsx:870-891`

```tsx
      <div className="panel stack">
        <label className="field" htmlFor="review-kind">
          Tipo
          <select id="review-kind" value={kind} onChange={(event) => { setLoading(true); setItems([]); setCursor(null); setKind(event.target.value) }}>
            <option value="">Todos</option>
            <option value="identity">Identidade</option>
            <option value="anomaly">Anomalia</option>
          </select>
        </label>
        <label className="field" htmlFor="review-status">
          Situação
          <select id="review-status" value={status} onChange={(event) => { setLoading(true); setItems([]); setCursor(null); setStatus(event.target.value) }}>
            <option value="">Todas</option>
            <option value="pending">Pendentes</option>
            <option value="approved">Aprovadas</option>
            <option value="rejected">Recusadas</option>
          </select>
        </label>
        <label className="field" htmlFor="review-domain">
          Domínio
          <input id="review-domain" placeholder="loja.exemplo" value={domain} onChange={(event) => { setLoading(true); setItems([]); setCursor(null); setDomain(event.target.value) }} />
        </label>
```

A interface oferece filtros por tipo, situação e domínio. Cada alteração atualiza a consulta da lista.

### 2. Envio da decisão

Arquivo: `services/frontend/src/operations/OperationsPage.tsx:977-1004`

```tsx
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!review || pending || !reason.trim()) return
    const unitCount = Number(units)
    const identity = decision === 'approve' && review.kind === 'identity'
    if (identity && !isObjectId(productId)) {
      setNotice('Selecione um produto válido para aprovar a identidade.')
      return
    }
    if (identity && (!Number.isInteger(unitCount) || unitCount < 1)) {
      setNotice('Informe um número inteiro positivo de unidades.')
      return
    }
    setPending(true)
    setNotice('')
    try {
      setReview(await api.decide(id, {
        decision,
        reason: reason.trim(),
        ...(identity ? {
          productId,
          evidenceMethod: method,
          evidenceReference: reference.trim(),
          ...(method === 'gtin' ? { observedGtin: gtin.trim() } : { observedBrand: brand.trim(), observedModel: model.trim() }),
          observedVariant: { description: variant.trim() },
          observedPackaging: { description: packaging.trim(), unitCount },
        } : {}),
      }, new AbortController().signal))
```

A interface exige um motivo e inclui os dados de identidade quando a pessoa aprova esse tipo de revisão. Ela envia a decisão ao serviço.

### 3. Chamadas da interface

Arquivo: `services/frontend/src/operations/api.ts:181-190`

```ts
    products: (signal: AbortSignal, filter: { q?: string; cursor?: string; limit?: number } = {}) =>
      request<Page<CatalogProduct & { gtin?: string }>>(`${root}/products${pageQuery(filter.cursor, { q: filter.q ?? '' }, filter.limit)}`, signal),
    createProduct: (id: string, body: ProductInput, signal: AbortSignal) =>
      request<CatalogProduct & { gtin?: string }>(`${root}/products/${encodeURIComponent(id)}`, signal, 'PUT', body),
    reviews: (signal: AbortSignal, filter: { kind?: string; status?: string; domain?: string; cursor?: string; limit?: number }) =>
      request<Page<Review>>(`${root}/reviews${pageQuery(filter.cursor, { kind: filter.kind ?? '', status: filter.status ?? '', domain: filter.domain ?? '' }, filter.limit)}`, signal),
    review: (id: string, signal: AbortSignal) =>
      request<Review>(`${root}/reviews/${encodeURIComponent(id)}`, signal),
    decide: (id: string, body: ReviewDecision, signal: AbortSignal) =>
      request<Review>(`${root}/reviews/${encodeURIComponent(id)}/decision`, signal, 'PUT', body),
```

O cliente consulta a lista e os detalhes de revisão. Ele envia a decisão por uma requisição PUT.

### 4. Tratamento da requisição de detalhes

Arquivo: `services/backend/internal/catalog/handlers/reviews.go:71-84`

```go
func (h ReviewHandler) Get(c *echo.Context) error {
	review, err := h.service.GetReview(c.Request().Context(), c.Param("id"))
	switch {
	case err == nil:
	case errors.Is(err, catalog.ErrInvalidInput):
		return writeCatalogError(c, "invalid_input", nil, "", nil)
	case errors.Is(err, catalog.ErrNotFound):
		return writeCatalogError(c, "review_not_found", nil, "", nil)
	default:
		return writeCatalogError(c, "temporarily_unavailable", nil, "", nil)
	}
	c.Response().Header().Set("Cache-Control", "no-store")
	return c.JSON(http.StatusOK, review)
}
```

O servidor consulta a revisão e traduz erros para a resposta HTTP. Ele impede o armazenamento da resposta em cache.

### 5. Observação ausente

Arquivo: `services/backend/internal/catalog/services/reviews.go:82-103`

```go
func (s *ReviewService) GetReview(ctx context.Context, id string) (catalog.Review, error) {
	if !observationID.MatchString(id) {
		return catalog.Review{}, catalog.ErrInvalidInput
	}
	record, err := s.reviews.GetReview(ctx, id)
	if err != nil {
		if errors.Is(err, models.ErrRecordMissing) {
			return catalog.Review{}, catalog.ErrNotFound
		}
		return catalog.Review{}, err
	}
	view := assemblers.Review(record)
	observation, err := s.reviews.ObservationForReview(ctx, record.ObservationID, record.OfferID)
	if err != nil {
		if !errors.Is(err, models.ErrRecordMissing) {
			return catalog.Review{}, err
		}
		return view, nil
	}
	view.ObservationPreview = assemblers.ObservationPreview(observation)
	return view, nil
}
```

O serviço inclui a prévia quando encontra a observação. Se ela estiver ausente, ele ainda retorna a revisão.

### 6. Dados da prévia

Arquivo: `services/backend/internal/catalog/assemblers/reviews.go:34-50`

```go
// ObservationPreview renders the bounded observation facts for a review
// detail. It never exposes raw evidence or actor identifiers. A missing
// identity section is omitted.
func ObservationPreview(observation models.ReviewObservation) *catalog.ObservationPreview {
	preview := &catalog.ObservationPreview{
		Identity:     observationIdentity(observation.IdentityEvidence),
		Availability: observation.Availability,
	}
	if !observation.CollectedAt.IsZero() {
		collected := observation.CollectedAt.UTC()
		preview.CollectedAt = &collected
	}
	if observation.PriceCents != nil {
		preview.Price = &catalog.Price{AmountCents: *observation.PriceCents, Currency: "BRL", PaymentCondition: observation.PaymentCondition}
	}
	return preview
}
```

A prévia contém identidade, disponibilidade, data e preço quando disponíveis. Ela não expõe a evidência bruta.

### 7. Registro da decisão

Arquivo: `services/backend/internal/catalog/services/reviews.go:169-193`

```go
	now := s.now()
	prepared := saved
	prepared.Actor = actor.Hex()
	prepared.DecidedAt = now.UTC()
	prepared.Reason = strings.TrimSpace(input.Reason)
	if input.Decision == catalog.ReviewDecisionReject {
		prepared.Status = models.ReviewStatusRejected
		prepared.PublicationEffect = models.PublicationEffectNone
	} else {
		plan, err := s.planApproval(ctx, prepared, input, now)
		if err != nil {
			return catalog.Review{}, err
		}
		prepared.Status = models.ReviewStatusApproved
		prepared.PublicationEffect = plan.effect
		prepared.ProductID = plan.productID
		prepared.Observed = plan.observed
		prepared.EvidenceMethod = plan.evidenceMethod
		prepared.EvidenceReference = plan.evidenceReference
	}
	// The atomic gate records the one final decision. Only the winner applies
	// public-data side effects.
	matched, err := s.reviews.FinalizeReview(ctx, rawID, reviewFinalFields(prepared))
	if err != nil {
		return catalog.Review{}, err
```

O serviço prepara o resultado e registra a decisão final por uma operação atômica. Esse registro controla qual decisão pode produzir efeitos nos dados públicos.

## 4. Checklist da Gravação

- A conta de gerente ou administrador abre “Revisões”.
- Os filtros mostram revisões do tipo e da situação escolhidos.
- O detalhe mostra a evidência disponível ou permanece acessível sem ela.
- Uma revisão mostra “Aprovada” e outra mostra “Recusada” após atualizar a página.
- A revisão recusada mostra “Sem publicação”.
