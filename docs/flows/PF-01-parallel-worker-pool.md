# PF-01: Workers paralelos e execução de tarefas no RabbitMQ

## 1. Visão Geral do Fluxo

- ID e nome: PF-01, Workers paralelos e execução de tarefas no RabbitMQ.
- Tipo: Fluxo de Produto.
- Atores: uma pessoa com papel `manager` ou `admin`, a API, o RabbitMQ e os workers.
- Objetivo: Mostrar como a operação solicita várias coletas e acompanha seu processamento. O roteiro apresenta a fila compartilhada, o limite de tarefas por worker e os registros de cada tentativa.

### Pré-requisitos e preparação do ambiente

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

Em um ambiente existente, consulte [desenvolvimento local](../local-development.md) antes de inicializar ou popular o banco. Preserve os dados e as credenciais existentes.

Use uma conta existente com papel `manager` ou `admin`. Para criar as contas locais de teste, com a aplicação iniciada e o administrador padrão `local_identity_admin`, execute:

```sh
python3 scripts/setup-t061-accounts.py
```

O script cria ou atualiza quatro contas de teste e redefine suas senhas e seus papéis. Para preservar as contas existentes, não execute o script. Se executar o script, use `t061.manager@example.com` e `T061-manager-pass` para entrar.

Prepare até seis ofertas ativas de fontes aprovadas e acessíveis. Use fontes diferentes quando possível, pois os limites de acesso por domínio influenciam a simultaneidade. A carga inicial não garante essas ofertas. Para cadastrar ofertas, siga o [roteiro UF-04](UF-04-sources-offer-registration.md). A demonstração faz requisições reais às fontes e depende de suas políticas e disponibilidade.

No mesmo terminal Bash, prepare os argumentos do Compose. Eles seguem a ordem de arquivos de ambiente usada pelo `Makefile`:

```sh
compose=(docker compose --env-file .env.example)
if [ -f .env ]; then compose+=(--env-file .env); fi
compose+=(-f docker-compose.yaml)
```

Construa a imagem e inicie dois containers. A variável define quatro tarefas simultâneas por container, com capacidade configurada total de até oito tarefas.

```sh
"${compose[@]}" build worker
WORKER_CONCURRENCY=4 "${compose[@]}" up -d --scale worker=2 worker
"${compose[@]}" ps worker
"${compose[@]}" exec --index 1 worker printenv WORKER_CONCURRENCY
"${compose[@]}" exec --index 2 worker printenv WORKER_CONCURRENCY
```

Os dois últimos comandos devem mostrar `4`. A capacidade configurada não garante que oito tarefas executem ao mesmo tempo. O botão seleciona no máximo seis ofertas, e a distribuição depende da fila e do tempo de cada coleta.

## 2. Roteiro Passo a Passo para Gravação de Tela

1. Mostre a saída de `"${compose[@]}" ps worker` e os dois valores `4`. Narração: “Dois workers compartilham a fila, e cada um aceita até quatro tarefas simultâneas.”
2. Abra outro terminal na raiz do repositório. Repita nele os três comandos de preparação do array `compose`. Execute o comando abaixo e mantenha o terminal visível ao lado do navegador. Narração: “Este terminal acompanha os registros dos dois containers em tempo real.”

   ```sh
   "${compose[@]}" logs --follow --tail=0 --timestamps worker
   ```

   O Compose identifica o container no início de cada linha. O comando mostra apenas novas linhas e termina com `Ctrl+C`. Para consultar tentativas anteriores, use `"${compose[@]}" logs --tail=100 --timestamps worker`. Procure `canonical_job_attempt` nas linhas. Cada evento aparece ao fim de uma tentativa, não no início.

