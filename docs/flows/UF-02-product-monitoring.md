# UF-02: Monitoramento de produtos, regras e notificações

## 1. Visão Geral do Fluxo

- ID e nome: UF-02, Monitoramento de produtos, regras e notificações.
- Tipo: Fluxo de Usuário.
- Ator: pessoa com o papel `entrepreneur`, exibido como “Empreendedor”.
- Objetivo: A pessoa acompanha um produto e define condições para receber avisos sobre seu preço. Ela consulta os alertas e registra quais já leu.

### Pré-requisitos e Preparação do Ambiente

Use Docker Engine com Compose, GNU Make, Bash, OpenSSL, Python 3 e as versões de Go, Node e npm indicadas em [desenvolvimento local](../local-development.md). Execute os comandos na raiz do repositório de coordenação. Os diretórios `services/backend/` e `services/frontend/` devem conter os projetos correspondentes.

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

Em uma instalação existente, mantenha as credenciais e os dados. Consulte [desenvolvimento local](../local-development.md) antes de inicializar ou popular novamente o banco.

O frontend usa `http://127.0.0.1:8080` por padrão. Use uma conta de teste com o papel `entrepreneur` no cliente `price-crawler-api`. O menu mostra “Início”, “Catálogo”, “Monitoramentos”, “Alertas” e “Grupos”. “Operação” depende também do papel `manager` ou `admin`.

Para preparar a conta local de demonstração, com a aplicação iniciada e o administrador local padrão `local_identity_admin`, execute:

```sh
python3 scripts/setup-t061-accounts.py
```

O script usa `.secrets/keycloak-admin-password` e cria ou atualiza quatro contas de teste. Ele redefine suas senhas e atribui os respectivos papéis. Para este roteiro, use `t061.entrepreneur@example.com` e `T061-entrepreneur-pass`. Não execute o script se precisar preservar as senhas atuais dessas contas.

Prepare pelo menos um produto disponível para criar um monitoramento. Para gravar a parte de alertas, use a mesma conta com uma notificação visível e não lida. A carga `make seed-db` não garante essa notificação. Consulte [o roteiro de validação](../../specs/005-monitorings-notifications/quickstart.md) para gerar um alerta pelo fluxo de publicação.

Para criar um alerta de demonstração, entre na conta e crie um monitoramento com pelo menos uma regra. Na raiz do repositório, liste os identificadores dos monitoramentos dessa conta:

```sh
bash scripts/seed-notification.sh t061.entrepreneur@example.com
```

Copie o identificador do monitoramento desejado. Substitua `<MONITORING_ID>` no comando e execute-o:

```sh
bash scripts/seed-notification.sh t061.entrepreneur@example.com <MONITORING_ID>
```

O comando cria uma notificação sintética não lida diretamente no banco. O preço é de demonstração, e o comando não executa a avaliação da regra nem registra uma publicação. Cada execução cria uma nova notificação. O script usa uma regra existente e uma oferta vinculada ao produto, se houver. Sem oferta vinculada, o detalhe mostra “Loja não informada”. Para mostrar “Produto não identificado”, é necessário preparar outro registro com o nome ausente. Se esse registro não existir, explique o comportamento pelo código.

## 2. Roteiro Passo a Passo para Gravação de Tela

1. Abra `http://127.0.0.1:8080`. Clique em “Entrar” e use a conta de empreendedor preparada. Mostre os itens “Monitoramentos” e “Alertas” no menu. Narração: “Esta conta de empreendedor pode acompanhar produtos e consultar seus alertas.”
2. Abra “Monitoramentos” em `http://127.0.0.1:8080/monitorings`. Clique em “Novo monitoramento”. No campo “Produto”, busque e selecione um produto que a conta ainda não monitora. Clique em “Criar monitoramento”. A página abre “Detalhe do monitoramento”. Narração: “Eu escolho um produto para acompanhar sua variação de preço.”
3. No detalhe, clique em “Desativar” e mostre “Inativo”. Clique em “Ativar” e mostre “Ativo”. Narração: “Eu posso interromper e retomar o acompanhamento.”
4. Em “Regras de alerta”, selecione “Preço alvo” no campo “Tipo”. Informe um valor positivo em “Preço alvo”, por exemplo `19,90`, e clique em “Criar regra”. Mostre a regra e a mensagem “Regra criada.” Narração: “Esta regra avisa quando o menor preço elegível chega ao valor definido.”
5. Em “Tipo”, selecione “Qualquer queda” e clique em “Criar regra”. Mostre as duas regras na lista. Narração: “Esta segunda regra acompanha uma queda em relação ao preço de referência.”
6. Abra “Alertas” em `http://127.0.0.1:8080/notifications`. Mostre um alerta preparado com título do produto, nome da loja, preço e situação “Novo”. Se a lista estiver vazia, aparecerá “Nenhum alerta nesta lista.” Narração: “A lista reúne os avisos gerados pelas regras dos meus monitoramentos.”
7. Clique no título do produto para abrir o detalhe em `/notifications/<id>`. Mostre “Produto”, “Loja”, “Melhor preço” e “Situação”. Se existir um alerta com nomes ausentes, mostre “Produto não identificado” ou “Loja não informada”. Na lista, uma loja sem nome não aparece, e o título pode usar o nome obtido da lista de produtos. Narração: “O detalhe mostra o produto, a loja e o preço que motivou o aviso.”
8. No detalhe de um alerta novo, clique em “Marcar como lido”. Mostre “Lido em” e atualize a página do navegador. Confirme que “Lido em” continua visível. Narração: “A leitura fica registrada mesmo após atualizar a página.”
9. Depois de gravar os alertas, volte ao detalhe do monitoramento criado. Clique em “Excluir monitoramento” e depois em “Confirmar exclusão”. A tela retorna à lista de monitoramentos. Narração: “Ao final, eu excluo o monitoramento usado na demonstração.”

