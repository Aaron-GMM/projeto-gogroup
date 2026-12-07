import { money, pct, Status, Stat } from './ui';
import type { DashboardData, Diagnosis, Simulation } from './types';

export function ProcessosCenariosTab({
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
            <Status status={diagnosis?.ai_status} error={diagnosis?.ai_error} />
          </div>
          <button
            onClick={onDiagnosis}
            disabled={loading === 'diagnostico_processo'}
            className="mt-5 rounded-xl bg-slate-900 px-4 py-3 text-sm font-bold text-white disabled:opacity-50"
          >
            {loading === 'diagnostico_processo' ? 'Analisando…' : 'Executar diagnóstico'}
          </button>
          {diagnosis ? (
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
          ) : (
            <Empty text="Execute o diagnóstico para separar sintomas operacionais de causas sistêmicas." />
          )}
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <div className="flex justify-between">
            <div>
              <p className="eyebrow">Laboratório de gargalo</p>
              <h3 className="mt-1 text-xl font-semibold">Reduza falhas e veja o ganho</h3>
            </div>
            <Status status={simulation?.ai_status} error={simulation?.ai_error} />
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
                  {item.grupo} · {money(item.dinheiroEmRisco)} em risco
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
          {simulation ? (
            <SimulationResult simulation={simulation} delta={delta} onExport={onExport} />
          ) : (
            <Empty text="Escolha um gargalo e teste um cenário de redução de falhas." />
          )}
        </div>
      </div>
    </section>
  );
}

function SimulationResult({
  simulation,
  delta,
  onExport,
}: {
  simulation: Simulation;
  delta: number;
  onExport: (content: string) => void;
}) {
  const content = `# Simulação de gargalo\n\nGargalo: ${simulation.gargalo_selecionado}\n\n## Antes\n- Falhas: ${simulation.falhas_atuais}\n- Cobertura de risco: ${pct(simulation.comparativo_numerico.atual.cobertura_pct)}\n\n## Depois\n- Falhas: ${simulation.falhas_simuladas}\n- Cobertura de risco: ${pct(simulation.comparativo_numerico.simulado.cobertura_pct)}\n- Economia estimada: ${money(simulation.economia_falhas_estimada)}\n\n${simulation.recomendacao_executiva}`;
  return (
    <div className="mt-6 space-y-4">
      <div className="grid grid-cols-2 gap-3">
        <Compare title="Antes · falhas" value={`${simulation.falhas_atuais}`} />
        <Compare title="Depois · falhas" value={`${simulation.falhas_simuladas}`} positive />
        <Compare
          title="Antes · cobertura"
          value={pct(simulation.comparativo_numerico.atual.cobertura_pct)}
        />
        <Compare
          title="Depois · cobertura"
          value={pct(simulation.comparativo_numerico.simulado.cobertura_pct)}
          positive={delta >= 0}
        />
      </div>
      <div className="rounded-xl bg-emerald-50 p-4">
        <p className="text-xs font-semibold uppercase text-emerald-700">Ganho líquido estimado</p>
        <p className="mt-1 text-2xl font-bold text-emerald-950">
          {money(simulation.ganho_liquido_estimado)}
        </p>
        <p className="mt-1 text-sm text-emerald-900">
          Economia direta: {money(simulation.economia_falhas_estimada)}
        </p>
      </div>
      <p className="rounded-xl bg-slate-50 p-4 text-sm font-semibold text-slate-700">
        {simulation.recomendacao_executiva}
      </p>
      <ul className="list-disc space-y-1 pl-5 text-sm text-slate-600">
        {simulation.tradeoffs.map((item) => (
          <li key={item}>{item}</li>
        ))}
      </ul>
      <button onClick={() => onExport(content)} className="text-sm font-bold text-teal-700">
        Exportar simulação em Markdown →
      </button>
    </div>
  );
}

function Compare({ title, value, positive }: { title: string; value: string; positive?: boolean }) {
  return (
    <div
      className={`rounded-xl border p-3 ${positive ? 'border-emerald-200 bg-emerald-50' : 'border-slate-100'}`}
    >
      <p className="text-xs text-slate-500">{title}</p>
      <p className="mt-2 text-xl font-bold">{value}</p>
    </div>
  );
}
function Empty({ text }: { text: string }) {
  return (
    <p className="mt-5 rounded-xl border border-dashed border-slate-200 p-5 text-sm text-slate-500">
      {text}
    </p>
  );
}
function impactClass(level: Diagnosis['intervencoes_recomendadas'][number]['nivel_impacto']) {
  return level === 'critico'
    ? 'border-red-200 bg-red-50 text-red-950'
    : level === 'alto'
      ? 'border-orange-200 bg-orange-50 text-orange-950'
      : 'border-yellow-200 bg-yellow-50 text-yellow-950';
}