3. Abra `http://127.0.0.1:8080`, clique em “Entrar” e use a conta preparada. Abra `http://127.0.0.1:8080/operations/jobs` ou clique em “Operação” e depois em “Execuções”. Narração: “A área de execuções mostra o estado das tarefas de coleta.”
4. Limpe o campo “Domínio” e selecione “Todas” em “Operação” e “Situação”. Mostre “Execução paralela dos workers” e os cartões. Narração: “Os cartões resumem as tarefas carregadas na página atual.”
5. Clique em “Disparar coletas em paralelo”. Mostre a mensagem com o número de coletas enfileiradas e fontes, e o botão “Pausar ao vivo (1s)”. Se aparecer “Nenhuma oferta ativa encontrada para enfileirar.”, prepare as ofertas e repita o passo. Narração: “A interface seleciona até seis ofertas ativas e solicita suas coletas em paralelo.”
6. Mantenha a página e os logs visíveis. Mostre “Em andamento agora”, “Pico simultâneo”, “Na fila” e os resultados disponíveis. Narração: “A tela consulta os estados a cada segundo, enquanto cada worker registra o resultado de sua tentativa.”
7. Mostre eventos `canonical_job_attempt` e compare os nomes dos containers, `operation`, `outcome`, `duration_ms` e os identificadores presentes. Se apenas um container receber tarefas, relate esse resultado e repita com ofertas elegíveis. Narração: “O nome do container mostra onde a tentativa terminou, e o evento informa sua operação, resultado e duração.”
8. Clique em “Pausar ao vivo (1s)” para pausar as consultas. Use “Atualizar agora” para consultar novamente. Narração: “A atualização manual permite revisar o último estado depois da demonstração.”

Os cartões contam somente os itens carregados com os filtros atuais. “Pico simultâneo” guarda o maior número observado nessa página durante a sessão do componente, não o pico global do sistema. Tarefas rápidas podem terminar entre consultas de um segundo. Dois containers ativos ou registros de ambos não provam, por si só, que suas tarefas se sobrepuseram no tempo.

## 3. Trechos de Código e Explicações

### 1. Seleção das ofertas por fonte

Arquivo: `services/frontend/src/operations/OperationsPage.tsx:1134-1158`

```tsx
// selectParallelOffers picks up to maxCount active offers, spreading across
// distinct sources first so per-domain rate limits do not serialize workers.
function selectParallelOffers(offers: OperatorOffer[], maxCount = 6) {
  const bySource = new Map<string, OperatorOffer[]>()
  for (const offer of offers) {
    const list = bySource.get(offer.sourceId) ?? []
    list.push(offer)
    bySource.set(offer.sourceId, list)
  }
  const selected: OperatorOffer[] = []
  const queues = Array.from(bySource.values())
  while (selected.length < maxCount) {
    let added = false
    for (const queue of queues) {
      const next = queue.shift()
      if (next) {
        selected.push(next)
        added = true
        if (selected.length >= maxCount) break
      }
    }
    if (!added) break
  }
  return selected
}
```

A função distribui a seleção entre fontes e escolhe até seis ofertas. Isso reduz a chance de um único domínio concentrar todo o lote.

Narração: “A seleção alterna entre as fontes. Assim, os limites de uma loja têm menos chance de concentrar todas as tarefas.”

### 2. Envio simultâneo das solicitações

Arquivo: `services/frontend/src/operations/OperationsPage.tsx:1252-1277`

```tsx
  async function enqueueParallelBatch() {
    if (batchPending) return
    setBatchPending(true)
    setNotice('')
    setBatchMessage('')
    try {
      const signal = new AbortController().signal
      const offerPage = await api.offers(signal, { status: 'active', limit: 25 })
      const selected = selectParallelOffers(offerPage.items, 6)
      if (selected.length === 0) {
        setNotice('Nenhuma oferta ativa encontrada para enfileirar.')
        return
      }
      const results = await Promise.allSettled(
        selected.map((offer) => api.enqueue(offer.id, newRequestKey(), signal)),
      )
      const queued = results.filter((result) => result.status === 'fulfilled').length
      const sources = new Set(selected.map((offer) => offer.sourceId)).size
      setBatchMessage(`${queued} de ${selected.length} coleta(s) enfileirada(s) em ${sources} fonte(s). Atualização ao vivo ativada.`)
      setLiveRefresh(true)
      await refreshNow()
    } catch (error) {
      setNotice(explainError(error, 'Não foi possível enfileirar o lote de coletas.'))
    } finally {
      setBatchPending(false)
    }
```