## 3. Trechos de Código e Explicações

### 1. Criação pela interface

Arquivo: `services/frontend/src/monitorings/MonitoringPage.tsx:178-198`

```tsx
      {ready && id === undefined && (
        <>
          {creating ? (
            <form className="panel stack" onSubmit={create}>
              {ready.products.length === 0 ? <p>Nenhum produto disponível para monitorar.</p> : (
                <ProductSearchPicker
                  id="monitoring-product"
                  products={ready.products}
                  value={productId}
                  disabled={pending}
                  hasMore={false}
                  onSelect={setProductId}
                  onLoadMore={() => undefined}
                />
              )}
              <div className="actions">
                <button className="btn" type="submit" disabled={pending || !productId}>Criar monitoramento</button>
                <button className="btn ghost" type="button" disabled={pending} onClick={() => { setCreating(false); setNotice('') }}>Cancelar</button>
              </div>
            </form>
          ) : <button type="button" className="btn" onClick={() => setCreating(true)}>Novo monitoramento</button>}
```

O formulário seleciona um produto e envia a criação. A interface só habilita o botão quando há um produto selecionado.

### 2. Chamadas de monitoramento

Arquivo: `services/frontend/src/monitorings/api.ts:19-34`

```ts
const collection = '/api/v1/monitorings'
const detail = (id: string) => `${collection}/${encodeURIComponent(id)}`

export function monitoringAPI(client: Pick<Keycloak, 'token'>, expire: () => void) {
  const request = authorizedRequest(client, expire)

  return {
    products: (signal: AbortSignal) => request<Product[]>('/api/v1/monitoring-products', signal),
    list: (signal: AbortSignal) => request<Monitoring[]>(collection, signal),
    get: (id: string, signal: AbortSignal) => request<Monitoring>(detail(id), signal),
    create: (productId: string, signal: AbortSignal) => request<Monitoring>(collection, signal, 'POST', { productId }),
    setActive: (id: string, active: boolean, signal: AbortSignal) =>
      request<Monitoring>(detail(id), signal, 'PATCH', { active }),
    remove: (id: string, signal: AbortSignal) => request<void>(detail(id), signal, 'DELETE'),
  }
}
```

O cliente envia as ações de criação, alteração de estado e exclusão à API. Isso conecta os controles da tela aos dados persistidos.

### 3. Preparação da regra

Arquivo: `services/frontend/src/alerts/RulesPanel.tsx:44-67`

```tsx
  async function create(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (pending) return
    const body = type === 'any_drop'
      ? { type: 'any_drop' as const }
      : { type: 'target_price' as const, targetPriceCents: centsFromReais(price) ?? 0 }
    if (body.type === 'target_price' && body.targetPriceCents < 1) {
      setNotice('Informe um preço alvo maior que zero. Exemplo: 19,90.')
      return
    }
    setPending(true)
    setNotice('')
    setStatusMessage('')
    try {
      const created = await api.createRule(monitoringId, body, new AbortController().signal)
      setRules((current) => [created, ...current])
      setPrice('')
      setStatusMessage('Regra criada.')
    } catch (error) {
      setNotice(explainError(error, 'Não foi possível criar a regra.'))
    } finally {
      setPending(false)
    }
  }
```

A tela monta os dados de cada tipo de regra e converte o valor informado em centavos. Ela recusa preço alvo menor que um centavo.

### 4. Criação e avaliação inicial da regra

Arquivo: `services/backend/internal/monitoring/services/rules.go:69-100`

