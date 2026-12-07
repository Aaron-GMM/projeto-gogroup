# GoGroup · Torre de Controle Operacional

Aplicação do Case 02 — Operações. O produto prioriza pedidos com exceção, orienta a tratativa e mostra onde uma mudança de processo reduz risco.

## Arquitetura em três ciclos

- **Ciclo 1 — Motor de Decisão & Dados:** `src/lib/dados.ts` lê os CSVs e `parametros.md`; `src/lib/metricas.ts` cruza pedido, cliente e transportadora, calcula atraso/SLA, risco, custo, valor protegido, score, capacidade e causas raiz.
- **Ciclo 2 — Agente Multi-Ação:** `src/lib/agente.ts` mantém os contratos e fallbacks. `POST /api/agente` busca números determinísticos e usa a Groq apenas para enriquecer texto operacional.
- **Ciclo 3 — Experiência & Fechamento:** a interface tem três abas — **Resumo**, **Fila de Exceções** e **Processos & Cenários** —, modal de tratativa, exportações e registro de tratados na sessão.

## Dataset e métricas

Os dados sintéticos ficam em `data/problema-2/`: 2.042 pedidos, 1.300 clientes, 110 registros de transportadora/UF e R$ 224.118,64 em valor bruto. O dataset não possui status `resolvida`, então os 2.042 registros aparecem como abertos.

O motor calcula dias úteis de atraso, desvio contra SLA, cancelamento estimado, dinheiro em risco, custo da ação, valor protegido, valor recuperável, ROI e `score_prioridade`. A fila padrão usa 150 tratativas/dia. As agregações cobrem `tipo_excecao`, `transportadora + uf`, `maquina + turno` e marca.

## Modos do agente

O endpoint recebe `{ modo, payload }` e suporta:

- `tratativa_pedido`: decisão, canal, custo, risco protegido, checklist e mensagem pronta;
- `plano_fila_dia`: corte por capacidade, lotes de ação, prioridades e backlog;
- `diagnostico_processo`: separação entre caso a caso e falha sistêmica, com economia estimada;
- `simular_cenario`: comparação de capacidade atual versus simulada e trade-offs.

Se a Groq falhar, exceder limite ou não houver chave, o contrato determinístico continua disponível com indicação de fallback.

## Rodar localmente

```bash
npm install
Copy-Item .env.example .env
# preencha GROQ_API_KEY no .env
npm run dev
```

Validações:

```bash
npm run verify:data
npm run verify:agent
npm run lint
npm run build
```

## Deploy na Vercel

1. Faça push para o GitHub sem incluir `.env`.
2. Importe o repositório na Vercel.
3. Em **Settings → Environment Variables**, crie `GROQ_API_KEY` nos ambientes Production e Preview usando a chave definitiva; salve e faça novo deploy.
4. Teste as três abas, o modal de tratativa e os quatro modos no domínio de produção.

Depois do processo seletivo, remova/despublique o projeto ou desative o domínio na Vercel e revogue a chave na Groq. Não deixe a chave de avaliação ativa nem reutilize-a em outro ambiente.