A interface solicita uma coleta para cada oferta selecionada e aguarda todos os resultados. Ela ativa a atualização ao vivo depois de contar as solicitações aceitas.

Narração: “O navegador envia as solicitações juntas. Cada solicitação aceita cria ou retorna uma execução para o processamento posterior.”

### 3. Atualização periódica dos indicadores

Arquivo: `services/frontend/src/operations/OperationsPage.tsx:1202-1229`

```tsx
  useEffect(() => {
    if (!liveRefresh) return
    const request = new AbortController()
    let inFlight = false
    const tick = () => {
      if (inFlight || request.signal.aborted) return
      inFlight = true
      void api.jobs(request.signal, { domain, status, operation, limit: 25 }).then((page) => {
        if (request.signal.aborted) return
        setItems(page.items)
        setCursor(page.nextCursor ?? null)
        const running = page.items.filter((job) => job.status === 'processing').length
        setPeakConcurrent((current) => Math.max(current, running))
        setLastUpdated(new Date().toISOString())
        setNotice('')
      }, (error) => {
        if (!request.signal.aborted) {
          setNotice(explainError(error, 'Não foi possível atualizar as execuções.'))
        }
      }).finally(() => {
        inFlight = false
      })
    }
    const timer = window.setInterval(tick, 1000)
    return () => {
      window.clearInterval(timer)
      request.abort()
    }
```

A interface consulta até 25 execuções a cada segundo e registra o maior número observado em processamento. O contador depende da página e dos filtros da consulta.

Narração: “A tela observa amostras da lista a cada segundo. O pico exibido é o maior valor observado nessas consultas.”

### 4. Limite de tarefas e confirmação das mensagens

Arquivo: `services/backend/internal/catalog/services/job_transport.go:245-279`

```go
func (t *JobTransport) Consume(ctx context.Context, concurrency int, handler JobHandler) error {
	if concurrency < 1 {
		concurrency = 1
	}
	if err := t.channel.Qos(concurrency, 0, false); err != nil {
		return err
	}
	deliveries, err := t.channel.Consume(JobQueue, "", false, false, false, false, nil)
	if err != nil {
		return err
	}
	slots := make(chan struct{}, concurrency)
	var workers sync.WaitGroup
	for {
		select {
		case <-ctx.Done():
			workers.Wait()
			return nil
		case delivery, ok := <-deliveries:
			if !ok {
				workers.Wait()
				return errors.New("job delivery channel closed")
			}
			slots <- struct{}{}
			workers.Add(1)
			go func(delivery amqp.Delivery) {
				defer workers.Done()
				defer func() { <-slots }()
				jobID := string(delivery.Body)
				if handleErr := handler.HandleJob(ctx, delivery.RoutingKey, jobID); handleErr != nil {
					_ = delivery.Nack(false, true)
					return
				}
				_ = delivery.Ack(false)
			}(delivery)
```

Cada worker limita as entregas simultâneas e cria uma goroutine, ou tarefa concorrente do Go, para cada entrega. Após o tratamento, o consumidor confirma a mensagem ou pede sua devolução à fila quando o tratamento retorna erro.

Narração: “Cada container recebe mensagens da mesma fila. O limite controla quantas tarefas ele trata ao mesmo tempo, e a mensagem só é confirmada depois do tratamento.”

### 5. Tratamento da tentativa pelo worker

Arquivo: `services/backend/cmd/worker/main.go:210-241`

