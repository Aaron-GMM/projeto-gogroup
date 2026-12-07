import { loadDashboardData } from './dados.ts';
import type { PedidoCalculado } from './metricas';

export const AGENT_MODES = [
  'tratativa_pedido',
  'plano_fila_dia',
  'diagnostico_processo',
  'simular_cenario',
] as const;
export type AgentMode = (typeof AGENT_MODES)[number];
export type AgentPayload = Record<string, unknown>;
export type AgentRequest = { modo: AgentMode; payload?: AgentPayload };
type AiResponse = Record<string, unknown>;

function asNumber(value: unknown, fallback: number): number {
  return typeof value === 'number' && Number.isFinite(value) ? value : fallback;
}
function asString(value: unknown): string {
  return typeof value === 'string' ? value : '';
}
function humanizeGroup(value: string, type: string): string {
  if (type === 'tipo_excecao') {
    const names: Record<string, string> = {
      atraso_entrega: 'Atraso de entrega',
      rastreio_parado: 'Rastreio parado',
      devolvido_transportadora: 'Devolução pela transportadora',
      falha_personalizacao: 'Falha de personalização',
      pagamento_pendente: 'Pagamento pendente',
      item_faltante: 'Item faltante',
      avaria_transporte: 'Avaria no transporte',
      extravio: 'Extravio',
      ruptura_pos_venda: 'Ruptura pós-venda',
      endereco_divergente: 'Endereço divergente',
      vazamento_produto: 'Vazamento de produto',
    };
    return names[value] ?? value;
  }
  return value;
}
function canalDestino(item: PedidoCalculado): 'cliente' | 'transportadora' | 'operacao_interna' {
  if (item.playbook.canal.toLowerCase().includes('transportadora')) return 'transportadora';
  if (item.playbook.canal.toLowerCase().includes('cliente')) return 'cliente';
  return 'operacao_interna';
}
function numericOrder(item: PedidoCalculado) {
  return {
    order_id: item.order_id,
    valor_pedido: item.valor,
    dias_atraso: item.diasAtraso,
    desvio_sla_dias_uteis: item.desvioSlaDiasUteis,
    probabilidade_cancelamento: item.probCancelamento,
    cancelamento_estimado: item.cancelamentoEstimado,
    dinheiro_em_risco: item.dinheiroEmRisco,
    custo_estimado: item.custoEstimado,
    valor_protegido: item.valorProtegidoEstimado,
    valor_recuperavel: item.valorRecuperavel,
    roi_tratativa: item.roiTratativa,
    score_prioridade: item.scorePrioridade,
  };
}
function treatmentFallback(item: PedidoCalculado) {
  return {
    decisao: item.acaoRecomendada,
    canal_destino: canalDestino(item),
    custo_estimado: item.custoEstimado,
    valor_protegido: item.valorProtegidoEstimado,
    justificativa_numerica: `${item.diasAtraso} dias de atraso, desvio de ${item.desvioSlaDiasUteis} dias úteis frente ao SLA, ${Math.round(item.probCancelamento * 100)}% de cancelamento estimado e score ${item.scorePrioridade.toFixed(2)}.`,
    checklist_operador: item.playbook.checklist,
    mensagem_pronta: item.playbook.mensagem,
    auditoria: numericOrder(item),
  };
}
function planFallback(data: ReturnType<typeof loadDashboardData>) {
  const fila = data.pedidos.filter((item) => item.naFilaDoDia);
  const lotes = Object.values(
    fila.reduce<
      Record<
        string,
        { acao: string; quantidade: number; valor_protegido: number; custo_estimado: number }
      >
    >((acc, item) => {
      const key = item.acaoRecomendada;
      const current = acc[key] ?? {
        acao: key,
        quantidade: 0,
        valor_protegido: 0,
        custo_estimado: 0,
      };
      current.quantidade++;
      current.valor_protegido += item.valorProtegidoEstimado;
      current.custo_estimado += item.custoEstimado;
      acc[key] = current;
      return acc;
    }, {}),
  );
  const topPrioridades = fila.slice(0, 20).map((item) => ({
    order_id: item.order_id,
    acao: item.acaoRecomendada,
    impacto: item.valorProtegidoEstimado,
    custo_estimado: item.custoEstimado,
    motivo: `${item.diasAtraso} dias de atraso e score ${item.scorePrioridade.toFixed(2)}.`,
  }));
  const resumo = {
    ...data.resumoExecutivo,
    pedidos_abertos: data.resumoExecutivo.pedidosAbertos,
    dinheiro_em_risco: data.resumoExecutivo.dinheiroEmRisco,
    valor_recuperavel: data.resumoExecutivo.valorRecuperavel,
    capacidade_diaria: data.resumoExecutivo.capacidadeDiaria,
    demanda_reprimida: data.resumoExecutivo.demandaReprimida,
    risco_coberto_hoje: data.resumoExecutivo.riscoCobertoHoje,
    cobertura_percentual: data.resumoExecutivo.coberturaPercentual,
  };
  return {
    resumo_executivo: resumo,
    cobertura_risco_pct: data.resumoExecutivo.coberturaPercentual,
    lotes_acao: lotes,
    top_prioridades: topPrioridades,
    fila_priorizada: topPrioridades.map((item) => ({
      order_id: item.order_id,
      tipo_excecao:
        data.pedidos.find((pedido) => pedido.order_id === item.order_id)?.tipo_excecao ?? '',
      acao_recomendada: item.acao,
      custo_estimado: item.custo_estimado,
      valor_protegido: item.impacto,
      valor_recuperavel:
        data.pedidos.find((pedido) => pedido.order_id === item.order_id)?.valorRecuperavel ?? 0,
      score: data.pedidos.find((pedido) => pedido.order_id === item.order_id)?.scorePrioridade ?? 0,
      justificativa_numerica: item.motivo,
    })),
    alertas_processo: data.alertasProcesso,
    playbook_execucao: [],
    alerta_backlog: `${data.resumoExecutivo.demandaReprimida} pedidos ficaram fora da capacidade de ${data.resumoExecutivo.capacidadeDiaria} tratativas.`,
  };
}
function diagnosisFallback(data: ReturnType<typeof loadDashboardData>) {
  return {
    diagnostico_geral:
      'Concentrações de volume e risco devem ser tratadas como causas de processo quando se repetem por dimensão operacional.',
    caso_a_caso_vs_processo: {
      caso_a_caso: data.abertos,
      processo: data.alertasProcesso.filter((item) => item.volume >= 10).length,
    },
    intervencoes_recomendadas: data.alertasProcesso.slice(0, 8).map((item) => ({
      alvo: humanizeGroup(item.grupo, item.tipo),
      dimensao: item.tipo,
      nivel_impacto: item.nivelImpacto,
      classificacao_impacto: item.classificacaoImpacto,
      participacao_risco: item.dinheiroEmRisco / Math.max(1, data.resumoExecutivo.dinheiroEmRisco),
      problema_raiz: `${item.volume} ocorrências concentradas em ${humanizeGroup(item.grupo, item.tipo)}.`,
      acao_estrutural: item.recomendacao,
      economia_estimada: item.valorRecuperavel,
      indicador_acompanhamento:
        'Volume semanal, dinheiro em risco e valor recuperável por ocorrência.',
    })),
  };
}
function simulationFallback(
  data: ReturnType<typeof loadDashboardData>,
  simulated: ReturnType<typeof loadDashboardData>,
  capacity: number,
  focus?: string,
  reductionPct = 20,
) {
  const current = data.resumoExecutivo;
  const next = simulated.resumoExecutivo;
  const focused = focus
    ? simulated.pedidos
        .filter((item) => item.naFilaDoDia && item.tipo_excecao === focus)
        .reduce((sum, item) => sum + item.valorProtegidoEstimado, 0)
    : undefined;
  const bottleneck =
    data.alertasProcesso.find((item) => item.grupo === focus) ?? data.alertasProcesso[0];
  const falhasAtuais = bottleneck?.volume ?? 0;
  const falhasSimuladas = Math.round(falhasAtuais * (1 - reductionPct / 100));
  const economiaFalhas = ((bottleneck?.valorRecuperavel ?? 0) * reductionPct) / 100;
  return {
    comparativo_numerico: {
      atual: {
        capacidade_diaria: current.capacidadeDiaria,
        pedidos_na_fila: data.pedidos.filter((item) => item.naFilaDoDia).length,
        risco_coberto: current.riscoCobertoHoje,
        cobertura_pct: current.coberturaPercentual,
      },
      simulado: {
        capacidade_diaria: next.capacidadeDiaria,
        pedidos_na_fila: simulated.pedidos.filter((item) => item.naFilaDoDia).length,
        risco_coberto: next.riscoCobertoHoje,
        cobertura_pct: next.coberturaPercentual,
        risco_foco_coberto: focused,
      },
    },
    gargalo_selecionado: bottleneck?.grupo ?? 'Sem gargalo selecionado',
    reducao_falhas_pct: reductionPct,
    falhas_atuais: falhasAtuais,
    falhas_simuladas: falhasSimuladas,
    economia_falhas_estimada: economiaFalhas,
    ganho_liquido_estimado: next.riscoCobertoHoje - current.riscoCobertoHoje + economiaFalhas,
    recomendacao_executiva:
      capacity >= current.capacidadeDiaria
        ? 'Aumentar a capacidade amplia a cobertura de risco; validar disponibilidade operacional antes de aplicar.'
        : 'Reduzir a capacidade aumenta o backlog e deve ser usado apenas como cenário de restrição.',
    tradeoffs: [
      `A capacidade simulada é ${capacity} contra ${current.capacidadeDiaria} no cenário atual.`,
      `${next.demandaReprimida} pedidos permanecem no backlog simulado.`,
      `Reduzir ${reductionPct}% das falhas em ${bottleneck?.grupo ?? 'o gargalo selecionado'} evita aproximadamente ${Math.max(0, falhasAtuais - falhasSimuladas)} ocorrências.`,
    ],
  };
}

