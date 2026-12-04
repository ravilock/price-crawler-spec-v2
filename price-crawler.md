# Price Crawler — Especificação do MVP

## 1. Objetivo, entrega e limites

O Price Crawler permite que consumidores consultem preços e que pequenos empresários acompanhem os produtos usados em seus negócios. O sistema coleta ofertas de lojas aprovadas, mantém histórico, compara o mesmo produto entre ofertas e notifica empresários sobre preços de interesse.

A entrega é prevista para a primeira semana de dezembro de 2026. A equipe tem cinco integrantes, com dois desenvolvedores prováveis e disponibilidade esporádica nos fins de semana. Esta especificação orienta a implementação, inclusive com apoio de IA e posterior uso de Spec Kit; instalar ou gerar artefatos dessa ferramenta não faz parte desta entrega documental.

O MVP tem uma aplicação, um catálogo compartilhado e um único workspace acadêmico. O catálogo é público; áreas pessoais e operacionais exigem autenticação. O componente acadêmico central é **processamento paralelo**, comprovado por experimento controlado integrado ao crawler. IA, GPU e previsão de preços não são requisitos.

A execução reproduzível via Docker Compose é obrigatória. A integração com **uma loja real** e a descoberta automática de ofertas são critérios de conclusão; o mock-store complementa testes e demonstrações, mas não substitui a fonte real.

Os termos do domínio estão em [GLOSSARY.md](GLOSSARY.md). Os requisitos acadêmicos gerais permanecem em [requisitos.md](requisitos.md), complementados pelas entregas obrigatórias de [requisitos-por-sprint.md](requisitos-por-sprint.md). As sprints serão simuladas como marcos sequenciais de aceite, sem duração semanal obrigatória; suas evidências devem corresponder ao trabalho efetivamente realizado.

## 2. Perfis e fluxos de uso

| Perfil | Capacidades |
| --- | --- |
| Visitante | Consultar catálogo público, comparações validadas e histórico publicado. |
| Consumidor (`end_user`) | Mesmas consultas públicas, com conta; sem monitoramentos ou notificações pessoais. |
| Empresário (`entrepreneur`) | Consultar catálogo e gerenciar seus monitoramentos, regras, notificações e grupos de interesse. |
| Gestor (`manager`) | Cadastrar URLs e produtos canônicos, revisar vínculos e anomalias, acompanhar falhas e reativar coletas. |
| Admin (`admin`) | Capacidades operacionais do Gestor, gestão de fontes e limites, auditoria e promoção de perfis pelo console do Keycloak. |

Visitante é uma condição de acesso, não um quinto perfil cadastrado. As áreas pertencem à mesma aplicação; não são portais independentes.

Fluxos completos obrigatórios:

1. Visitante encontra um produto, consulta ofertas comparáveis e histórico, identifica condição de pagamento e atualidade e acessa a página da loja.
2. Empresário seleciona um produto existente, cria monitoramento e regra, organiza seus interesses em grupos e consulta/marca notificações como lidas.
3. Gestor cadastra uma URL de domínio aprovado ou acompanha ofertas descobertas, resolve vínculos pendentes e revisa observações suspeitas.
4. Admin configura uma fonte, seus limites e categoria aprovada; a operação acompanha coletas, falhas e métricas.

Empresários não cadastram URLs nem produtos canônicos. Inclusão de produtos fica a cargo da operação; não existe fluxo formal de solicitação no MVP. Um grupo reúne produtos de interesse, sem declarar substituição, calcular cesta ou comparar embalagens diferentes por unidade.

Os três módulos funcionais usados nas entregas acadêmicas são: **catálogo e comparação**, **coleta e revisão operacional** e **monitoramentos e notificações**. Autenticação, persistência e autorização são capacidades compartilhadas entre eles.

### 2.1. Pesquisa, filtros, dashboard e relatórios