```go
func (w *jobWorker) HandleJob(ctx context.Context, routingKey, jobID string) error {
	start := time.Now()
	attempt := catalogservices.CanonicalJobAttempt{
		AttemptID: uuid.NewString(), Operation: catalogservices.JobOperationLabel(routingKey), JobID: jobID,
	}
	var err error
	switch routingKey {
	case catalogservices.JobRoutingDiscovery:
		var job catalog.DiscoveryJob
		job, err = w.discovery.Run(ctx, jobID)
		attempt.SourceID = job.SourceID
		attempt.Outcome, err = w.finishCatalogAttempt(ctx, jobID, job.Status, err)
	case catalogservices.JobRoutingOffer:
		var view catalog.CollectionJobView
		view, err = w.collection.RunOfferJob(ctx, jobID)
		attempt.OfferID = view.OfferID
		attempt.Outcome, err = w.finishCatalogAttempt(ctx, jobID, view.Status, err)
	case catalogservices.JobRoutingPublicationAlert:
		if w.alerts == nil {
			attempt.Outcome, err = catalogservices.JobAttemptError, errors.New("publication alert worker is unavailable")
		} else if err = w.alerts.HandlePublication(ctx, jobID); err != nil {
			attempt.Outcome = catalogservices.JobAttemptRetry
		} else {
			attempt.Outcome = catalogservices.JobAttemptCompleted
		}
	default:
		w.logger.Warn("unknown routing key", "routing_key", routingKey)
		attempt.Outcome = catalogservices.JobAttemptSkipped
	}
	attempt.Duration = time.Since(start)
	catalogservices.WriteCanonicalJobAttempt(w.logger, attempt)
	return err
```

O worker escolhe o tratamento pela chave de roteamento e registra o resultado e a duração da tentativa. Para uma coleta de produto, ele chama `RunOfferJob`.

Narração: “Cada tarefa executa dentro de um dos espaços disponíveis no worker. Ao terminar, o worker registra o resultado antes de devolver o controle ao consumidor.”

### 6. Registro estruturado da tentativa

Arquivo: `services/backend/internal/catalog/services/job_transport.go:84-108`

```go
// WriteCanonicalJobAttempt writes one structured worker attempt summary.
func WriteCanonicalJobAttempt(logger *slog.Logger, event CanonicalJobAttempt) {
	if logger == nil {
		return
	}
	attrs := []any{
		"attempt_id", event.AttemptID,
		"operation", event.Operation,
		"outcome", event.Outcome,
		"duration_ms", event.Duration.Milliseconds(),
	}
	if observationID.MatchString(event.JobID) {
		attrs = append(attrs, "job_id", event.JobID)
	}
	if safeLogID.MatchString(event.SourceID) {
		attrs = append(attrs, "source_id", event.SourceID)
	}
	if len(event.OfferID) == 24 && safeLogID.MatchString(event.OfferID) {
		attrs = append(attrs, "offer_id", event.OfferID)
	}
	if safeLogHost.MatchString(event.Domain) {
		attrs = append(attrs, "domain", event.Domain)
	}
	logger.Info("canonical_job_attempt", attrs...)
}
```

O evento registra operação, resultado, duração e identificadores aceitos. Esses dados permitem relacionar uma tentativa ao container que escreveu a linha.

Narração: “Cada linha de tentativa informa o que terminou e quanto tempo levou. O prefixo do Compose identifica o container que escreveu o evento.”

## 4. Checklist da Gravação

- Os dois containers aparecem em `ps`, e cada um mostra `WORKER_CONCURRENCY=4`.
- A mensagem da interface informa quantas coletas foram enfileiradas.
- A gravação mostra os cartões e a atualização ao vivo, ou registra que as tarefas terminaram entre consultas.
- O terminal mostra eventos `canonical_job_attempt` com os nomes dos containers e os resultados disponíveis.
- A narração distingue a capacidade configurada da simultaneidade observada.