function deterministic(mode: AgentMode, payload: AgentPayload) {
  const capacity = Math.max(0, Math.floor(asNumber(payload.capacidade_diaria, 0))) || undefined;
  const data = loadDashboardData(capacity);
  if (mode === 'tratativa_pedido') {
    const orderId = asString(payload.order_id);
    const item = data.pedidos.find((pedido) => pedido.order_id === orderId);
    if (!item) throw new Error(`Pedido ${orderId || '(vazio)'} não encontrado no dataset.`);
    return {
      data,
      contract: treatmentFallback(item),
      promptData: {
        pedido: {
          ...numericOrder(item),
          tipo_excecao: item.tipo_excecao,
          status: item.status,
          marca: item.marca,
          transportadora: item.transportadora,
          uf: item.uf,
          cliente: item.cliente,
          acao_deterministica: item.acaoRecomendada,
          checklist_base: item.playbook.checklist,
        },
      },
    };
  }
  if (mode === 'plano_fila_dia')
    return {
      data,
      contract: planFallback(data),
      promptData: {
        capacidade: data.capacidade,
        resumo: data.resumoExecutivo,
        fila: data.pedidos
          .filter((item) => item.naFilaDoDia)
          .slice(0, 20)
          .map(numericOrder),
        agregacoes: data.alertasProcesso.slice(0, 10),
      },
    };
  if (mode === 'diagnostico_processo') {
    const focus =
      asString(payload.tipo_excecao) ||
      asString(payload.transportadora) ||
      asString(payload.maquina);
    const filtered = focus
      ? {
          ...data,
          alertasProcesso: data.alertasProcesso.filter(
            (item) => item.grupo.includes(focus) || item.tipo.includes(focus),
          ),
        }
      : data;
    return {
      data,
      contract: diagnosisFallback(filtered),
      promptData: { recorte: payload, agregacoes: filtered.alertasProcesso },
    };
  }
  const simulatedCapacity = Math.max(
    0,
    Math.floor(asNumber(payload.capacidade_diaria, data.capacidade)),
  );
  const simulated = loadDashboardData(simulatedCapacity);
  const focus = asString(payload.foco_gargalo) || asString(payload.foco_tipo_excecao) || undefined;
  const reduction = Math.min(100, Math.max(0, asNumber(payload.reducao_falhas_pct, 20)));
  return {
    data,
    contract: simulationFallback(data, simulated, simulatedCapacity, focus, reduction),
    promptData: {
      atual: data.resumoExecutivo,
      simulado: simulated.resumoExecutivo,
      foco_gargalo: focus,
      reducao_falhas_pct: reduction,
    },
  };
}

