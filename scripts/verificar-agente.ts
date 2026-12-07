import { executeAgent } from '../src/lib/agente.ts';
import { loadDashboardData } from '../src/lib/dados.ts';

const originalKey = process.env.GROQ_API_KEY;
delete process.env.GROQ_API_KEY;
const orderId = loadDashboardData().pedidos[0]?.order_id;
if (!orderId) throw new Error('Dataset sem pedidos para validação.');
const cases = [
  [
    'tratativa_pedido',
    { order_id: orderId },
    ['decisao', 'custo_estimado', 'valor_protegido', 'checklist_operador'],
  ],
  [
    'plano_fila_dia',
    { capacidade_diaria: 150 },
    ['resumo_executivo', 'lotes_acao', 'top_prioridades', 'alerta_backlog'],
  ],
  [
    'diagnostico_processo',
    { tipo_excecao: 'falha_personalizacao' },
    ['diagnostico_geral', 'caso_a_caso_vs_processo', 'intervencoes_recomendadas'],
  ],
  [
    'simular_cenario',
    { capacidade_diaria: 200, foco_tipo_excecao: 'atraso_entrega' },
    ['comparativo_numerico', 'ganho_liquido_estimado', 'tradeoffs'],
  ],
] as const;
try {
  for (const [modo, payload, required] of cases) {
    const result = await executeAgent({ modo, payload });
    const json = JSON.stringify(result);
    if (
      result.modo !== modo ||
      result.ai_status !== 'fallback' ||
      required.some((key) => !(key in result)) ||
      !json
    )
      throw new Error(`Contrato inválido para ${modo}.`);
    console.log(`${modo}: OK | JSON válido | fallback determinístico | ${json.length} caracteres`);
  }
  console.log('Todos os 4 modos retornaram contratos JSON coerentes com o dataset real.');
} finally {
  if (originalKey) process.env.GROQ_API_KEY = originalKey;
}