- Catálogo: pesquisa por título, marca, modelo e GTIN; filtros por loja e disponibilidade. Os resultados respeitam a publicação e a validade de preços definidas na seção 5.
- The operations dashboard shows counts of fresh offers, expired offers, failed collections, and pending reviews. Managers and admins can filter by domain and status. Each count opens its filtered list.
- Entrepreneurs use the existing monitoring and notification screens. Sprint 7 delivers the operations dashboard only.
- Relatório de histórico por produto/oferta: consulta em tela com período e filtros por loja e disponibilidade, apresentando data da coleta, preço, condição de pagamento e disponibilidade. Usar somente observações publicadas nas consultas públicas; não tratar preço histórico como preço atual.
- Pesquisas, filtros, indicadores e relatórios consultam dados persistidos e respeitam permissões. Prever estados de carregamento, ausência de resultados, erro e navegação entre resumo e detalhe.

Exportação de arquivos fica para evolução. A justificativa da Sprint 7 deve registrar que os fluxos do MVP são atendidos por consultas, filtros e relatórios na aplicação, sem requisito de consumo externo dos dados. O relatório em tela continua obrigatório, independentemente da exportação.

## 3. Fontes e descoberta

### 3.1. Pesquisa e validação inicial obrigatória

Antes de desenvolver o adaptador definitivo, pesquisar uma fonte que atenda aos requisitos e comprovar:

- Acesso por cliente HTTP e extração de preço em BRL, condição de pagamento, disponibilidade e identidade do produto.
- Discovery of offer pages from an approved category or an approved store-wide scope. Use a sitemap or listings.
- Verificação de `robots.txt`, termos aplicáveis e limites, com registro da avaliação pelo Admin.
- Possibilidade de obter fixtures e demonstrar uma coleta real sem depender de renderização por navegador.

Candidatas iniciais, ainda **não aprovadas**:

