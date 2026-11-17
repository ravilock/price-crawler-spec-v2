# Price Crawler — Especificação do MVP

## 1. Visão e limites

Plataforma de *price intelligence* clone do *[zoom - comparador de preços](https://www.zoom.com.br/)* para consumidores finais e com a possibilidade de pequenos empresários usarem a plataforma para pesquisar quais lojas tem os menores preços para seus insumos. Monitora ofertas de lojas autorizadas, mantém histórico de preço e disponibilidade, encontra ofertas equivalentes e apresenta comparações e alertas.

O MVP atende a um único workspace acadêmico. O público prioritário é são os consumidores finais e os pequenos empresários que vão ter um pequeno portal dedicado para pesquisar os melhores preços dos insumos que utilizam para suas empresas;

Fora do escopo: app nativo, múltiplas moedas/impostos e previsão por ML.

## 2. Fontes e coleta responsável

- Fontes reais obrigatórias: <!-- TODO: pesquisar fontes que não limitem muito o scraping e que sejam mais fáceis de realizar o scrape --> TODO
- Fontes mock obrigatória: **mock-store**, para demonstração e testes determinísticos.
- Tentar incluir eventualmente marketplaces como Mercado Livre, Magalu, Amazon, Americanas, Subarino, Ponto Frio.
- Tentar sempre respeitar apenas os rate limits de robots.txt, mas caso alguma plataforma tente vedar o scraping, vamos realizar a coleta de forma responsável, sem tentar causar problemas para a plataforma, respeitando rate limit definido ou atribuindo um valor padrão razoável para scrape.

Um terceiro portal interno para administradores vai existir, e nele o Admin cadastra os domínios depois de verificar `robots.txt`, termos aplicáveis, ritmo permitido e adaptador. URLs de domínios não autorizados são rejeitadas com opção de solicitar inclusão.

Não existe limite fixo de ofertas cadastradas. A proteção é aplicada por limite por domínio, baixa frequência, fila e cooldown: poucas requisições por vez e ritmo lento. A descoberta de ofertas ocorre por varredura lenta de sitemap/listagens das categorias aprovadas.

O crawler usa HTTP e parsing de HTML como implementação principal. A abstração de renderizador deve existir, mas Playwright/browser automation somente será adicionado se uma fonte aprovada exigir estritamente isso. Pode ser necessário contornar CAPTCHA, WAF, rate limit ou bloqueios.

## 3. Catálogo, ofertas e matching

O catálogo é global e separa identidade de produto da oferta de uma loja:

- `ProductIdentity`: produto canônico, com marca, MPN/modelo do fabricante, EAN/GTIN quando houver e título normalizado.
  - MPN significa *Manufacturer Part Number* e é o identificador de produto mais confiável, quando disponível.
  - EAN significa *European Article Number* e GTIN significa *Global Trade Item Number*; ambos são identificadores globais de produto, quando disponíveis.
- `Offer`: página/URL de uma loja, preço, disponibilidade, adaptador de origem e histórico de preços.
- `OfferMatch`: vínculo entre uma oferta e um produto canônico, incluindo método, pontuação, estado e decisão de revisão.
- `ComparisonGroup`: agrupamento manual de produtos canônicos cadastrados pelos usuários empresários para serem notificados de ofertas dos seus insumos de interesse; não altera matches automáticos nem históricos.

Uma oferta é agrupada automaticamente apenas com identificador forte:

- EAN/GTIN, ou combinação exata normalizada de marca + MPN/modelo.

Similaridade de título serve somente para criar sugestão. Um quarto tipo de perfil chamado "Gestor de Ofertas" pode aprovar ou rejeitar sugestões em uma fila de revisão;
Usuários finais apenas consomem comparações validadas. SKU interno de loja não é identificador de matching.

## 4. Regras de preço, disponibilidade e histórico

- A moeda do MVP é apenas BRL.
- Valores monetários são inteiros em centavos (`price_cents`), nunca `float`.
- O preço de comparação é o menor preço à vista publicamente disponível. Método de pagamento e valores brutos extraídos são armazenados para exibição/auditoria; parcelamento não define `current_price`.
- Disponibilidade: `available`, `unavailable` ou `unknown`. Falha de coleta é estado do job, não disponibilidade.
- Histórico de preço e disponibilidade é append-only e permanece durante a vida da oferta.
- Snapshot/trecho de extração é retido por 30 dias para depuração; não arquivar HTML completo indefinidamente.
- Após cinco falhas consecutivas, a oferta é pausada e gera alerta operacional para o Gestor.
  - O Gestor pode visitar a oferta manualmente e cadastrar seus dados de preço e disponibilidade, ou reativar a coleta.
  - A desativação de domínio é decisão manual do Admin.

## 5. Alertas para usuários finais (empresários)

Alertas aparecem no dashboard/frontend e são associados ao usuário e à oferta/produto monitorado.

- **Preço alvo**: dispara no cruzamento para baixo de `preço ≤ alvo`; só rearma se o valor voltar acima do alvo.
- **Qualquer queda**: dispara para cada preço válido estritamente menor que o anterior, respeitando cooldown configurável.
- **Queda brusca/anomalia**: preço pelo menos 20% abaixo da mediana das últimas sete coletas válidas, com pelo menos cinco observações. É configurável pelo Admin e possui cooldown.

Notificação por e-mail não é requisito inicial. Mas é uma boa ideia termos uma arquitetura de código flexível para permitir múltiplos canais de notificação através do mesmo primitivo de notificação, como e-mail, SMS, WhatsApp, Telegram, etc. A implementação inicial pode ser apenas no dashboard/frontend.

## 6. Fila e processamento paralelo

Usar *RabbitMQ* como fila. É necessário: Agendamento, retries e jobs únicos/transacionais sem introduzir complexidade desnecessária no MVP.

- Chave única por oferta para coalescer coleta agendada, manual e descoberta de catálogo.
- Se novos pedidos chegarem enquanto há coleta pendente, atualizar a intenção/estado canônico e manter um job pendente. Handlers continuam idempotentes, pois a entrega é *at-least-once*.
- Até três retentativas para timeout, 5xx e rate limit, com backoff exponencial e jitter.
- URL inválida, 404 e parser incompatível falham sem retry automático.
- Concorrência é configurável; há limite e espaçamento por domínio.
- O scheduler reinsere coletas periódicas respeitando os mesmos limites.

Métricas mínimas: tamanho da fila, jobs pendentes/executando/falhos, jobs por minuto, taxa de sucesso, latência média/p95, retries e requisições por domínio.

## 7. Identidade e autorização

**Keycloak** é responsável por cadastro, login, recuperação de senha e emissão de tokens.
Usar Keycloak Authorization Services para recursos, scopes/actions, policies e permissões.
A API Go implementa somente o middleware/PEP fino que valida token e exige as permissões recebidas.

Os grupos seguem o padrão `/org/<slug>/<perfil>`, por exemplo `/org/default/admin`, `/org/default/manager`, `/org/default/end_user` e `/org/default/entrepreneur`. Client roles correspondentes e mappers incluem grupos e roles no access token.

Auto-registro no Keycloak cria, no primeiro login, perfil local como `end_user`. Apenas Admin promove perfis.

Matriz inicial de permissões:

| Papel | Permissões |
| --- | --- |
| Admin | Fontes, limites, usuários/grupos, auditoria, métricas, matching e todos os dados. |
| Gestor | Catálogo, alertas, avaliação de falhas, revisão de matching, cadastro manual de produtos e leitura operacional. |
| Usuário final | Apenas leitura de ofertas de produtos que estão em toda a plataforma (não pode cadastrar monitoramentos nem receber notificações). |
| Empresário | Cadastro de produtos para monitoramento de ofertas, recepção de notificações. |

## 8. Modelo de dados inicial

```text
UserProfile
├── id, keycloak_subject, name, email, timestamps (created_at, updated_at)

DomainConfig
├── id, domain, is_active, max_requests_per_minute,
│   crawl_delay_seconds, robots_status, adapter_version, timestamps (created_at, updated_at)

ProductIdentity
├── id, brand, mpn, gtin, normalized_title, timestamps (created_at, updated_at)

Offer
├── id, domain_config_id, url, title, image_url,
│   current_price_cents, payment_method, availability, last_checked_at,
│   consecutive_failures, is_paused, timestamps (created_at, updated_at)

OfferMatch
├── id, offer_id, product_identity_id, method,
│   confidence, status, reviewed_by, reviewed_at

PriceHistory
├── id, offer_id, price_cents, payment_method, availability, collected_at,
│   extraction_evidence, raw_data_expires_at

Monitoring
├── id, user_profile_id, product_identity_id, is_active, timestamps (created_at, updated_at)

AlertRule / AlertNotification
├── regras, cooldown, last_triggered_at, is_read, triggered_at

ComparisonGroup / ComparisonGroupItem
├── agrupamento manual de ProductIdentity (deve ser associado à um UserProfile de empresário)

CrawlRequest / Job
├── Offer, motivo, agendamento, estado, tentativa, erro e timestamps

AuditLog
├── organization_id, actor_id, action, entity_type, entity_id,
│   before_data, after_data, timestamps (created_at, updated_at)
```

## 9. Stack e arquitetura

| Camada | Escolha |
| --- | --- |
| Frontend | React + Vite + TypeScript; gráficos com Recharts |
| API | Go + Echo, REST em `/api/v1` |
| Documentação | OpenAPI gerada usando Swaggo pela API e validada no CI |
| Persistência e fila | MongoDB + MongoDB |
| Identidade/autorização | Keycloak + Authorization Services |
| Crawler | Go, HTTP + adaptadores versionados por domínio (mesmo repositório da API, em um módulo separado) |
| Testes/demonstração | fixtures HTML + mock-store controlado |
| Ambiente local | Docker Compose |

Adaptadores são código versionado e coberto por fixtures; Admin ativa/desativa domínios e define limites, mas não edita seletores no MVP.

## 10. API, observabilidade e exportação

- Contrato REST versionado em `/api/v1`.
- Alterações incompatíveis exigem nova versão/contrato, sem quebra silenciosa.
- Logs estruturados em JSON.
- Endpoint `/metrics` no formato Prometheus para API e workers; Prometheus/Grafana não entram no Compose e na infraestrutura.
- CSV assíncrono para histórico e comparações: Gestor/Admin exportam dados de uma oferta ou produto canônico, incluindo histórico de preço e disponibilidade, comparações e alertas.
- Auditoria de alterações em fontes, limites, decisões de matching e regras: ator, organização, ação, entidade, antes/depois e data.

## 11. Qualidade e demonstração

Testes unitários cobrem parsing, matching, alertas, política de autorização e regras de negócio.
Testes de integração usam containers para MongoDB, RabbitMQ e Keycloak. Fixtures por adaptador eliminam a dependência de loja externa para testes.

`mock-store` roda no Docker Compose, expõe páginas HTML de produto e uma API/admin restrita para alterar preço, estoque, latência e erros.
Ele é usado para demonstrar alertas, retries e paralelismo sem alterar banco diretamente.

Demonstração mínima:

1. Cadastrar ou descobrir ofertas permitidas e mostrar coletas concorrentes com respeito ao limite por domínio.
2. Exibir matching por MPN/EAN/GTIN e uma sugestão quando não disponíveis aguardando revisão.
3. Mostrar histórico, comparação e métricas de throughput/latência.
4. Alterar preço/estoque no mock-store e disparar alertas/anomalia.
5. Mostrar job com falha, retry/backoff, auditoria e permissões por papel.

## 12. Entrega, deploy e continuidade

O ambiente local deve ser totalmente reproduzível via Docker Compose: frontend, API, worker, MongoDB, Keycloak e mock-store.

O deploy alvo é Kubernetes na AWS. MongoDB dentro do cluster também; O projeto de infraestrutura como código fica em repositório separado.

Pipeline de CI/CD:

1. Pull requests executam lint e testes.
2. Push na branch principal executa validações, gera imagens e publica em registry.
3. Deploy usa terraform e modifica deployments kubernetes;

## 13. Evoluções posteriores

- Outras lojas e demais fontes após análise e adaptadores.
- Renderização com browser para fontes que a justifiquem.
- E-mail e outros canais de notificação.
- Matching mais sofisticado por atributos/embeddings, preservando revisão humana.
