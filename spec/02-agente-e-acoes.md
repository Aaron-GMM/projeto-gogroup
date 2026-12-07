# 02 - Agente Multi-Ação e Raciocínio Estruturado (Ciclo 2)

## Contrato de entrada e princípios

O endpoint único `POST /api/agente` recebe `{ "modo": "...", "payload": {} }`. A chave `GROQ_API_KEY` é lida somente no servidor. O backend consulta `src/lib/dados.ts` e `src/lib/metricas.ts` antes de montar o prompt; valores financeiros, scores e quantidades nunca são aceitos da resposta do modelo como fonte de verdade.

O modelo ativo atual é `openai/gpt-oss-120b`. A Groq só enriquece justificativas, recomendações, checklists e mensagens. Se a chave estiver ausente, houver rate limit, timeout, erro HTTP ou JSON inválido, o endpoint retorna o contrato completo com `ai_status: "fallback"` e os textos determinísticos do motor.

## Modos e contratos JSON

### `tratativa_pedido`

Entrada: `{ "order_id": "GB7011007" }`.

Saída:

```json
{
  "modo": "tratativa_pedido",
  "decisao": "Acionar transportadora",
  "canal_destino": "transportadora",
  "custo_estimado": 9,
  "valor_protegido": 501.91,
  "justificativa_numerica": "...",
  "justificativa_operacional": "...",
  "checklist_operador": ["Abrir chamado", "Enviar rastreio"],
  "mensagem_pronta": "...",
  "auditoria": { "score_prioridade": 937.91 },
  "ai_status": "groq"
}
```

### `plano_fila_dia`

Entrada: `{ "capacidade_diaria": 150 }`, com capacidade opcional e filtros futuros no payload.

Saída: `resumo_executivo`, `cobertura_risco_pct`, `lotes_acao` (ação, quantidade, custo e valor protegido), `top_prioridades` (pedido, ação, impacto e motivo), `alerta_backlog`, `ai_status` e `justificativa_corte`.

### `diagnostico_processo`

Entrada: recorte opcional, por exemplo `{ "tipo_excecao": "falha_personalizacao" }` ou `{ "transportadora": "Rota Express" }`.

Saída: `diagnostico_geral`, `caso_a_caso_vs_processo` e `intervencoes_recomendadas`, cada uma com `alvo`, `problema_raiz`, `acao_estrutural`, `economia_estimada` e `indicador_acompanhamento`.

### `simular_cenario`

Entrada: `{ "capacidade_diaria": 200, "foco_tipo_excecao": "atraso_entrega" }`.

Saída: `comparativo_numerico` (atual vs. simulado), `ganho_liquido_estimado`, `recomendacao_executiva`, `tradeoffs` e `ai_status`. A simulação recalcula a fila e a cobertura no motor determinístico.

## Validação

`scripts/verificar-agente.ts` chama os quatro modos contra o motor real, valida JSON, presença das chaves e coerência de pedido/capacidade. O comando `npm run verify:agent` deve ser executado antes do build.
