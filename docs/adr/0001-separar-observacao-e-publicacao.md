# Separar observação coletada de preço publicado

O crawler pode extrair preços incorretos, e publicar imediatamente toda queda suspeita contaminaria comparações e alertas pessoais. Decidimos preservar observações coletadas imutáveis e registrar separadamente sua revisão e publicação: anomalias aguardam decisão do Gestor, enquanto somente preços aceitos, disponíveis e atuais participam da comparação. Aceitamos o atraso na divulgação de promoções reais em troca de rastreabilidade e controle sobre informações suspeitas; os critérios estão em [price-crawler.md](../../price-crawler.md#52-observação-coletada-e-preço-publicado).

A revisão preserva o instante original da coleta: aprovação não torna um preço vencido atual nem substitui uma publicação baseada em coleta mais recente. O histórico público contém dados publicados, enquanto a operação conserva acesso às observações pendentes ou rejeitadas e às decisões, respeitando a retenção das evidências.
