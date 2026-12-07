'use client';

import { useEffect, useMemo, useState } from 'react';
import type { PedidoCalculado } from '@/lib/metricas';
import { downloadFile, escapeCsv } from '@/components/exportacao';
import { FilaExcecoesTab } from '@/components/FilaExcecoesTab';
import { ModalTratativaPedido } from '@/components/ModalTratativaPedido';
import { ProcessosCenariosTab } from '@/components/ProcessosCenariosTab';
import { ResumoTab } from '@/components/ResumoTab';
import type {
  DashboardData,
  Diagnosis,
  Plan,
  QueueRow,
  Simulation,
  Tab,
  Treatment,
} from '@/components/types';

const SESSION_KEY = 'gogroup-operacoes-session-v1';
type SessionState = {
  treated: string[];
  plan: Plan | null;
  treatment: Treatment | null;
  diagnosis: Diagnosis | null;
  simulation: Simulation | null;
};
const emptySession: SessionState = {
  treated: [],
  plan: null,
  treatment: null,
  diagnosis: null,
  simulation: null,
};

export default function Dashboard({ initialData }: { initialData: DashboardData }) {
  const [tab, setTab] = useState<Tab>('resumo');
  const [capacity, setCapacity] = useState(initialData.capacidade);
  const [selected, setSelected] = useState<PedidoCalculado | null>(null);
  const [treated, setTreated] = useState<Set<string>>(new Set());
  const [plan, setPlan] = useState<Plan | null>(null);
  const [treatment, setTreatment] = useState<Treatment | null>(null);
  const [diagnosis, setDiagnosis] = useState<Diagnosis | null>(null);
  const [simulation, setSimulation] = useState<Simulation | null>(null);
  const [simCapacity, setSimCapacity] = useState(200);
  const [reduction, setReduction] = useState(20);
  const [bottleneck, setBottleneck] = useState(initialData.alertasProcesso[0]?.grupo ?? '');
  const [loading, setLoading] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const open = useMemo(
    () => initialData.pedidos.filter((item) => item.status !== 'resolvida'),
    [initialData.pedidos],
  );
  const queue = useMemo<QueueRow[]>(
    () => open.map((item, index) => ({ ...item, naFilaDoDia: index < capacity })),
    [open, capacity],
  );
  const covered = open
    .slice(0, capacity)
    .reduce((sum, item) => sum + item.valorProtegidoEstimado, 0);

  useEffect(() => {
    let timer: number | undefined;
    try {
      const saved = sessionStorage.getItem(SESSION_KEY);
      if (!saved) return;
      const state = { ...emptySession, ...JSON.parse(saved) } as SessionState;
      timer = window.setTimeout(() => {
        setTreated(new Set(state.treated));
        setPlan(state.plan);
        setTreatment(state.treatment);
        setDiagnosis(state.diagnosis);
        setSimulation(state.simulation);
      }, 0);
    } catch {
      sessionStorage.removeItem(SESSION_KEY);
    }
    return () => {
      if (timer) window.clearTimeout(timer);
    };
  }, []);

  useEffect(() => {
    sessionStorage.setItem(
      SESSION_KEY,
      JSON.stringify({
        treated: [...treated],
        plan,
        treatment,
        diagnosis,
        simulation,
      } satisfies SessionState),
    );
  }, [treated, plan, treatment, diagnosis, simulation]);

  async function run(mode: string, payload: Record<string, unknown>) {
    setLoading(mode);
    setError(null);
    try {
      const response = await fetch('/api/agente', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ modo: mode, payload }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error ?? 'Não foi possível executar o agente.');
      if (mode === 'plano_fila_dia') setPlan(result as Plan);
      if (mode === 'tratativa_pedido') setTreatment(result as Treatment);
      if (mode === 'diagnostico_processo') setDiagnosis(result as Diagnosis);
      if (mode === 'simular_cenario') setSimulation(result as Simulation);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Erro de comunicação com o agente.');
    } finally {
      setLoading(null);
    }
  }

  function exportQueue(rows: QueueRow[]) {
    const header = [
      'pedido',
      'tipo_excecao',
      'transportadora',
      'uf',
      'marca',
      'acao',
      'custo',
      'valor_protegido',
    ];
    const lines = rows
      .slice(0, capacity)
      .map((item) =>
        [
          item.order_id,
          item.tipo_excecao,
          item.transportadora,
          item.uf,
          item.marca,
          item.acaoRecomendada,
          item.custoEstimado.toFixed(2),
          item.valorProtegidoEstimado.toFixed(2),
        ]
          .map(escapeCsv)
          .join(','),
      );
    downloadFile(
      'fila-priorizada.csv',
      [header.join(','), ...lines].join('\n'),
      'text/csv;charset=utf-8',
    );
  }

  function exportPlan() {
    if (!plan) return;
    const markdown = `# Plano de ação\n\nRisco: ${plan.resumo_executivo.dinheiro_em_risco}\n\n${plan.fila_priorizada.map((item) => `- ${item.order_id}: ${item.acao_recomendada} — ${item.justificativa_numerica}`).join('\n')}`;
    downloadFile('plano-de-acao.md', markdown, 'text/markdown;charset=utf-8');
  }

  function clearSession() {
    setTreated(new Set());
    setPlan(null);
    setTreatment(null);
    setDiagnosis(null);
    setSimulation(null);
    sessionStorage.removeItem(SESSION_KEY);
  }

  return (
    <main className="min-h-screen bg-[#f5f7f8] text-slate-900">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-[1400px] items-center justify-between px-6 py-5">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.22em] text-teal-700">
              GO / OPERATIONS
            </p>
            <h1 className="mt-1 text-2xl font-semibold">Torre de Controle</h1>
          </div>
          <div className="text-right text-sm text-slate-500">
            Case 02 · Operações
            <br />
            <span className="text-xs text-slate-400">30 set 2026</span>
          </div>
        </div>
      </header>
      <div className="mx-auto max-w-[1400px] px-6 py-6">
        <div className="mb-4 flex justify-end">
          <button
            onClick={clearSession}
            className="text-xs font-semibold text-slate-400 hover:text-slate-700"
          >
            Limpar sessão local
          </button>
        </div>
        <nav className="mb-7 flex gap-1 rounded-xl border border-slate-200 bg-white p-1 shadow-sm">
          {(
            [
              ['resumo', 'Resumo'],
              ['fila', 'Fila de Exceções'],
              ['processos', 'Processos & Cenários'],
            ] as [Tab, string][]
          ).map(([value, title]) => (
            <button
              key={value}
              onClick={() => setTab(value)}
              className={`rounded-lg px-4 py-2.5 text-sm font-semibold ${tab === value ? 'bg-slate-900 text-white' : 'text-slate-500 hover:bg-slate-50'}`}
            >
              {title}
            </button>
          ))}
        </nav>
        {error && (
          <div className="mb-5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
            {error}
          </div>
        )}
        {tab === 'resumo' && (
          <ResumoTab
            data={initialData}
            plan={plan}
            covered={covered}
            capacity={capacity}
            loading={loading === 'plano_fila_dia'}
            onGenerate={() => run('plano_fila_dia', { capacidade_diaria: capacity })}
            onExport={exportPlan}
          />
        )}
        {tab === 'fila' && (
          <FilaExcecoesTab
            data={initialData}
            rows={queue}
            capacity={capacity}
            setCapacity={setCapacity}
            treated={treated}
            onExport={exportQueue}
            onOpen={(item) => {
              setSelected(item);
              setTreatment(null);
            }}
          />
        )}
        {tab === 'processos' && (
          <ProcessosCenariosTab
            data={initialData}
            diagnosis={diagnosis}
            simulation={simulation}
            loading={loading}
            simCapacity={simCapacity}
            setSimCapacity={setSimCapacity}
            bottleneck={bottleneck}
            setBottleneck={setBottleneck}
            reduction={reduction}
            setReduction={setReduction}
            onDiagnosis={() => run('diagnostico_processo', {})}
            onSimulation={() =>
              run('simular_cenario', {
                capacidade_diaria: simCapacity,
                foco_gargalo: bottleneck,
                reducao_falhas_pct: reduction,
              })
            }
            onExport={(content) =>
              downloadFile('simulacao-cenario.md', content, 'text/markdown;charset=utf-8')
            }
          />
        )}
      </div>
      {selected && (
        <ModalTratativaPedido
          item={selected}
          result={treatment}
          treated={treated.has(selected.order_id)}
          loading={loading === 'tratativa_pedido'}
          onClose={() => setSelected(null)}
          onGenerate={() => run('tratativa_pedido', { order_id: selected.order_id })}
          onTreat={() => setTreated((current) => new Set(current).add(selected.order_id))}
        />
      )}
    </main>
  );
}
