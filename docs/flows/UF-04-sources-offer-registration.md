# UF-04: Fontes, cadastro de ofertas e ligação de produtos

## 1. Visão Geral do Fluxo

- ID e nome: UF-04, Fontes, cadastro de ofertas, criação de produtos e ligação manual.
- Tipo: Fluxo de Usuário.
- Ator: pessoa com o papel `manager` ou `admin` no cliente `price-crawler-api`.
- Objetivo: A pessoa registra uma oferta de uma fonte aprovada e a associa a um produto do catálogo. Ela também solicita uma coleta e pode reativar uma oferta pausada.

### Pré-requisitos e Preparação do Ambiente

Use Docker Engine com Compose, GNU Make, Bash, OpenSSL, Python 3 e as versões de Go, Node e npm indicadas em [desenvolvimento local](../local-development.md). Execute os comandos na raiz do repositório. Os diretórios `services/backend/` e `services/frontend/` precisam conter os projetos correspondentes.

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

Em um ambiente existente, consulte [desenvolvimento local](../local-development.md) antes de inicializar ou popular novamente o banco. Preserve os dados e as credenciais existentes.

Com a aplicação iniciada e o administrador local padrão `local_identity_admin`, execute o comando abaixo para preparar contas de teste:

```sh
python3 scripts/setup-t061-accounts.py
```

O script usa `.secrets/keycloak-admin-password`, cria ou atualiza quatro contas e redefine suas senhas e papéis. Se precisar preservar essas senhas, use uma conta existente. Para este roteiro, use `t061.manager@example.com` e `T061-manager-pass`. Uma conta com o papel `admin` também pode executar o fluxo.

Prepare uma fonte ativa e aprovada, com capacidade disponível, e uma URL de produto aceita pela política dessa fonte. Separe os dados reais do produto e a referência que comprova sua identidade. A carga inicial não garante uma fonte aprovada nem uma oferta pausada. Um administrador do projeto com acesso administrativo ao MongoDB pode aplicar uma política aprovada conforme [política de fontes](../catalog-source-policy.md). O [roteiro T061](../../specs/006-operations-and-acceptance/t061-runbook.md) descreve uma fonte usada em uma demonstração anterior, mas não garante que ela esteja disponível no seu ambiente.

Para demonstrar a reativação, use uma oferta pausada existente e seu identificador. O repositório não fornece uma carga de demonstração que garanta esse estado. Não provoque um bloqueio de uma loja para criar a pausa. Se não houver oferta pausada, registre essa limitação e omita o passo de reativação.

## 2. Roteiro Passo a Passo para Gravação de Tela