```go
// Create saves an immutable rule, flushes its audit, and evaluates it once for
// an active monitoring. An inactive monitoring waits for reactivation.
func (s *RuleService) Create(ctx context.Context, owner, monitoringID bson.ObjectID, input RuleInput) (models.Rule, error) {
	if err := validateRuleInput(input); err != nil {
		return models.Rule{}, err
	}
	monitoringRecord, err := s.store.Get(ctx, owner, monitoringID)
	if err != nil {
		return models.Rule{}, err
	}
	now := s.clock.Now()
	ruleID := bson.NewObjectID()
	rule := models.Rule{
		ID: ruleID, MonitoringID: monitoringID, OwnerID: owner, ProductID: monitoringRecord.ProductID,
		Type: input.Type, TargetPriceCents: input.TargetPriceCents, Armed: true,
		MonitoringActive: monitoringRecord.Active, LifecycleVersion: monitoringRecord.LifecycleVersion,
		InitialEvalPending: monitoringRecord.Active, PeriodStartedAt: now,
		CreatedAt: now, UpdatedAt: now,
		PendingAudits: []models.PendingAudit{ruleCreateAudit(ruleID, owner, monitoringID, monitoringRecord.ProductID, input, now)},
	}
	if err := s.store.InsertRule(ctx, rule); err != nil {
		return models.Rule{}, err
	}
	if err := s.healCreation(ctx, &rule, owner, monitoringID, now); err != nil {
		return models.Rule{}, err
	}
	if err := s.store.FlushRulePendingAudits(ctx, ruleID); err != nil {
		return models.Rule{}, err
	}
	if rule.InitialEvalPending {
		if err := s.evaluateCreation(ctx, rule); err != nil && !errors.Is(err, monitoring.ErrConflict) {
			return models.Rule{}, err
```

O serviço valida a entrada, busca o monitoramento da pessoa e salva a regra. Se o monitoramento estiver ativo, ele inicia a avaliação da regra.

### 5. Detalhe e nomes alternativos

Arquivo: `services/frontend/src/alerts/NotificationsPage.tsx:270-291`

```tsx
      {item && (
        <section className="panel">
          <dl className="facts">
            <dt>Situação</dt><dd>{item.readAt ? `Lido em ${formatDate(item.readAt)}` : 'Novo'}</dd>
            <dt>Melhor preço</dt><dd>{formatCents(item.bestPriceCents)}</dd>
            {item.previousPriceCents != null && <><dt>Preço anterior</dt><dd>{formatCents(item.previousPriceCents)}</dd></>}
            {item.targetPriceCents != null && <><dt>Preço alvo</dt><dd>{formatCents(item.targetPriceCents)}</dd></>}
            <dt>Ocorrido em</dt><dd><time dateTime={item.occurredAt}>{formatDate(item.occurredAt)}</time></dd>
            <dt>Criado em</dt><dd><time dateTime={item.createdAt}>{formatDate(item.createdAt)}</time></dd>
            <dt>Produto</dt><dd><a className="linkish" href={`${catalogPath}/${encodeURIComponent(item.productId)}`} onClick={navigate}>{item.productTitle || 'Produto não identificado'}</a></dd>
            <dt>Loja</dt><dd>{item.storeName || 'Loja não informada'}</dd>
            <dt>Monitoramento</dt><dd><a className="linkish" href={`${monitoringsPath}/${encodeURIComponent(item.monitoringId)}`} onClick={navigate}>{item.monitoringId}</a></dd>
            <dt>Regra</dt><dd>{item.ruleId}</dd>
            <dt>Oferta causadora</dt><dd>{item.causeOfferId}</dd>
            {item.tiedOfferIds.length > 0 && <><dt>Ofertas empatadas</dt><dd>{item.tiedOfferIds.join(', ')}</dd></>}
            {item.observationId && <><dt>Observação</dt><dd>{item.observationId}</dd></>}
          </dl>
          {!item.readAt && (
            <div className="actions">
              <button type="button" className="btn" disabled={pending} onClick={() => void markRead()}>Marcar como lido</button>
            </div>
          )}
```

O detalhe mostra os dados do alerta e textos alternativos quando faltam nomes. O botão permite registrar a leitura de um alerta novo.

### 6. Persistência da leitura

Arquivo: `services/backend/internal/monitoring/repositories/notifications.go:214-223`

```go
// MarkNotificationRead sets read_at only when the record is still unread, so a
// repeated call keeps the original value. A foreign or staging record is absent.
func (s *Store) MarkNotificationRead(ctx context.Context, owner, id bson.ObjectID, now time.Time) (models.Notification, error) {
	var notification models.Notification
	err := s.notifications.FindOneAndUpdate(ctx,
		bson.M{"_id": id, "owner_id": owner, "status": models.NotificationStatusVisible},
		mongo.Pipeline{bson.D{{Key: "$set", Value: bson.M{"read_at": bson.M{"$ifNull": bson.A{"$read_at", now}}}}}},
		options.FindOneAndUpdate().SetReturnDocument(options.After)).Decode(&notification)
	return notification, storageError(err)
}
```

O banco grava a data de leitura apenas para uma notificação visível da pessoa dona. Uma nova solicitação preserva a data registrada.

## 4. Checklist da Gravação

- [ ] O menu mostra “Monitoramentos” e “Alertas” para a conta de empreendedor.
- [ ] O monitoramento mostra “Inativo” e depois “Ativo”.
- [ ] As regras “Preço alvo” e “Qualquer queda” aparecem no detalhe do monitoramento.
- [ ] Um alerta mostra os dados disponíveis e continua com “Lido em” após atualizar a página.
- [ ] A lista de monitoramentos aparece após confirmar a exclusão.
