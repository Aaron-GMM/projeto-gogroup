import { Breakdown, Kpi, Stat, Status, money, pct } from './ui';
import type { DashboardData, Plan } from './types';

export function ResumoTab({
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
              Mesmo time e capacidade; muda apenas o critério de escolha.
            </p>
          </div>
          <Status status="groq" />
        </div>
        <div className="mt-5 grid gap-3 md:grid-cols-3">
          <ComparisonCard
            title="Ordem de chegada"
            value={money(comparison.ordemChegada.dinheiroRiscoCoberto)}
            detail={`${comparison.ordemChegada.pedidosCriticosAtendidos} pedidos críticos atendidos`}
          />
          <ComparisonCard
            title="Fila priorizada"
            value={money(comparison.filaPriorizada.dinheiroRiscoCoberto)}
            detail={`${comparison.filaPriorizada.pedidosCriticosAtendidos} pedidos críticos atendidos`}
            accent
          />
          <ComparisonCard
            title="Ganho com priorização"
            value={`+${money(comparison.diferenca.dinheiroRiscoCoberto)}`}
            detail={`+${comparison.diferenca.pedidosCriticosAtendidos} críticos na mesma capacidade`}
            positive
          />
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-[1fr_360px]">
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <div className="flex items-start justify-between gap-4">
            <div>
              <p className="eyebrow">Plano executivo</p>
              <h2 className="mt-1 text-xl font-semibold">Fila de ação do dia</h2>
              <p className="mt-2 text-sm leading-6 text-slate-500">
                Prioridades, corte de capacidade e impacto financeiro em uma leitura única.
              </p>
            </div>
            <Status status={plan?.ai_status} error={plan?.ai_error} />
          </div>
          <button
            onClick={onGenerate}
            disabled={loading}
            className="mt-5 rounded-xl bg-slate-900 px-5 py-3 text-sm font-bold text-white disabled:opacity-50"
          >
            {loading ? 'Montando plano…' : plan ? 'Atualizar plano' : 'Gerar plano de ação'}
          </button>
          {plan ? (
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
          ) : (
            <p className="mt-5 rounded-xl border border-dashed border-slate-200 p-5 text-sm text-slate-500">
              Gere o plano para transformar os indicadores em uma fila executiva.
            </p>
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

function ComparisonCard({
  title,
  value,
  detail,
  accent,
  positive,
}: {
  title: string;
  value: string;
  detail: string;
  accent?: boolean;
  positive?: boolean;
}) {
  return (
    <div
      className={`rounded-xl p-4 ${positive ? 'bg-emerald-50' : accent ? 'border border-teal-200 bg-teal-50' : 'bg-slate-50'}`}
    >
      <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">{title}</p>
      <p className="mt-2 text-xl font-semibold">{value}</p>
      <p className="mt-1 text-xs text-slate-600">{detail}</p>
    </div>
  );
}
