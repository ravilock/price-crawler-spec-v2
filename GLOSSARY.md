# Price Crawler

Vocabulário do catálogo, da comparação de preços e do acompanhamento de produtos por empresários. As regras e os limites do MVP estão em [price-crawler.md](price-crawler.md).

## Catálogo e coleta

**Fonte**:
Loja ou ambiente controlado de onde são obtidas páginas de ofertas e informações de venda.
_Avoid_: Fornecedor, quando o sentido for apenas origem da coleta.

**Produto canônico**:
Identidade compartilhada de um produto, incluindo sua variante e embalagem específicas, à qual ofertas de lojas podem ser vinculadas.
_Avoid_: Oferta, produto genérico.

**Variante**:
Configuração de um produto que distingue o item vendido, como capacidade, tamanho ou cor quando relevante à sua identidade.

**Embalagem**:
Apresentação comercial do produto, incluindo quantidade de unidades e conteúdo por unidade.

**Oferta**:
Página de venda de uma loja para um item, com suas condições de preço e disponibilidade ao longo do tempo.
_Avoid_: Produto canônico, promoção.

**Vínculo de oferta**:
Associação de uma oferta a um produto canônico cuja identidade corresponde ao item vendido.
_Avoid_: Equivalência entre substitutos.

**Descoberta**:
Identificação de novas páginas de ofertas em listagens ou mapas de uma fonte aprovada.
_Avoid_: Monitoramento.

**Ciclo de coleta**:
Execução destinada a obter uma observação de uma oferta, abrangendo a tentativa inicial e suas eventuais retentativas.
_Avoid_: Tentativa, quando se tratar do ciclo completo.

**Verificação de trabalho pendente (scan)**
A scan looks for sources or offers with work due.

## Preços e revisão

**Observação coletada**:
Registro do preço, da condição de pagamento e da disponibilidade encontrados em uma oferta em determinado instante. Sua existência não significa que o preço foi aceito para comparação.
_Avoid_: Preço publicado.

**Preço publicado**:
Preço de uma observação aceita para exibição e comparação, sujeito à disponibilidade e à atualidade da oferta.
_Avoid_: Preço coletado, quando ainda estiver pendente de revisão.

**Melhor preço**:
Menor preço publicado elegível entre as ofertas de um mesmo produto canônico. Refere-se ao preço à vista do item, sem representar o custo total entregue.
_Avoid_: Menor custo total, preço de uma cesta.

**Preço vencido**:
Preço cuja observação ultrapassou o prazo de atualidade admitido para comparação.
_Avoid_: Produto indisponível.

**Disponibilidade desconhecida**:
Situação em que a evidência coletada não permite afirmar se a oferta está disponível, inclusive quando há informações contraditórias.
_Avoid_: Indisponível, falha de coleta.

**Anomalia de preço**:
Queda suspeita em relação ao histórico da própria oferta que exige avaliação operacional antes de sua publicação.
_Avoid_: Promoção confirmada, alerta pessoal de queda.

## Acompanhamento pessoal e operação

**Empresário**:
Pessoa com acesso ao acompanhamento privado de produtos de interesse para seu negócio.
_Avoid_: Organização, quando se tratar da conta individual.

**Gestor**:
Responsável pela manutenção do catálogo e pela revisão de vínculos, observações suspeitas e falhas de coleta.
_Avoid_: Empresário, administrador de perfis.

**Monitoramento**:
Acompanhamento pessoal de um produto canônico por um empresário, ao qual podem ser associadas regras de alerta.
_Avoid_: Coleta de oferta, cadastro de produto.

**Grupo de interesse**:
Lista privada de produtos organizada por um empresário. Seus itens não são necessariamente substitutos e não formam uma cesta com custo agregado.
_Avoid_: Grupo de equivalência, cesta de compra.

**Regra de alerta**:
Condição definida pelo empresário para receber avisos sobre o melhor preço de um produto monitorado.
_Avoid_: Notificação.

**Notificação**:
Aviso pessoal gerado quando uma regra de alerta é satisfeita, disponível para consulta e marcação de leitura.
_Avoid_: Regra de alerta, anomalia operacional.