function parseJson(content: string): AiResponse {
  const cleaned = content.replace(/^```json\s*/i, '').replace(/\s*```$/, '');
  const parsed = JSON.parse(cleaned) as unknown;
  return parsed && typeof parsed === 'object' ? (parsed as AiResponse) : {};
}
async function callGroq(apiKey: string, mode: AgentMode, promptData: unknown): Promise<AiResponse> {
  const response = await fetch('https://api.groq.com/openai/v1/chat/completions', {
    method: 'POST',
    headers: { Authorization: `Bearer ${apiKey}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      model: 'openai/gpt-oss-120b',
      temperature: 0.1,
      max_completion_tokens: 2200,
      response_format: { type: 'json_object' },
      messages: [
        {
          role: 'system',
          content:
            'Você é um agente de operações. Retorne apenas JSON válido. Nunca altere números recebidos; use-os somente como fonte de verdade.',
        },
        {
          role: 'user',
          content: `Modo: ${mode}. Gere somente o enriquecimento textual compatível com este contrato, preservando todos os números: ${JSON.stringify(promptData)}`,
        },
      ],
    }),
  });
  if (!response.ok) throw new Error(`Groq HTTP ${response.status}`);
  const result = await response.json();
  const content = result.choices?.[0]?.message?.content;
  if (typeof content !== 'string') throw new Error('Groq sem conteúdo');
  return parseJson(content);
}

function merge(
  mode: AgentMode,
  contract: Record<string, unknown>,
  ai: AiResponse,
): Record<string, unknown> {
  if (mode === 'tratativa_pedido')
    return {
      ...contract,
      justificativa_operacional:
        asString(ai.justificativa_operacional) ||
        'Decisão baseada no atraso, SLA, risco e custo calculados.',
      checklist_operador: [
        ...(Array.isArray(contract.checklist_operador) ? contract.checklist_operador : []),
        ...(Array.isArray(ai.checklist_extra)
          ? ai.checklist_extra.filter((item): item is string => typeof item === 'string')
          : []),
      ],
      mensagem_pronta: asString(ai.mensagem_revisada) || contract.mensagem_pronta,
    };
  if (mode === 'plano_fila_dia')
    return {
      ...contract,
      justificativa_corte:
        asString(ai.justificativa_corte) ||
        'A fila respeita o score de prioridade e a capacidade diária.',
      lotes_acao: contract.lotes_acao,
      top_prioridades: contract.top_prioridades,
    };
  if (mode === 'diagnostico_processo')
    return {
      ...contract,
      diagnostico_geral: asString(ai.diagnostico_geral) || contract.diagnostico_geral,
      intervencoes_recomendadas: contract.intervencoes_recomendadas,
    };
  return {
    ...contract,
    recomendacao_executiva: asString(ai.recomendacao_executiva) || contract.recomendacao_executiva,
    tradeoffs: Array.isArray(ai.tradeoffs)
      ? ai.tradeoffs.filter((item): item is string => typeof item === 'string')
      : contract.tradeoffs,
  };
}

export async function executeAgent(request: AgentRequest): Promise<Record<string, unknown>> {
  const { modo, payload = {} } = request;
  if (!AGENT_MODES.includes(modo))
    throw new Error(`Modo inválido. Use: ${AGENT_MODES.join(', ')}.`);
  const { contract, promptData } = deterministic(modo, payload);
  const apiKey = process.env.GROQ_API_KEY;
  if (!apiKey)
    return {
      modo,
      ...contract,
      ai_status: 'fallback',
      ai_error: 'GROQ_API_KEY não configurada; resposta determinística utilizada.',
    };
  try {
    const ai = await callGroq(apiKey, modo, promptData);
    return { modo, ...merge(modo, contract, ai), ai_status: 'groq' };
  } catch (error) {
    console.error('Groq agent fallback', error);
    return {
      modo,
      ...contract,
      ai_status: 'fallback',
      ai_error: 'Groq indisponível ou excedeu o limite; resposta determinística utilizada.',
    };
  }
}
