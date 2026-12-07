import { beforeEach, afterEach, describe, expect, it } from 'vitest';
import { loadDashboardData } from '../src/lib/dados.ts';
import { executeAgent } from '../src/lib/agente.ts';

describe('motor determinístico do Case 02', () => {
  it('carrega o dataset e parâmetros esperados', () => {
    const data = loadDashboardData();
    expect(data.total).toBe(2042);
    expect(data.pedidos).toHaveLength(2042);
    expect(data.parametros.capacidadeDiaria).toBe(150);
    expect(data.parametros.dataReferencia).toBe('2026-09-30');
    expect(data.resumoExecutivo.valorBrutoPedidos).toBeCloseTo(224118.64, 2);
    expect(data.qualidadeDados).toEqual({
      pedidosSemCliente: 0,
      pedidosSemTransportadora: 0,
      pedidosSemDataPrometida: 0,
      valoresNaoFinitos: 0,
    });
  });

  it('calcula atraso, SLA, custo, risco e fila com capacidade configurável', () => {
    const data = loadDashboardData(12);
    const item = data.pedidos[0];
    expect(item.diasAtraso).toBeGreaterThanOrEqual(0);
    expect(item.desvioSlaDiasUteis).toBeGreaterThanOrEqual(0);
    expect(item.dinheiroEmRisco).toBeGreaterThanOrEqual(0);
    expect(item.custoEstimado).toBeGreaterThan(0);
    expect(item.valorProtegidoEstimado).toBe(item.dinheiroEmRisco);
    expect(Number.isFinite(item.roiTratativa)).toBe(true);
    expect(data.pedidos.filter((pedido) => pedido.naFilaDoDia)).toHaveLength(12);
  });

  it('expõe comparativo FIFO versus prioridade e causas raiz', () => {
    const data = loadDashboardData();
    expect(data.comparativoFila.ordemChegada.pedidosAtendidos).toBe(150);
    expect(data.comparativoFila.filaPriorizada.pedidosAtendidos).toBe(150);
    expect(Number.isFinite(data.comparativoFila.diferenca.dinheiroRiscoCoberto)).toBe(true);
    expect(data.agregacoes.tipoExcecao.length).toBeGreaterThan(0);
    expect(data.agregacoes.transportadoraUf.length).toBeGreaterThan(0);
    expect(data.agregacoes.maquinaTurno.length).toBeGreaterThan(0);
    expect(data.agregacoes.marca.length).toBeGreaterThan(0);
    expect(['critico', 'alto', 'atencao']).toContain(data.alertasProcesso[0].nivelImpacto);
  });
});

describe('contratos dos quatro modos do agente', () => {
  const originalKey = process.env.GROQ_API_KEY;
  beforeEach(() => {
    delete process.env.GROQ_API_KEY;
  });
  afterEach(() => {
    if (originalKey) process.env.GROQ_API_KEY = originalKey;
  });

  it.each([
    [
      'tratativa_pedido',
      { order_id: 'GB7011007' },
      ['decisao', 'custo_estimado', 'valor_protegido', 'checklist_operador'],
    ],
    [
      'plano_fila_dia',
      { capacidade_diaria: 150 },
      ['resumo_executivo', 'fila_priorizada', 'top_prioridades'],
    ],
    [
      'diagnostico_processo',
      {},
      ['diagnostico_geral', 'caso_a_caso_vs_processo', 'intervencoes_recomendadas'],
    ],
    [
      'simular_cenario',
      { capacidade_diaria: 200, foco_gargalo: 'atraso_entrega', reducao_falhas_pct: 30 },
      ['comparativo_numerico', 'falhas_atuais', 'economia_falhas_estimada'],
    ],
  ] as const)('retorna fallback JSON válido para %s', async (modo, payload, required) => {
    const result = await executeAgent({ modo, payload });
    expect(result.modo).toBe(modo);
    expect(result.ai_status).toBe('fallback');
    expect(JSON.parse(JSON.stringify(result))).toBeTruthy();
    required.forEach((key) => expect(result).toHaveProperty(key));
  });
});
