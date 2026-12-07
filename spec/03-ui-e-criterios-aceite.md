# 03 - Experiência em Telas, Modais e Critérios de Aceite (Ciclo 3)

## Organização em três abas

### Resumo

Exibe os KPIs do motor (pedidos abertos/resolvidos, dinheiro em risco, valor recuperável, capacidade, backlog e cobertura) e os principais agrupamentos por tipo de exceção e transportadora/UF. O botão **Gerar plano de ação** chama `plano_fila_dia` e renderiza fila, corte de capacidade e estado `Groq` ou `Fallback determinístico`.

### Fila de Exceções

Mantém uma tabela enxuta com filtros essenciais por tipo e status, controle de capacidade diária e badges **Atacar hoje**, **Backlog** ou **Tratado nesta sessão**. Exporta a fila em CSV. Clicar em uma linha abre o **Modal de Tratativa do Pedido**, sem navegar para outra página.

### Processos & Cenários

Apresenta o diagnóstico de causa raiz e a simulação de capacidade em blocos independentes. Os botões chamam `diagnostico_processo` e `simular_cenario`; as respostas são exibidas em cards com intervenção, economia estimada, comparação atual/simulada e trade-offs. Resultados podem ser exportados em Markdown.

## Modal de Tratativa do Pedido

O modal cruza e exibe pedido, cliente e transportadora, atraso/SLA, risco, custo e score. O botão **Gerar tratativa com Groq** chama `tratativa_pedido` e renderiza decisão, canal, checklist do operador e mensagem pronta. **Copiar** usa a Clipboard API; **Marcar como tratado** altera apenas o estado da sessão atual e atualiza o badge da fila.

## Critérios de aceite final

- Acesso direto sem login ou senha e navegação clara entre exatamente três abas.
- Todos os números financeiros exibidos vêm de `src/lib/metricas.ts`; a Groq só enriquece texto, checklist e mensagens.
- Cada modo exibe seu JSON em uma apresentação estruturada e sinaliza `Groq` ou `Fallback determinístico`.
- Falha da API, rate limit ou ausência de `GROQ_API_KEY` não quebra a interface: o contrato determinístico continua renderizável.
- `GROQ_API_KEY` é lida apenas no servidor via `process.env.GROQ_API_KEY`.
- Fila exportável em CSV; plano, diagnóstico e simulação exportáveis em Markdown.
- `npm run lint` e `npm run build` passam sem erros de TypeScript ou ESLint.
- Projeto pronto para GitHub/Vercel, usando a chave definitiva nas Environment Variables e removendo a publicação após o processo seletivo.
