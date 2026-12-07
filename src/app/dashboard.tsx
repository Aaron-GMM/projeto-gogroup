// Legacy entry kept for compatibility; the refactored dashboard is composed in dashboard-v2.tsx.
export { default } from './dashboard-v2';

/*
'use client';

import { useMemo, useState } from 'react';
import type { PedidoCalculado } from '@/lib/metricas';

type DashboardData = ReturnType<typeof import('@/lib/dados').loadDashboardData>;
type Plan = {
  ai_status: string;
  resumo_executivo: {
    pedidos_abertos: number;
    dinheiro_em_risco: number;
    valor_recuperavel: number;
    capacidade_diaria: number;
    demanda_reprimida: number;
    cobertura_percentual: number;
  };
  fila_priorizada: {
    order_id: string;
    acao_recomendada: string;
    valor_protegido: number;
    justificativa_numerica: string;
    justificativa_operacional?: string;
  }[];
  justificativa_corte?: string;
};
type Treatment = {
  ai_status: string;
  decisao: string;
  canal_destino: string;
  custo_estimado: number;
  valor_protegido: number;
  justificativa_numerica: string;
  justificativa_operacional?: string;
  checklist_operador: string[];
  mensagem_pronta: string;
};
type Diagnosis = {
  ai_status: string;
  diagnostico_geral: string;
  caso_a_caso_vs_processo: { caso_a_caso: number; processo: number };
  intervencoes_recomendadas: {
    alvo: string;
    nivel_impacto: 'critico' | 'alto' | 'atencao';
    classificacao_impacto: string;
    participacao_risco: number;
    problema_raiz: string;
    acao_estrutural: string;
    economia_estimada: number;
    indicador_acompanhamento: string;
  }[];
};
type Simulation = {
  ai_status: string;
  comparativo_numerico: {
    atual: {
      capacidade_diaria: number;
      pedidos_na_fila: number;
      risco_coberto: number;
      cobertura_pct: number;
    };
    simulado: {
      capacidade_diaria: number;
      pedidos_na_fila: number;
      risco_coberto: number;
      cobertura_pct: number;
    };
  };
  gargalo_selecionado: string;
  reducao_falhas_pct: number;
  falhas_atuais: number;
  falhas_simuladas: number;
  economia_falhas_estimada: number;
  ganho_liquido_estimado: number;
  recomendacao_executiva: string;
  tradeoffs: string[];
};

const money = (value: number) =>
  value.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL', maximumFractionDigits: 0 });
const pct = (value: number) => `${Math.round(value * 100)}%`;
const label = (value: string) =>
  ({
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
  })[value] ?? value.replaceAll('_', ' ');

export default function Dashboard({ initialData }: { initialData: DashboardData }) {
  const [tab, setTab] = useState<'resumo' | 'fila' | 'processos'>('resumo');
  const [capacity, setCapacity] = useState(initialData.capacidade);
  const [filter, setFilter] = useState('todos');
  const [statusFilter, setStatusFilter] = useState('todos');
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
  const queue = useMemo(
    () =>
      open
        .map((item, index) => ({ ...item, naFilaDoDia: index < capacity }))
        .filter(
          (item) =>
            (filter === 'todos' || item.tipo_excecao === filter) &&
            (statusFilter === 'todos' || item.status === statusFilter),
        ),
    [open, capacity, filter, statusFilter],
  );
  const covered = open
    .slice(0, capacity)
    .reduce((sum, item) => sum + item.valorProtegidoEstimado, 0);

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

  function exportFile(name: string, content: string, type: string) {
    const link = document.createElement('a');
    link.href = URL.createObjectURL(new Blob([content], { type }));
    link.download = name;
    link.click();
    URL.revokeObjectURL(link.href);
  }
  function exportQueue() {
    const rows = open
      .slice(0, capacity)
      .map((item) =>
        [
          item.order_id,
          item.tipo_excecao,
          item.acaoRecomendada,
          item.custoEstimado.toFixed(2),
          item.valorProtegidoEstimado.toFixed(2),
        ].join(','),
      );
    exportFile(
      'fila-priorizada.csv',
      `order_id,tipo_excecao,acao,custo,valor_protegido\n${rows.join('\n')}`,
      'text/csv;charset=utf-8',
    );
  }
  function exportPlan() {
    if (!plan) return;
    exportFile(
      'plano-de-acao.md',
      `# Plano de ação\n\nRisco: ${money(plan.resumo_executivo.dinheiro_em_risco)}\n\n${plan.fila_priorizada.map((item) => `- ${item.order_id}: ${item.acao_recomendada} — ${item.justificativa_numerica}`).join('\n')}`,
      'text/markdown;charset=utf-8',
    );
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
          <p className="text-right text-sm text-slate-500">
            Case 02 · Operações
            <br />
            <span className="text-xs text-slate-400">30 set 2026</span>
          </p>
        </div>
      </header>
      <div className="mx-auto max-w-[1400px] px-6 py-6">
        <nav className="mb-7 flex gap-1 rounded-xl border border-slate-200 bg-white p-1 shadow-sm">
          {[
            ['resumo', 'Resumo'],
            ['fila', 'Fila de Exceções'],
            ['processos', 'Processos & Cenários'],
          ].map(([value, title]) => (
            <button
              key={value}
              onClick={() => setTab(value as typeof tab)}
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
          <Summary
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
          <Queue
            data={initialData}
            rows={queue}
            capacity={capacity}
            setCapacity={setCapacity}
            filter={filter}
            setFilter={setFilter}
            statusFilter={statusFilter}
            setStatusFilter={setStatusFilter}
            treated={treated}
            onExport={exportQueue}
            onOpen={(item) => {
              setSelected(item);
              setTreatment(null);
            }}
          />
        )}
        {tab === 'processos' && (
          <Processes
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
              exportFile('simulacao-cenario.md', content, 'text/markdown;charset=utf-8')
            }
          />
        )}
      </div>
      {selected && (
        <TreatmentModal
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

function Summary({
  data,
  plan,
  covered,
  capacity,
  loading,
  onGenerate,
  onExport,
}: {
  data: DashboardData;
  plan: Plan | null;
  covered: number;
  capacity: number;
  loading: boolean;
  onGenerate: () => void;
  onExport: () => void;
}) {
  const comparison = data.comparativoFila;
  return (
    <section className="space-y-6">
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-5">
        <Kpi
          title="Pedidos abertos"
          value={`${data.abertos}`}
          note={`${data.resolvidos} resolvidos`}
        />
        <Kpi
          title="Dinheiro em risco"
          value={money(data.dinheiroEmRisco)}
          note="exposição calculada"
        />
        <Kpi title="Recuperável" value={money(data.valorRecuperavel)} note="após custo de ação" />
        <Kpi
          title="Capacidade"
          value={`${capacity}`}
          note={`${Math.max(0, data.abertos - capacity)} no backlog`}
        />
        <Kpi
          title="Cobertura"
          value={pct(data.dinheiroEmRisco ? covered / data.dinheiroEmRisco : 0)}
          note={`${money(covered)} protegidos`}
        />
      </div>
      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="eyebrow">Comparativo de decisão</p>
            <h2 className="mt-1 text-lg font-semibold">Ordem de chegada vs. fila priorizada</h2>
            <p className="mt-1 text-sm text-slate-500">
              Mesmo time, mesma capacidade diária; muda apenas o critério de escolha.
            </p>
          </div>
          <Badge tone="green">Impacto do agente</Badge>
        </div>
        <div className="mt-5 grid gap-3 md:grid-cols-3">
          <div className="rounded-xl bg-slate-50 p-4">
            <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">
              Ordem de chegada
            </p>
            <p className="mt-2 text-xl font-semibold">
              {money(comparison.ordemChegada.dinheiroRiscoCoberto)}
            </p>
            <p className="mt-1 text-xs text-slate-500">
              {comparison.ordemChegada.pedidosCriticosAtendidos} pedidos críticos atendidos
            </p>
          </div>
          <div className="rounded-xl border border-teal-200 bg-teal-50 p-4">
            <p className="text-xs font-semibold uppercase tracking-wide text-teal-700">
              Fila priorizada
            </p>
            <p className="mt-2 text-xl font-semibold text-teal-950">
              {money(comparison.filaPriorizada.dinheiroRiscoCoberto)}
            </p>
            <p className="mt-1 text-xs text-teal-800">
              {comparison.filaPriorizada.pedidosCriticosAtendidos} pedidos críticos atendidos
            </p>
          </div>
          <div className="rounded-xl bg-emerald-50 p-4">
            <p className="text-xs font-semibold uppercase tracking-wide text-emerald-700">
              Ganho com priorização
            </p>
            <p className="mt-2 text-xl font-semibold text-emerald-950">
              +{money(comparison.diferenca.dinheiroRiscoCoberto)}
            </p>
            <p className="mt-1 text-xs text-emerald-800">
              +{comparison.diferenca.pedidosCriticosAtendidos} críticos na mesma capacidade
            </p>
          </div>
        </div>
      </div>
      <div className="grid gap-6 lg:grid-cols-[1fr_360px]">
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <p className="eyebrow">Plano executivo</p>
          <div className="flex items-start justify-between gap-4">
            <div>
              <h2 className="mt-1 text-xl font-semibold">Fila de ação do dia</h2>
              <p className="mt-2 text-sm leading-6 text-slate-500">
                Prioridades, corte de capacidade e impacto financeiro em uma leitura única.
              </p>
            </div>
            <Status status={plan?.ai_status} />
          </div>
          <button
            onClick={onGenerate}
            disabled={loading}
            className="mt-5 rounded-xl bg-slate-900 px-5 py-3 text-sm font-bold text-white disabled:opacity-50"
          >
            {loading ? 'Montando plano…' : plan ? 'Atualizar plano' : 'Gerar plano de ação'}
          </button>
          {plan && (
            <div className="mt-6 space-y-4">
              <div className="grid grid-cols-3 gap-3">
                <Stat label="Prioridades" value={`${plan.fila_priorizada.length}`} />
                <Stat label="Cobertura" value={pct(plan.resumo_executivo.cobertura_percentual)} />
                <Stat label="Backlog" value={`${plan.resumo_executivo.demanda_reprimida}`} />
              </div>
              <p className="rounded-xl bg-slate-50 p-4 text-sm text-slate-600">
                {plan.justificativa_corte ??
                  'A fila respeita o score de prioridade e a capacidade diária.'}
              </p>
              {plan.fila_priorizada.slice(0, 5).map((item) => (
                <div
                  key={item.order_id}
                  className="flex justify-between rounded-xl border border-slate-100 px-4 py-3 text-sm"
                >
                  <span>
                    <strong>{item.order_id}</strong>
                    <span className="ml-2 text-slate-500">{item.acao_recomendada}</span>
                  </span>
                  <strong>{money(item.valor_protegido)}</strong>
                </div>
              ))}
              <button onClick={onExport} className="text-sm font-bold text-teal-700">
                Exportar plano em Markdown →
              </button>
            </div>
          )}
        </div>
        <div className="space-y-6">
          <Breakdown title="Tipos de exceção" items={data.porTipo} />
          <Breakdown title="Transportadora · UF" items={data.porTransportadora} />
        </div>
      </div>
    </section>
  );
}

function Queue({
  data,
  rows,
  capacity,
  setCapacity,
  filter,
  setFilter,
  statusFilter,
  setStatusFilter,
  treated,
  onExport,
  onOpen,
}: {
  data: DashboardData;
  rows: (PedidoCalculado & { naFilaDoDia: boolean })[];
  capacity: number;
  setCapacity: (value: number) => void;
  filter: string;
  setFilter: (value: string) => void;
  statusFilter: string;
  setStatusFilter: (value: string) => void;
  treated: Set<string>;
  onExport: () => void;
  onOpen: (item: PedidoCalculado) => void;
}) {
  return (
    <section className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="eyebrow">Execução</p>
          <h2 className="mt-1 text-2xl font-semibold">Fila de Exceções</h2>
          <p className="mt-2 text-sm text-slate-500">
            Clique em um pedido para abrir o modal de tratativa.
          </p>
        </div>
        <div className="flex items-center gap-3">
          <label className="text-sm font-semibold text-slate-600">
            Capacidade {capacity}
            <input
              aria-label="Capacidade diária"
              type="range"
              min="50"
              max="300"
              step="10"
              value={capacity}
              onChange={(event) => setCapacity(Number(event.target.value))}
              className="ml-3 w-40 accent-teal-600"
            />
          </label>
          <button
            onClick={onExport}
            className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm font-semibold"
          >
            Exportar CSV
          </button>
        </div>
      </div>
      <div className="rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="flex gap-2 border-b border-slate-100 p-4">
          <Filter
            value={filter}
            setValue={setFilter}
            name="tipo"
            options={data.porTipo.map(([item]) => item)}
          />
          <Filter
            value={statusFilter}
            setValue={setStatusFilter}
            name="status"
            options={[...new Set(data.pedidos.map((item) => item.status))]}
          />
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-400">
              <tr>
                <th className="px-5 py-3">Pedido</th>
                <th className="px-5 py-3">Exceção</th>
                <th className="px-5 py-3">Destino</th>
                <th className="px-5 py-3">Ação</th>
                <th className="px-5 py-3 text-right">Risco</th>
                <th className="px-5 py-3">Fila</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {rows.slice(0, 60).map((item) => (
                <tr
                  key={item.order_id}
                  onClick={() => onOpen(item)}
                  className="cursor-pointer hover:bg-slate-50"
                >
                  <td className="px-5 py-4 font-semibold">
                    {item.order_id}
                    <div className="text-xs font-normal text-slate-400">{item.marca}</div>
                  </td>
                  <td className="px-5 py-4">
                    <span className="rounded-full bg-amber-50 px-2 py-1 text-xs font-medium text-amber-700">
                      {label(item.tipo_excecao)}
                    </span>
                    <div className="mt-1 text-xs text-slate-400">
                      {item.diasAtraso}d · score {item.scorePrioridade.toFixed(0)}
                    </div>
                  </td>
                  <td className="px-5 py-4 text-slate-600">
                    {item.cidade} · {item.uf}
                    <div className="text-xs text-slate-400">{item.transportadora}</div>
                  </td>
                  <td className="px-5 py-4 text-slate-600">{item.acaoRecomendada}</td>
                  <td className="px-5 py-4 text-right font-semibold">
                    {money(item.valorProtegidoEstimado)}
                  </td>
                  <td className="px-5 py-4">
                    {treated.has(item.order_id) ? (
                      <Badge tone="blue">Tratado</Badge>
                    ) : item.naFilaDoDia ? (
                      <Badge tone="green">Atacar hoje</Badge>
                    ) : (
                      <Badge tone="gray">Backlog</Badge>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </section>
  );
}

function Processes({
  data,
  diagnosis,
  simulation,
  loading,
  simCapacity,
  setSimCapacity,
  bottleneck,
  setBottleneck,
  reduction,
  setReduction,
  onDiagnosis,
  onSimulation,
  onExport,
}: {
  data: DashboardData;
  diagnosis: Diagnosis | null;
  simulation: Simulation | null;
  loading: string | null;
  simCapacity: number;
  setSimCapacity: (value: number) => void;
  bottleneck: string;
  setBottleneck: (value: string) => void;
  reduction: number;
  setReduction: (value: number) => void;
  onDiagnosis: () => void;
  onSimulation: () => void;
  onExport: (content: string) => void;
}) {
  const delta = simulation
    ? simulation.comparativo_numerico.simulado.cobertura_pct -
      simulation.comparativo_numerico.atual.cobertura_pct
    : 0;
  return (
    <section className="space-y-6">
      <div>
        <p className="eyebrow">Melhoria contínua</p>
        <h2 className="mt-1 text-2xl font-semibold">Processos & Cenários</h2>
        <p className="mt-2 text-sm text-slate-500">
          Separe o atendimento pontual da mudança estrutural e simule o impacto antes de agir.
        </p>
      </div>
      <div className="grid gap-6 lg:grid-cols-2">
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <div className="flex justify-between">
            <div>
              <p className="eyebrow">Diagnóstico de impacto</p>
              <h3 className="mt-1 text-xl font-semibold">
                Resolver caso a caso ou mudar o processo?
              </h3>
            </div>
            <Status status={diagnosis?.ai_status} />
          </div>
          <button
            onClick={onDiagnosis}
            disabled={loading === 'diagnostico_processo'}
            className="mt-5 rounded-xl bg-slate-900 px-4 py-3 text-sm font-bold text-white disabled:opacity-50"
          >
            {loading === 'diagnostico_processo' ? 'Analisando…' : 'Executar diagnóstico'}
          </button>
          {diagnosis && (
            <div className="mt-5 space-y-4">
              <p className="rounded-xl bg-slate-50 p-4 text-sm leading-6 text-slate-600">
                {diagnosis.diagnostico_geral}
              </p>
              <div className="grid grid-cols-2 gap-3">
                <Stat
                  label="Resolver caso a caso"
                  value={`${diagnosis.caso_a_caso_vs_processo.caso_a_caso}`}
                />
                <Stat
                  label="Mudar o processo"
                  value={`${diagnosis.caso_a_caso_vs_processo.processo}`}
                />
              </div>
              {diagnosis.intervencoes_recomendadas.slice(0, 6).map((item) => (
                <div
                  key={item.alvo}
                  className={`rounded-xl border p-4 ${impactClass(item.nivel_impacto)}`}
                >
                  <div className="flex justify-between gap-3">
                    <div>
                      <strong>{item.alvo}</strong>
                      <p className="mt-1 text-xs font-semibold uppercase tracking-wide">
                        {item.classificacao_impacto} · {pct(item.participacao_risco)} do risco
                      </p>
                    </div>
                    <strong>{money(item.economia_estimada)}</strong>
                  </div>
                  <p className="mt-2 text-sm">{item.acao_estrutural}</p>
                  <p className="mt-2 text-xs opacity-75">Medir: {item.indicador_acompanhamento}</p>
                </div>
              ))}
            </div>
          )}
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <div className="flex justify-between">
            <div>
              <p className="eyebrow">Laboratório de gargalo</p>
              <h3 className="mt-1 text-xl font-semibold">Reduza falhas e veja o ganho</h3>
            </div>
            <Status status={simulation?.ai_status} />
          </div>
          <label className="mt-5 block text-sm font-semibold text-slate-700">
            Gargalo selecionado
            <select
              value={bottleneck}
              onChange={(event) => setBottleneck(event.target.value)}
              className="mt-2 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm"
            >
              {data.alertasProcesso.map((item) => (
                <option key={item.grupo} value={item.grupo}>
                  {item.grupo}
                </option>
              ))}
            </select>
          </label>
          <div className="mt-4 flex flex-wrap gap-2">
            {[10, 20, 30, 50].map((value) => (
              <button
                key={value}
                onClick={() => setReduction(value)}
                className={`rounded-full border px-3 py-1.5 text-xs font-semibold ${reduction === value ? 'border-teal-600 bg-teal-50 text-teal-800' : 'border-slate-200 text-slate-500'}`}
              >
                -{value}% falhas
              </button>
            ))}
          </div>
          <div className="mt-5 flex items-center gap-4">
            <input
              aria-label="Redução de falhas simulada"
              type="range"
              min="0"
              max="80"
              step="10"
              value={reduction}
              onChange={(event) => setReduction(Number(event.target.value))}
              className="flex-1 accent-orange-500"
            />
            <strong>{reduction}%</strong>
          </div>
          <div className="mt-5 flex items-center gap-4">
            <label className="flex-1 text-xs font-semibold text-slate-500">
              Capacidade simulada
              <input
                aria-label="Capacidade simulada"
                type="range"
                min="50"
                max="300"
                step="10"
                value={simCapacity}
                onChange={(event) => setSimCapacity(Number(event.target.value))}
                className="mt-2 w-full accent-teal-600"
              />
            </label>
            <strong className="text-xl">{simCapacity}</strong>
          </div>
          <button
            onClick={onSimulation}
            disabled={loading === 'simular_cenario'}
            className="mt-5 rounded-xl bg-teal-700 px-4 py-3 text-sm font-bold text-white disabled:opacity-50"
          >
            {loading === 'simular_cenario' ? 'Calculando…' : 'Simular cenário'}
          </button>
          {simulation && (
            <div className="mt-6 space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <MetricCompare
                  title="Falhas no gargalo"
                  current={`${simulation.falhas_atuais}`}
                  next={`${simulation.falhas_simuladas}`}
                  positive={simulation.falhas_simuladas <= simulation.falhas_atuais}
                />
                <MetricCompare
                  title="Economia do processo"
                  current="Atual"
                  next={money(simulation.economia_falhas_estimada)}
                  positive={simulation.economia_falhas_estimada > 0}
                />
                <MetricCompare
                  title="Cobertura de risco"
                  current={pct(simulation.comparativo_numerico.atual.cobertura_pct)}
                  next={pct(simulation.comparativo_numerico.simulado.cobertura_pct)}
                  positive={delta >= 0}
                />
              </div>
              <p
                className={`rounded-xl p-4 text-sm font-semibold ${simulation.economia_falhas_estimada > 0 ? 'bg-emerald-50 text-emerald-900' : 'bg-amber-50 text-amber-900'}`}
              >
                {simulation.recomendacao_executiva}
              </p>
              <ul className="list-disc space-y-1 pl-5 text-sm text-slate-600">
                {simulation.tradeoffs.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
              <button
                onClick={() =>
                  onExport(
                    `# Simulação de gargalo\n\nGargalo: ${simulation.gargalo_selecionado}\nFalhas atuais: ${simulation.falhas_atuais}\nFalhas simuladas: ${simulation.falhas_simuladas}\nEconomia estimada: ${money(simulation.economia_falhas_estimada)}\n\n${simulation.recomendacao_executiva}\n\n${simulation.tradeoffs.map((item) => `- ${item}`).join('\\n')}`,
                  )
                }
                className="text-sm font-bold text-teal-700"
              >
                Exportar simulação em Markdown →
              </button>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}

function TreatmentModal({
  item,
  result,
  loading,
  treated,
  onClose,
  onGenerate,
  onTreat,
}: {
  item: PedidoCalculado;
  result: Treatment | null;
  loading: boolean;
  treated: boolean;
  onClose: () => void;
  onGenerate: () => void;
  onTreat: () => void;
}) {
  const message = result?.mensagem_pronta ?? item.playbook.mensagem;
  const copy = () => {
    void navigator.clipboard?.writeText(message);
  };
  return (
    <div
      className="fixed inset-0 z-30 flex items-center justify-center bg-slate-950/40 p-4"
      onClick={onClose}
    >
      <div
        className="max-h-[92vh] w-full max-w-2xl overflow-y-auto rounded-2xl bg-white p-6 shadow-2xl"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="flex justify-between border-b border-slate-100 pb-4">
          <div>
            <p className="eyebrow">Modal de Tratativa do Pedido</p>
            <h2 className="mt-1 text-2xl font-semibold">{item.order_id}</h2>
            <p className="text-sm text-slate-500">
              {label(item.tipo_excecao)} · {item.marca} · {item.cidade}/{item.uf}
            </p>
          </div>
          <button onClick={onClose} className="text-2xl text-slate-400">
            ×
          </button>
        </div>
        <div className="grid gap-3 py-5 sm:grid-cols-3">
          <Stat label="Cliente" value={item.customer_id} />
          <Stat label="Receita acumulada" value={money(item.cliente.receita_acumulada)} />
          <Stat label="Transportadora" value={item.transportadoraInfo.transportadora} />
          <Stat label="Atraso / SLA" value={`${item.diasAtraso}d / +${item.desvioSlaDiasUteis}d`} />
          <Stat label="Risco" value={money(item.valorProtegidoEstimado)} />
          <Stat label="Custo" value={money(item.custoEstimado)} />
        </div>
        <div className="rounded-xl border border-teal-100 bg-teal-50 p-4">
          <p className="eyebrow">Decisão determinística</p>
          <p className="mt-1 font-semibold text-teal-950">
            {result?.decisao ?? item.acaoRecomendada}
          </p>
          <p className="mt-2 text-sm text-teal-900">
            {result?.justificativa_numerica ??
              `Score ${item.scorePrioridade.toFixed(2)} · ${Math.round(item.probCancelamento * 100)}% de cancelamento estimado.`}
          </p>
        </div>
        <button
          onClick={onGenerate}
          disabled={loading}
          className="mt-5 w-full rounded-xl bg-slate-900 px-4 py-3 text-sm font-bold text-white disabled:opacity-50"
        >
          {loading
            ? 'Gerando tratativa…'
            : result
              ? 'Atualizar com Groq'
              : 'Gerar tratativa com Groq'}
        </button>
        {result && (
          <div className="mt-5 space-y-4">
            <div className="flex justify-between">
              <h3 className="font-semibold">Pacote de execução</h3>
              <Status status={result.ai_status} />
            </div>
            <p className="text-sm text-slate-600">{result.justificativa_operacional}</p>
            <ol className="list-decimal space-y-2 rounded-xl bg-slate-50 p-4 pl-8 text-sm text-slate-700">
              {result.checklist_operador.map((step) => (
                <li key={step}>{step}</li>
              ))}
            </ol>
            <div>
              <div className="mb-2 flex items-center justify-between">
                <p className="text-sm font-semibold">Mensagem pronta · {result.canal_destino}</p>
                <button
                  onClick={copy}
                  className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold"
                >
                  Copiar
                </button>
              </div>
              <p className="rounded-xl border border-slate-200 p-4 text-sm leading-6 text-slate-700">
                {message}
              </p>
            </div>
          </div>
        )}
        <div className="mt-6 flex justify-end gap-3 border-t border-slate-100 pt-4">
          <button
            onClick={onClose}
            className="rounded-lg px-4 py-2 text-sm font-semibold text-slate-500"
          >
            Fechar
          </button>
          <button
            onClick={onTreat}
            disabled={treated}
            className="rounded-lg bg-emerald-600 px-4 py-2 text-sm font-bold text-white disabled:bg-emerald-200"
          >
            {treated ? 'Tratado nesta sessão' : 'Marcar como tratado'}
          </button>
        </div>
      </div>
    </div>
  );
}

function impactClass(level: Diagnosis['intervencoes_recomendadas'][number]['nivel_impacto']) {
  return level === 'critico'
    ? 'border-red-200 bg-red-50 text-red-950'
    : level === 'alto'
      ? 'border-orange-200 bg-orange-50 text-orange-950'
      : 'border-yellow-200 bg-yellow-50 text-yellow-950';
}
function MetricCompare({
  title,
  current,
  next,
  positive,
}: {
  title: string;
  current: string;
  next: string;
  positive: boolean;
}) {
  return (
    <div className="rounded-xl border border-slate-100 p-3">
      <p className="text-xs text-slate-400">{title}</p>
      <div className="mt-2 flex items-end justify-between gap-2">
        <span className="text-xs text-slate-500">{current}</span>
        <span className={positive ? 'font-bold text-emerald-700' : 'font-bold text-orange-700'}>
          → {next}
        </span>
      </div>
    </div>
  );
}
function Kpi({ title, value, note }: { title: string; value: string; note: string }) {
  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
      <p className="text-sm text-slate-500">{title}</p>
      <p className="mt-3 text-2xl font-semibold">{value}</p>
      <p className="mt-1 text-xs text-slate-400">{note}</p>
    </div>
  );
}
function Stat({ label: title, value }: { label: string; value: string }) {
  return (
    <div className="rounded-xl border border-slate-200 p-3">
      <p className="text-xs text-slate-400">{title}</p>
      <p className="mt-1 truncate font-semibold">{value}</p>
    </div>
  );
}
function Filter({
  value,
  setValue,
  name,
  options,
}: {
  value: string;
  setValue: (value: string) => void;
  name: string;
  options: string[];
}) {
  return (
    <select
      aria-label={`Filtrar por ${name}`}
      value={value}
      onChange={(event) => setValue(event.target.value)}
      className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm"
    >
      <option value="todos">Todos · {name}</option>
      {options.map((option) => (
        <option key={option} value={option}>
          {label(option)}
        </option>
      ))}
    </select>
  );
}
function Status({ status }: { status?: string }) {
  if (!status) return null;
  return (
    <Badge tone={status === 'groq' ? 'green' : 'yellow'}>
      {status === 'groq' ? 'Groq' : 'Fallback determinístico'}
    </Badge>
  );
}
function Badge({
  tone,
  children,
}: {
  tone: 'green' | 'yellow' | 'blue' | 'gray';
  children: React.ReactNode;
}) {
  const classes = {
    green: 'bg-emerald-50 text-emerald-700',
    yellow: 'bg-yellow-50 text-yellow-800',
    blue: 'bg-blue-50 text-blue-700',
    gray: 'bg-slate-100 text-slate-500',
  };
  return (
    <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${classes[tone]}`}>
      {children}
    </span>
  );
}
function Breakdown({ title, items }: { title: string; items: [string, number][] }) {
  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
      <h3 className="text-sm font-semibold">{title}</h3>
      <div className="mt-4 space-y-3">
        {items.slice(0, 5).map(([item, value]) => (
          <div key={item}>
            <div className="flex justify-between text-xs">
              <span className="truncate pr-3 text-slate-600">{label(item)}</span>
              <strong>{value}</strong>
            </div>
            <div className="mt-1 h-1.5 rounded-full bg-slate-100">
              <div
                className="h-1.5 rounded-full bg-teal-500"
                style={{ width: `${Math.min(100, (value / (items[0]?.[1] || 1)) * 100)}%` }}
              />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
*/
