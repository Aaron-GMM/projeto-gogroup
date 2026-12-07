# 00 - Visão e Objetivo

## Problema Escolhido
Problema 2: Operações — Priorização, investigação de causa raiz e resolução de pedidos com exceção (atraso, extravio, falha na produção da personalização, pagamento pendente, ruptura ou endereço divergente).

## Objetivo
Substituir o tratamento atual por ordem de chegada por uma Torre de Controle Operacional com Agente de IA que:
1. Calcule o risco financeiro e a prioridade real de cada pedido com exceção respeitando a capacidade diária do time.
2. Diagnostique causas raiz sistêmicas (transportadora, UF/cidade, tipo de exceção, máquina e turno de personalização).
3. Execute ações úteis: monte a fila priorizada do dia, defina a tratativa recomendada por pedido (reenvio, reembolso, contato com transportadora/cliente, ajuste operacional) e gere planos de ação concretos com impacto financeiro estimado.

## Restrições
- Aplicação web pública, sem login ou senha.
- Não é apenas um chatbot genérico: o agente produz decisões estruturadas, filas acionáveis e planos de intervenção.
- Não altera os arquivos CSV originais durante a navegação.