| Candidata | Categoria inicial | Validação necessária |
| --- | --- | --- |
| [Kalunga](https://www.kalunga.com.br/depto/informatica/mouses-wireless/1/150) | Mouses | Confirmar HTTP, regras de acesso e consistência entre HTML visível e dados estruturados de estoque. |
| [RoboCore](https://www.robocore.net/placa-raspberry-pi) | Placas Raspberry Pi | Confirmar extração de preço na página de produto, identidade e regras de acesso. |

Essas candidatas não limitam a pesquisa. Registrar a fonte escolhida, categoria, URLs de amostra, evidências de extração, limitações e resultado da avaliação. Se nenhuma for viável, continuar a pesquisa: a integração real permanece obrigatória.

### 3.2. Política de coleta

- Implementação inicial por HTTP e parsing de HTML, com adaptadores versionados por domínio e fixtures. Browser fica para evolução.
- Admin aprova domínios e configura limites; seletores e parsers são código, não configuração editável pela interface.
- Rejeitar URLs e redirecionamentos para domínios não aprovados. Aplicar a mesma validação aos links descobertos.
- Respeitar restrições de acesso e limites conservadores. CAPTCHA ou bloqueio exige pausa e avaliação; o MVP não prevê contorno de CAPTCHA, WAF ou rate limits.
- Sprint 5 must support category-based and store-wide discovery. An Admin selects and approves the scope for each source.
- Run discovery daily. Use an initial configurable limit of **100 active offers**. At the limit, stop registering offers and continue collecting existing offers.
- Uma requisição simultânea por domínio e intervalo mínimo inicial de **10 segundos** entre inícios de requisição. Limites mais conservadores da fonte prevalecem.
- Descoberta, coleta periódica, solicitação operacional e retries compartilham o orçamento do domínio, mesmo com vários workers.
- Deduplicar URLs de ofertas ao cadastrar ou descobrir novamente a mesma página.

Sprint 5 acceptance must cover both discovery scopes. In a category scope, exclude offers outside the approved category. In a store-wide scope, discover offers across approved store paths. In both scopes, apply URL approval, deduplication, the offer limit, and the shared domain request budget. Record the tests and results.

O mock-store é uma fonte controlada adicional, obrigatória para testes e demonstração.

## 4. Catálogo e identidade

O catálogo separa **produto canônico**, **oferta** e **vínculo de oferta**. Um produto canônico representa uma identidade com variante e embalagem específicas. Uma oferta representa uma página de venda de uma loja.

O vínculo automático exige GTIN/EAN válido ou combinação exata normalizada de marca + MPN/modelo, com concordância de variante e embalagem. SKU interno de loja não identifica o produto entre lojas. Identificadores conflitantes ou atributos insuficientes para distinguir variantes exigem revisão manual do gestor.

Similaridade de título produz somente sugestões. O Gestor pode vincular uma oferta a produto existente ou criar o produto canônico correto. Uma oferta tem no máximo um vínculo aprovado vigente; decisões anteriores permanecem auditáveis. Ofertas sem vínculo validado ficam na área operacional, fora da comparação e do catálogo público.

Grupos de interesse são privados e pertencem a um empresário. Seus itens referenciam produtos do catálogo; não modificam vínculos, histórico nem regras de matching. Monitoramentos e regras pertencem ao empresário, independentemente dos grupos usados para organizá-los.

## 5. Observações, publicação e comparação

### 5.1. Preço e disponibilidade

- Moeda única: BRL; valores em centavos inteiros, nunca `float`.
- Comparar o menor preço à vista publicamente disponível, incluindo Pix. Exibir a condição de pagamento junto ao preço.
- Excluir frete, cupons, clubes, assinaturas e preços exclusivos de login. Parcelamento não define o preço de comparação. Informar que o valor não representa o custo total entregue.
- Disponibilidade: `available`, `unavailable` ou `unknown`. Contradição entre HTML visível e dados estruturados resulta em `unknown` e preservação da evidência.
- Falha de coleta é estado operacional, não indisponibilidade do produto.

Cada oferta é coletada a cada **6 horas**. O preço vence **24 horas** após a coleta válida que o originou. Exibir data da coleta e estado de atualidade. Uma tentativa fracassada, revisão ou leitura da página não renova essa data.

O melhor preço de um produto é o menor preço publicado entre ofertas com vínculo aprovado, disponibilidade `available` e coleta ainda válida. Uma observação nova indicando indisponibilidade ou estado desconhecido retira a oferta da comparação; não reutilizar seu estoque anterior. Na ausência de oferta elegível, mostrar que não há preço atual comparável, sem fabricar preço zero.

### 5.2. Observação coletada e preço publicado

Guardar cada observação válida, mesmo sem mudança de preço, com data original, disponibilidade e evidência. Observações são imutáveis; decisões de revisão são registros separados. O histórico permanece durante a vida da oferta. Trechos de extração e dados brutos de depuração expiram após **30 dias**, sem apagar os fatos normalizados nem a auditoria.

Uma observação não suspeita pode atualizar o estado publicado. Uma queda de **pelo menos 20%** frente à mediana das últimas **sete observações publicadas anteriores da mesma oferta**, com preço válido e ao menos **cinco observações anteriores**, gera revisão operacional. Pendentes e rejeitadas não compõem a referência; a observação em avaliação também não entra na própria mediana.

- Observação suspeita permanece pendente e não altera o preço comparado nem dispara alerta pessoal. O preço anteriormente publicado só continua elegível enquanto cumprir disponibilidade e validade.
- Aprovação permite publicar o preço e avaliar alertas se a observação ainda for atual. Aprovar não renova a coleta; dado vencido exige nova coleta.
- Uma decisão tardia não substitui um estado publicado de coleta mais recente. Rejeição mantém o preço suspeito fora da comparação.
- Histórico público mostra dados publicados; observações pendentes/rejeitadas e suas evidências ficam disponíveis à operação.
- Não há digitação manual de preços no MVP.

A justificativa dessa separação está no [ADR 0001](docs/adr/0001-separar-observacao-e-publicacao.md).

## 6. Monitoramentos e notificações

The entrepreneur monitors a canonical product. Alert rules use the lowest valid price for that product across eligible offers. The system saves notifications and their read state. Entrepreneurs use the notification screen to see their own notifications. The system protects each entrepreneur's personal data.

Monitoramentos constituem o **CRUD principal** demonstrado na Sprint 3: criar para um produto existente, listar/consultar, atualizar a ativação e excluir. Todas as operações funcionam pela interface e API, com persistência e controle de propriedade. A exclusão encerra as regras associadas e impede novos disparos, preservando notificações já emitidas, sua identificação histórica e a auditoria; não remove produtos, ofertas nem histórico de preços. Uma recriação começa com novas regras e estado de avaliação. O catálogo mínimo necessário ao CRUD pode ser cadastrado pela operação antes da conclusão do crawler.

| Regra | Comportamento |
| --- | --- |
| Preço-alvo | Avisar na primeira avaliação com preço válido se `preço ≤ alvo`, inclusive ao criar a regra. Depois, só rearmar quando um preço válido voltar acima do alvo. |
| Qualquer queda | Exigir referência anterior válida e avisar quando o melhor preço ficar estritamente menor; cooldown de **6 horas** por regra. |

Ausência de preço, vencimento ou desaparecimento de oferta não representa queda nem rearma preço-alvo. Depois de um intervalo sem preço elegível, estabelecer nova referência para qualquer queda, evitando comparar períodos sem continuidade. Recalcular o melhor preço após publicações válidas; a aprovação de uma anomalia segue as mesmas regras.

Durante cooldown, atualizar a referência, mas não acumular notificações para envio posterior. O mesmo evento de publicação não pode gerar notificações duplicadas em reprocessamentos. Anomalias são sinais para Gestor/Admin, não um terceiro tipo de alerta pessoal.

A implementação inicial usa apenas notificações internas, separando a regra de negócio do canal de entrega para permitir canais futuros.

## 7. Fila, agendamento e falhas

RabbitMQ transporta jobs; MongoDB persiste o estado canônico da coleta. A entrega é *at-least-once*: consumidores e efeitos persistidos precisam ser idempotentes.

- Coalescer pedidos agendados, operacionais e de descoberta por oferta. Manter uma intenção pendente e impedir coletas simultâneas da mesma oferta.
- Persistir a intenção antes de publicar na fila e prever recuperação/republicação de intenções não entregues. Não pressupor transação atômica entre MongoDB e RabbitMQ.
- Confirmar a mensagem após persistir o resultado; reentrega não duplica observações, histórico ou notificações.
- Permitir até **três retentativas**, além da tentativa inicial, para timeout, 5xx e rate limit, com backoff exponencial e jitter. Respeitar `Retry-After` quando presente e os limites globais do domínio.
- URL inválida, 404 e parser incompatível encerram o ciclo sem retry imediato. Bloqueios seguem a política de pausa e avaliação da fonte.
- Contar um fracasso por **ciclo encerrado**, não por tentativa. Após cinco ciclos consecutivos fracassados, pausar a oferta e sinalizar à operação. Uma coleta válida zera a sequência.
- Gestor pode reativar a coleta após avaliar a causa; Admin controla a ativação do domínio. Pausa não apaga histórico nem prolonga validade de preço.
- Scheduler mantém periodicidade e descoberta diária. Concorrência é configurável, com limites por domínio compartilhados entre workers.

## 8. Arquitetura e autorização

| Camada | Escolha |
| --- | --- |
| Frontend | React + Vite + TypeScript; Recharts para histórico |
| API | Go + Echo; REST em `/api/v1` |
| Contrato | OpenAPI gerada por Swaggo e validada no CI |
| Persistência da aplicação | MongoDB |
| Fila | RabbitMQ |
| Identidade | Keycloak com roles por perfil |
| Crawler | Go, HTTP e adaptadores por domínio, em componente separado no mesmo repositório do backend/API |
| Testes | Fixtures HTML, mock-store e containers de integração |
| Execução | Docker Compose |

A organização dos repositórios foi esclarecida pela equipe na especificação da Sprint 2: `price-crawler-v2-backend` e `price-crawler-v2-frontend` são repositórios Git/GitHub independentes. API e crawler/worker/scheduler compartilham um módulo Go no backend; o frontend permanece uma aplicação única para todos os perfis. Este repositório de especificação e coordenação mantém o Compose compartilhado, a inicialização/verificação do banco e as instruções entre repositórios. Para desenvolvimento local, os checkouts podem ficar em `./services/price-crawler-v2-backend` e `./services/price-crawler-v2-frontend`, com `./services/` ignorado pelo Git deste repositório, sem submódulos. Os nomes não comprovam criação, publicação nem URLs; os endereços reais e revisões serão registrados nas evidências da entrega.

O uso de MongoDB e modelagem documental foi esclarecido e autorizado pelo professor, conforme confirmação da equipe em 17/11/2026. As referências a modelo relacional, tabelas e chaves no roteiro acadêmico serão atendidas pela documentação e implementação de coleções, documentos, referências, índices e validações correspondentes; não exigem troca de banco.

Keycloak gerencia cadastro, login, recuperação de senha e emissão de tokens. A API valida assinatura, emissor, destinatário e expiração do token, aplica roles e verifica propriedade dos recursos pessoais. Não utilizar Keycloak Authorization Services no MVP.

Auto-registro cria conta de consumidor; o primeiro acesso autenticado cria o perfil local associado ao `subject`. Somente Admin promove perfis, pelo console do Keycloak. A aplicação não armazena senhas. O workspace único não exige entidades de organização, caminhos `/org/...` ou `organization_id` na auditoria.

O Compose inclui frontend, API, worker/scheduler, MongoDB, RabbitMQ, Keycloak e mock-store, além da persistência necessária ao Keycloak. Contas, configurações e dados necessários à demonstração devem ser reproduzíveis; segredos não ficam versionados.

## 9. Modelo de dados e interfaces

Este é o modelo lógico mínimo; timestamps de criação/alteração se aplicam aos registros mutáveis. A observação mantém seu instante original de coleta.

| Entidade | Dados e relações principais |
| --- | --- |
| `UserProfile` | Identificador local, `keycloak_subject` único, nome e e-mail. |
| `DomainConfig` | Domínio aprovado, categoria/listagem, ativação, limites, teto, avaliação de acesso e versão do adaptador. |
| `ProductIdentity` | Marca, MPN/modelo, GTIN, título normalizado, variante e embalagem. |
| `Offer` | Domínio, URL única normalizada, título/imagem, vínculo vigente, estado publicado, última tentativa, falhas consecutivas e pausa. |
| `OfferMatch` | Oferta, produto, método, pontuação quando aplicável, estado e decisão de revisão com ator/data. |
| `PriceObservation` | Oferta, ciclo de coleta, preço/condição, disponibilidade, `collected_at`, versão do adaptador, evidência e expiração dos dados brutos. |
| `ObservationReview` | Observação, motivo da suspeita, decisão, justificativa, revisor e data. |
| `PublishedOfferState` | Referência à observação publicada, preço, disponibilidade e instante original; projeção usada na comparação. |
| `Monitoring` | Empresário, produto e ativação; um monitoramento por empresário/produto. |
| `AlertRule` | Monitoramento, tipo, alvo quando aplicável, referência anterior, estado de rearme/cooldown e último disparo. |
| `AlertNotification` | Regra, destinatário, evento causador, preço/oferta, data e leitura. |
| `ComparisonGroup` / `ComparisonGroupItem` | Grupo privado do empresário e produtos integrantes. |
| `CrawlRequest` / `Job` | Oferta, motivo, intenção pendente, agendamento, ciclo, tentativas, estado e erro. |
| `AuditLog` | Ator, ação, entidade, antes/depois e data, sem organização. |

O histórico publicado deriva das observações e decisões; não manter um segundo histórico independente com preços divergentes. Índices e chaves de idempotência devem sustentar as unicidades e reprocessamentos descritos.

A API oferece consultas públicas de catálogo/comparação/histórico; operações pessoais de monitoramentos, grupos, regras e notificações; e operações restritas de fontes, ofertas, revisões, jobs e métricas. Documentar parâmetros, respostas, autenticação e erros na OpenAPI. Alterações incompatíveis exigem nova versão/contrato.

## 10. Observabilidade e auditoria

- Logs estruturados em JSON, com identificação de job, oferta e domínio para diagnóstico.
- Sprint 5 must log store operations in the API and workers. Include category discovery, store-wide discovery, and product retrieval.
- Record the source, operation, request ID, time, outcome, and duration. Include the offer ID when one exists.
- Record the HTTP status and destination host when available. Record redirects, denied requests, blocks, and retry times.
- Exclude tokens, cookies, credentials, raw page content, and sensitive query values from logs.
- Test the logs for successful requests, denied requests, blocks, and failures. Make sure that the logs identify the store operation.
- `/metrics` no formato Prometheus para API e workers. Prometheus/Grafana não são serviços obrigatórios do Compose.
- Medir tamanho da fila, jobs pendentes/executando/falhos, jobs por minuto, taxa de sucesso, latência média/p95, retries e requisições por domínio.
- Auditar mudanças em fontes, limites, catálogo, matching, revisões de observações e regras de alerta, com ator, ação, entidade, antes/depois e data.
- Exibir falhas e pendências de revisão na área operacional; erros apresentados ao usuário devem explicar o problema sem expor detalhes internos.

## 11. Testes e demonstração acadêmica

### 11.1. Cobertura funcional

Testes unitários cobrem parsing, identidade/variante/embalagem, matching, elegibilidade de preços, anomalias e alertas. Fixtures devem incluir conflito de estoque, preço Pix, preço restrito, página indisponível e parser incompatível.

Testes de integração usam MongoDB, RabbitMQ e Keycloak em containers e verificam:

- Permissões por perfil, rejeição de tokens inválidos e isolamento entre dois empresários.
- Cadastro e descoberta deduplicados, teto de ofertas e rejeição de domínio não aprovado.
- Reentrega e recuperação de jobs sem duplicar observações ou notificações; concorrência com limites compartilhados por domínio.
- Retry/backoff, cinco ciclos fracassados, pausa e reativação.
- Vencimento após 24 horas, estoque desconhecido/indisponível e ausência de melhor preço.
- Anomalia com cinco ou mais observações anteriores; aprovação, rejeição, aprovação vencida e revisão de observação anterior ao estado atual.
- Preço-alvo inicial, rearme, queda com cooldown e intervalos sem preço válido.
- Persistência após reinício dos serviços e expiração das evidências sem perda do histórico normalizado.

Testes funcionais pela interface cobrem cadastro/login, CRUD completo de monitoramentos, formulários com campos obrigatórios e dados inválidos, pesquisa, filtros, relatórios e indicadores. Verificar menus, links, redirecionamentos, estados vazios, mensagens de erro e continuidade dos fluxos entre módulos, incluindo acessos permitidos e negados por perfil. Registrar resultados, bugs, correções e retestes nos documentos das sprints correspondentes.

O mock-store expõe HTML de produtos e uma API administrativa restrita para alterar preço, estoque, latência e falhas, sem editar o banco da aplicação diretamente. Testes determinísticos não dependem da disponibilidade da loja externa; a integração real tem verificação própria de aceite.

### 11.2. Experimento serial versus paralelo

Executar o crawler real contra **100 ofertas**, distribuídas igualmente em **quatro domínios locais** do mock-store. Comparar **1 e 4 workers**, com **três repetições** por configuração.

Usar a mesma carga, latência controlada, configuração de limites e ambiente. Cada repetição começa com estado equivalente, sem cache ou jobs anteriores que alterem o trabalho. Configurar o ambiente experimental para que haja trabalho independente entre domínios; seus parâmetros são registrados e não alteram os limites da fonte real.

Registrar duração total, throughput, latência média/p95, erros, retries, requisições por domínio e aceleração medida. O aceite exige maior throughput com quatro workers, conclusão das 100 ofertas sem duplicação e ausência de violações de limites. Não prometer fator fixo de aceleração; explicar gargalos e resultados observados.

### 11.3. Rastreabilidade com requisitos.md

| Requisito acadêmico | Evidência de conclusão |
| --- | --- |
| Problema real e regras de negócio | Fonte real, comparação por identidade, validade de preços, revisão e alertas. |
| Interface, backend e API | Fluxos completos pela aplicação, integrados à API REST documentada. |
| Banco e persistência | Dados recuperáveis após reinício; testes de histórico e recursos pessoais. |
| Autenticação e diferentes perfis | Login/cadastro Keycloak, quatro roles e testes de autorização/propriedade. |
| Integração entre módulos | Descoberta → fila → coleta → revisão/publicação → comparação → notificação. |
| Processamento paralelo | Experimento reproduzível com 1 e 4 workers, métricas e análise de resultados. |
| Testes e documentação | Fixtures, testes unitários/integrados, OpenAPI, instruções de execução e roteiro da demonstração. |
| Funcionalidades completas e apresentação | Execução do fluxo real e dos cenários controlados, com evidências de aceite. |
| Evolução e viabilidade | Marcos abaixo, limites explícitos e funcionalidades posteriores separadas. |

O roteiro por sprint complementa o enunciado geral: dashboard, relatórios, pesquisas e filtros são obrigatórios na Sprint 7; histórico também faz parte deste MVP. A dispensa de exportação exige a justificativa descrita na seção 2.1. Não é necessário acrescentar IA ou GPU para atender ao componente computacional escolhido.

## 12. Sequência de implementação e entrega

### 12.1. Sprints simuladas e critérios de aceite

O prazo acordado é a primeira semana de dezembro de 2026. As sprints 2 a 12 representam marcos de conclusão e evidência, não semanas literais. Trabalho de marcos posteriores pode começar antes, mas cada marco só é declarado concluído quando suas entregas estiverem verificáveis. O roteiro fornecido começa na Sprint 2.

A pesquisa e validação de fonte da seção 3.1 começa no início do projeto e deve resolver a viabilidade antes do adaptador definitivo. A coleta mínima necessária à comparação deve estar funcional na Sprint 4; a Sprint 5 completa descoberta, agendamento e revisão operacional.

| Sprint | Resultado e evidência obrigatórios |
| --- | --- |
| 2 | Repositório GitHub estruturado, link registrado, modelo documental e banco inicial criados, com coleções, índices e validações necessários ao primeiro fluxo. |
| 3 | Conexão ao banco, cadastro/login Keycloak com perfil local persistido, controle inicial de perfis, CRUD de monitoramentos e execução local documentada. Demonstrar as quatro operações e sua persistência. |
| 4 | Módulo de catálogo e comparação completo, com coleta mínima real, histórico e consultas integradas. Comprovar persistência após reinício, validações, mensagens de erro, navegação e commits organizados. |
| 5 | Deliver collection and operational review. Support discovery within an approved category and across an approved store. Include store operation logs, a queue, scheduler, matching, and anomaly review. Record rules, tests, bugs, and corrections. |
| 6 | Módulo de monitoramentos e notificações completo, com grupos e integração de ponta a ponta. Revisar interface/navegação e registrar tratamento das observações efetivamente recebidas na pré-banca. |
| 7 | Deliver the operations dashboard, in-app report, search, filters, and audit records. Record the export decision. Use the [Sprint 7 and Sprint 8 specification](specs/006-operations-and-acceptance/spec.md) for acceptance. |
| 8 | Todas as funcionalidades integradas; permissões demonstradas, usabilidade e regras de negócio revisadas. Registrar e justificar qualquer alteração ou retirada de escopo. |
| 9 | Executar e registrar testes funcionais, validações e navegação, corrigir bugs e atualizar documentação. Consolidar também o experimento de paralelismo e seus resultados. |
| 10 | Sistema estável, interface final, modelo e banco documental consistentes com a implementação, OpenAPI completa e README atualizado. |
| 11 | Manual do usuário, manual técnico e documentação final consolidados; revisão completa do código e organização do GitHub. |
| 12 | Sistema completo e estável, bugs corrigidos e limitações residuais justificadas sem comprometer fluxos essenciais; code freeze, versão identificada, preparação dos dois vídeos e ensaio completo. |

O relatório de cada sprint deve registrar data real, requisitos atendidos, evidências (capturas, resultados de comandos ou demonstrações), testes executados e resultados, bugs/correções/pendências, mudanças de escopo justificadas e referência ao commit correspondente. Registrar observações de pré-banca somente se recebidas; caso contrário, indicar que não houve feedback disponível, sem inventar avaliações. Manter commits descritivos ao longo da execução, mesmo com calendário comprimido.

Pull requests executam lint, testes e validação de contrato. Publicação de imagens e deploy remoto não são critérios de conclusão do MVP.

### 12.2. Documentação obrigatória

- **README:** nome, problema e objetivo, tecnologias, pré-requisitos, instalação/configuração, banco e serviços, comandos de execução, estrutura do projeto, links reais e revisões dos três repositórios e identificação dos integrantes. O README de coordenação orienta o ambiente compartilhado e os checkouts locais; os READMEs do backend e do frontend documentam a construção e a configuração de seus próprios componentes. Outro integrante deve conseguir preparar o ambiente seguindo essas instruções.
- **Manual do usuário:** público-alvo, acesso, telas com imagens, passos dos fluxos principais, cadastros/consultas/relatórios e explicação de mensagens e situações comuns.
- **Manual técnico:** arquitetura, módulos, modelo documental, dependências e ambiente, variáveis sem segredos, instalação, execução, APIs, manutenção e descrição do processamento paralelo com reprodução do experimento.
- **Documentação consolidada:** requisitos e casos de uso, diagramas de arquitetura e fluxos, modelo de dados, regras e funcionalidades efetivamente implementadas, OpenAPI com exemplos, relatórios de sprint e resultados de testes/benchmark. Manter referências entre documentos e atualizar divergências com o código.

Esses materiais são entregáveis da implementação; esta especificação define sua obrigação e não os considera já produzidos. Glossário e ADR complementam os manuais e registros acadêmicos.

### 12.3. Versão final e apresentação

Após o code freeze, permitir somente correções indispensáveis à estabilidade e identificar a versão por tag ou release. Revisar fluxos principais, permissões, persistência e paralelismo antes da apresentação.

Preparar dois vídeos obrigatórios: horizontal **16:9**, com até **10 minutos**, cobrindo problema, solução, arquitetura, tecnologias, funcionamento e processamento paralelo; e vertical **9:16**, curto, para divulgação no Instagram, com as marcações **@pryscillabgoncalves** e **@antenorparnaiba**. A Sprint 12 deve conter o planejamento ou a versão preliminar dos vídeos, conforme o roteiro acadêmico.

Ensaiar preparação do ambiente, verificação dos serviços, demonstração dos módulos e paralelismo, ordem e tempo da apresentação e distribuição das falas. Demonstrar o fluxo com a fonte real: mock-store serve aos cenários controlados e ao benchmark, sem substituir funcionalidades reais por simulação. Registrar problemas encontrados no ensaio e suas correções.

## 13. Evoluções posteriores

- AWS/Kubernetes/Terraform e automação de deploy remoto.
- Outras lojas/categorias e renderização por navegador quando necessária.
- CSV, solicitação formal de inclusão de produtos e administração de usuários dentro da aplicação.
- Digitação manual de preços, mediante definição de procedência e precedência.
- E-mail e outros canais de notificação.
- Comparação de substitutos por unidade, cestas com quantidades e matching mais sofisticado.
- Aplicativo nativo, múltiplas moedas/impostos e previsão por ML.