1. Abra `http://127.0.0.1:8080`, clique em “Entrar” e entre com a conta preparada. Mostre “Operação” no menu. Narração: “Esta conta de gerente tem acesso às ferramentas de operação.”
2. Abra `http://127.0.0.1:8080/operations/sources` ou clique em “Operação” e depois em “Fontes”. Mostre o nome, o domínio, a situação e o limite da fonte. O menu também mostra “Painel”, “Ofertas”, “Produtos”, “Revisões” e “Execuções”. Se aparecer “Nenhuma fonte aprovada.”, prepare a fonte antes de continuar. Narração: “As fontes aprovadas definem de quais lojas o sistema pode receber ofertas.”
3. Abra “Ofertas” em `http://127.0.0.1:8080/operations/offers`. Em “Cadastrar oferta”, selecione a “Fonte” e preencha “URL do produto” com a URL preparada. Clique em “Cadastrar” e mostre o detalhe da oferta. Se a URL já estiver cadastrada, use “Abrir oferta existente” ou escolha outra URL válida. Narração: “Eu cadastro a URL de uma oferta dentro da política da fonte.”
4. Guarde a URL da página de detalhe da oferta. Abra “Produtos” em `http://127.0.0.1:8080/operations/products`. Em “Novo produto”, preencha “Título”, “Marca”, “Modelo”, “Variante”, “Embalagem” e “Unidades” com os dados do produto. Preencha “GTIN” se houver um código de barras válido. Clique em “Criar produto” e mostre “Produto criado.” e o novo item. Narração: “O produto reúne os dados que identificam o item oferecido pela loja.”
5. Volte à URL de detalhe guardada. Em “Ligar ao produto”, busque o item em “Produto” e selecione o resultado. Em “Evidência”, escolha “GTIN” ou “Marca e modelo”. Preencha “Referência da evidência” e os campos observados com os dados da página da loja. Eles devem corresponder aos dados do produto. Clique em “Ligar oferta” e mostre “Ligação aprovada com sucesso.”, “Ligada” e a evidência. Narração: “A ligação registra a evidência que associa a oferta ao produto.”
6. Na mesma oferta ativa, clique em “Enfileirar coleta”. Mostre o estado da execução e clique no link do estado para abrir seu detalhe. Mostre “Operação”, “Situação” e “Tentativas”; use “Atualizar status” para consultar o estado novamente. A conclusão depende da fonte e dos serviços de coleta. Narração: “A coleta entra na fila e sua execução pode ser acompanhada pela operação.”
7. Se houver uma oferta pausada preparada, abra `http://127.0.0.1:8080/operations/offers/<ID_DA_OFERTA>`, substituindo o identificador pelo valor real. Abra “Reativar oferta”, preencha “Motivo” e clique em “Reativar”. Mostre a mensagem “Oferta reativada” e a situação retornada. Narração: “Depois de analisar a pausa, eu registro o motivo e reativo a oferta.”

## 3. Trechos de Código e Explicações

### 1. Cadastro da oferta na interface

Arquivo: `services/frontend/src/operations/OperationsPage.tsx:388-404`

```tsx
  async function register(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!sourceId || !url || pending) return
    setPending(true)
    setNotice('')
    setExistingOfferId('')
    try {
      const created = await api.registerOffer(sourceId, url, new AbortController().signal)
      goTo(`${operationsPath}/offers/${created.id}`)
    } catch (error) {
      if (error instanceof APIError && error.existingOfferId) {
        setExistingOfferId(error.existingOfferId)
      }
      setNotice(explainError(error, 'Não foi possível cadastrar a oferta.'))
      setPending(false)
    }
  }
```

A interface envia a fonte e a URL para cadastro e abre o detalhe criado. Se a oferta já existe, ela guarda o identificador para oferecer um link ao registro.

### 2. Requisições da operação

Arquivo: `services/frontend/src/operations/api.ts:163-184`

```ts
    offer: (id: string, signal: AbortSignal) =>
      request<OperatorOffer>(`${root}/offers/${encodeURIComponent(id)}`, signal),
    registerOffer: (sourceId: string, url: string, signal: AbortSignal) =>
      request<OperatorOffer>(`${root}/offers`, signal, 'POST', { sourceId, url }),
    linkOffer: (id: string, body: LinkInput, signal: AbortSignal) =>
      request<{ offerId: string; productId: string }>(`${root}/offers/${encodeURIComponent(id)}/link`, signal, 'PUT', body),
    collect: (id: string, key: string, signal: AbortSignal) =>
      request<CollectionResult>(`${root}/offers/${encodeURIComponent(id)}/collections`, signal, 'POST', undefined, { ...empty, 'Idempotency-Key': key }),
    collection: (id: string, requestId: string, signal: AbortSignal) =>
      request<CollectionResult>(`${root}/offers/${encodeURIComponent(id)}/collections/${encodeURIComponent(requestId)}`, signal),
    enqueue: (id: string, key: string, signal: AbortSignal) =>
      request<CollectionJob>(`${root}/offers/${encodeURIComponent(id)}/jobs`, signal, 'POST', undefined, { ...empty, 'Idempotency-Key': key }),
    job: (id: string, signal: AbortSignal) =>
      request<CollectionJob>(`${root}/jobs/${encodeURIComponent(id)}`, signal),
    reactivate: (id: string, reason: string, signal: AbortSignal) =>
      request<{ offerId: string; status: string }>(`${root}/offers/${encodeURIComponent(id)}/reactivation`, signal, 'PUT', { reason }),
    discover: (sourceId: string, key: string, signal: AbortSignal) =>
      request<CollectionJob>(`${root}/sources/${encodeURIComponent(sourceId)}/discoveries`, signal, 'POST', undefined, { ...empty, 'Idempotency-Key': key }),
    products: (signal: AbortSignal, filter: { q?: string; cursor?: string; limit?: number } = {}) =>
      request<Page<CatalogProduct & { gtin?: string }>>(`${root}/products${pageQuery(filter.cursor, { q: filter.q ?? '' }, filter.limit)}`, signal),
    createProduct: (id: string, body: ProductInput, signal: AbortSignal) =>
      request<CatalogProduct & { gtin?: string }>(`${root}/products/${encodeURIComponent(id)}`, signal, 'PUT', body),
```

