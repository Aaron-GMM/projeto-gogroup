# 05 - Testes Unitários

## Ferramenta e execução

O projeto usa Vitest. `npm test` executa a suíte em modo não interativo; `npm test -- --watch` é opcional para desenvolvimento. Os testes ficam em `tests/` e podem importar diretamente as funções determinísticas de `src/lib/`.

## Cobertura mínima do Ciclo 1

Os testes devem confirmar os dados reais: 2.042 pedidos, 1.300 clientes, 110 registros de transportadoras, data de referência, capacidade de 150 tratativas e taxas/custos carregados de `parametros.md`.

Devem cobrir atraso em dias úteis, desvio contra SLA, cancelamento e dinheiro em risco, custo da ação versus valor protegido/recuperável, score, corte configurável de capacidade, comparativo ordem de chegada versus prioridade e agregações de causa raiz por tipo, transportadora/UF, máquina/turno e marca.

## Cobertura do Ciclo 2

Os quatro modos (`tratativa_pedido`, `plano_fila_dia`, `diagnostico_processo`, `simular_cenario`) devem retornar JSON estruturado válido. A suíte deve exercitar o fallback sem chave Groq, validar chaves obrigatórias e confirmar que pedidos, capacidades e valores vêm do motor determinístico. Chamadas externas à Groq não fazem parte do teste unitário.

## Critério de aceite

Todo pull request deve passar `npm test`, `npm run lint` e `npm run build`. Falhas de teste bloqueiam o deploy. Testes não devem modificar CSVs, `.env` ou arquivos dentro de `.next/`.
