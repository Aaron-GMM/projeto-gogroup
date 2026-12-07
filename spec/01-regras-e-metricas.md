# 01 - Regras de Negócio e Métricas (Ciclo 1)

## Fonte de verdade e cruzamentos

Antes de calcular, ler `data/problema-2/dicionario_de_dados.md` e `parametros.md`. `src/lib/dados.ts` carrega os parâmetros do Markdown e normaliza campos vazios, números inválidos e datas ausentes sem produzir `NaN` ou `Infinity`.

Cada pedido de `pedidos_excecao.csv` é cruzado:

- com `clientes.csv` por `customer_id`, usando pedidos acumulados, receita e contatos;
- com `transportadoras.csv` por `transportadora + uf`, com fallback para a transportadora quando a combinação não existe;
- com os parâmetros de custo, cancelamento, feriados, data de referência e capacidade diária.

## Métricas determinísticas por pedido

- `dias_atraso`: dias úteis entre `data_prometida` e `data_entrega`; para pedidos sem entrega, usa 30/09/2026.
- `prazo_esperado_dias_uteis`: 1 dia útil de separação + `sla_contratado_dias_uteis`.
- `desvio_sla_dias_uteis`: máximo entre zero e os dias úteis desde `data_pedido` até a data observada menos o prazo esperado.
- `cancelamento_estimado`: `valor × taxa_de_cancelamento(dias_atraso)`, usando 4% (1–2 dias), 10% (3–5), 22% (6–10) ou 40% (>10).
- `dinheiro_em_risco`: cancelamento estimado + parcela de retenção/LTV exposta. A recompra-base é 70% para receita acima de R$ 1.500 e 28% nos demais; contatos de atendimento reduzem essa taxa pela metade.
- `custo_estimado`: reembolso usa o valor pago; contato/regularização usa R$ 9; reenvio e falha de personalização usam `24% do valor + custo_medio_frete`.
- `valor_protegido_estimado`: exposição financeira que a tratativa busca evitar; `valor_recuperavel = máximo(0, valor_protegido_estimado - custo_estimado)`.
- `roi_tratativa`: `(valor_recuperavel - custo_estimado) / custo_estimado`, com zero quando o custo é zero.

## Priorização e capacidade

`score_prioridade` soma dinheiro em risco, urgência (`8 × dias_atraso`), violação de SLA (`5 × desvio_sla`), valor de cliente, contatos e viabilidade de recuperação. Pedidos abertos são ordenados descendentemente por esse score. `na_fila_do_dia` é verdadeiro para os primeiros N pedidos, onde N é a capacidade de `parametros.md` (150 por padrão) ou a capacidade da simulação.

## Causa raiz e auditoria

`src/lib/metricas.ts` gera agregações com volume, risco, valor protegido, valor recuperável e participação por `tipo_excecao`, `transportadora + uf`, `maquina + turno` e `marca`. Também expõe `resumoExecutivo` (totais, cobertura, custo da fila e backlog), `qualidadeDados` (joins ausentes, datas inválidas e números não finitos) e os parâmetros efetivamente usados.

O script `npm run verify:data` imprime os totais reais, top gargalos e top pedidos da fila do dia para conferência matemática.