O cliente reúne as chamadas de cadastro, ligação, coleta e reativação. A coleta usa uma chave de requisição para identificar o pedido.

### 3. Validação da fonte e da URL

Arquivo: `services/backend/internal/catalog/services/operator.go:93-114`

```go
func (s *Operator) RegisterOffer(ctx context.Context, sourceID, rawURL string) (catalog.OperatorOffer, error) {
	fields := make(map[string]string)
	if strings.TrimSpace(sourceID) == "" {
		fields["sourceId"] = "required"
	}
	if strings.TrimSpace(rawURL) == "" {
		fields["url"] = "required"
	}
	if len(fields) != 0 {
		return catalog.OperatorOffer{}, &catalog.OfferValidationError{Fields: fields}
	}
	source, err := s.FindActiveSource(ctx, sourceID)
	if err != nil {
		return catalog.OperatorOffer{}, err
	}
	normalized, err := catalog.NormalizeOfferURL(source, rawURL)
	if err != nil {
		return catalog.OperatorOffer{}, err
	}
	if s.capacity != nil {
		return s.registerWithCapacity(ctx, source, normalized)
	}
```

O serviço exige fonte e URL, busca a fonte ativa e normaliza a URL conforme sua política. Depois, encaminha o cadastro para controle de capacidade quando esse controle está disponível.

### 4. Criação do produto

Arquivo: `services/backend/internal/catalog/services/operator.go:315-339`

```go
func (s *Operator) CreateProduct(ctx context.Context, productID string, input catalog.ProductInput) (catalog.OperatorProduct, bool, error) {
	id, err := bson.ObjectIDFromHex(productID)
	if err != nil {
		return catalog.OperatorProduct{}, false, catalog.ErrInvalidInput
	}
	doc, fields := prepareProduct(input)
	if len(fields) != 0 {
		return catalog.OperatorProduct{}, false, &catalog.ProductValidationError{Fields: fields}
	}
	doc.ID = id
	if err := s.InsertProduct(ctx, doc); err != nil {
		if !errors.Is(err, catalog.ErrDuplicateProduct) {
			return catalog.OperatorProduct{}, false, err
		}
		saved, err := s.FindProduct(ctx, id)
		if err != nil {
			return catalog.OperatorProduct{}, false, err
		}
		if !productsMatch(saved, doc) {
			return catalog.OperatorProduct{}, false, catalog.ErrProductConflict
		}
		return assemblers.OperatorProduct(saved), false, nil
	}
	return assemblers.OperatorProduct(doc), true, nil
}
```

O serviço valida e grava o produto com o identificador enviado. Uma repetição com os mesmos dados retorna o produto salvo, enquanto dados conflitantes geram erro.

### 5. Ligação com evidência

Arquivo: `services/backend/internal/catalog/services/operator.go:234-260`

```go
func (s *Operator) ApproveLink(ctx context.Context, offerID string, actorID bson.ObjectID, input catalog.LinkInput) error {
	offer, err := bson.ObjectIDFromHex(offerID)
	if err != nil || actorID.IsZero() {
		return catalog.ErrInvalidInput
	}
	productID, err := bson.ObjectIDFromHex(input.ProductID)
	if err != nil {
		return catalog.ErrInvalidInput
	}
	product, err := s.FindProduct(ctx, productID)
	if err != nil {
		return err
	}
	if err := validateLink(product, input); err != nil {
		return err
	}
	link := catalog.LinkRecord{ProductID: productID, EvidenceMethod: input.EvidenceMethod,
		EvidenceReference: strings.TrimSpace(input.EvidenceReference), ActorID: actorID, VerifiedAt: time.Now().UTC()}
	if input.EvidenceMethod == "gtin" {
		link.GTIN = input.ObservedGTIN
	} else {
		link.Brand = catalog.NormalizeText(input.ObservedBrand)
		link.Model = catalog.NormalizeText(input.ObservedModel)
	}
	inserted, err := s.InsertOfferLink(ctx, offer, link)
	if err != nil || inserted {
		return err
```

O serviço busca o produto e valida a evidência antes de gravar a ligação. O registro inclui o responsável, a referência e os dados observados.

### 6. Pedido de coleta

Arquivo: `services/backend/internal/catalog/services/job_service.go:45-68`

```go
// RequestOfferJob saves one manual retrieval intent and maps the client key to
// it. A repeated key returns the same cycle.
func (s *JobService) RequestOfferJob(ctx context.Context, rawOfferID, requestKey string) (catalog.CollectionJobView, bool, error) {
	offerID, err := bson.ObjectIDFromHex(rawOfferID)
	if err != nil || !observationID.MatchString(requestKey) {
		return catalog.CollectionJobView{}, false, catalog.ErrInvalidInput
	}
	offer, err := s.offers.FindOfferByID(ctx, offerID)
	if err != nil {
		return catalog.CollectionJobView{}, false, err
	}
	if !offer.Active {
		return catalog.CollectionJobView{}, false, catalog.ErrOfferNotFound
	}
	job, created, err := s.jobs.Enqueue(ctx, models.JobIntent{
		ID: requestKey, Operation: models.JobOperationOfferCollection, Target: offerID.Hex(),
		DueAt: s.now(), Origins: []string{"manual"},
	}, requestKey)
	if err != nil {
		if errors.Is(err, models.ErrJobConflict) || errors.Is(err, models.ErrRequestKeyConflict) {
			return catalog.CollectionJobView{}, false, models.ErrRequestKeyConflict
		}
		return catalog.CollectionJobView{}, false, err
	}
```

O serviço confere a oferta e a chave do pedido antes de salvar uma execução manual. A execução guarda a oferta e a origem do pedido para acompanhamento.

### 7. Reativação de oferta pausada

Arquivo: `services/backend/internal/catalog/services/job_service.go:138-160`

```go
// ReactivateOffer clears a pause or reactivates an inactive offer. The current
// capacity limit applies to an inactive offer, and the reason is recorded.
func (s *JobService) ReactivateOffer(ctx context.Context, rawOfferID, reason string) error {
	if strings.TrimSpace(reason) == "" {
		return catalog.ErrInvalidInput
	}
	offerID, err := bson.ObjectIDFromHex(rawOfferID)
	if err != nil {
		return catalog.ErrInvalidInput
	}
	offer, err := s.offers.FindOfferByID(ctx, offerID)
	if err != nil {
		return err
	}
	if offer.Paused {
		if _, err := s.offers.ClearOfferPause(ctx, offerID, s.now()); err != nil {
			return err
		}
		return s.offers.RecordReactivation(ctx, offerID, reason, s.now())
	}
	if offer.Active {
		return nil
	}
```

O serviço exige um motivo e localiza a oferta. Se ela estiver pausada, ele remove a pausa e registra a reativação.

## 4. Checklist da Gravação

- [ ] A fonte aprovada aparece em “Fontes”, com domínio e limite visíveis.
- [ ] A oferta mostra “Ligada”, o produto e a evidência escolhida.
- [ ] A lista de produtos mostra o item criado e a mensagem “Produto criado.” apareceu.
- [ ] O detalhe da execução mostra a situação da coleta solicitada.
- [ ] Se houver oferta pausada, a mensagem de reativação aparece após informar o motivo.
