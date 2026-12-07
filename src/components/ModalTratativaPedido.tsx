import type { PedidoCalculado } from '@/lib/metricas';
import { money, CopyButton, Stat, Status, label } from './ui';
import type { Treatment } from './types';

export function ModalTratativaPedido({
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
          <button aria-label="Fechar modal" onClick={onClose} className="text-2xl text-slate-400">
            ×
          </button>
        </div>
        <div className="py-5">
          <p className="eyebrow">Evidências numéricas</p>
          <div className="mt-3 grid gap-3 sm:grid-cols-3">
            <Stat label="Cliente" value={item.customer_id} />
            <Stat label="Receita acumulada" value={money(item.cliente.receita_acumulada)} />
            <Stat label="Transportadora" value={item.transportadoraInfo.transportadora} />
            <Stat
              label="Atraso / SLA"
              value={`${item.diasAtraso}d / +${item.desvioSlaDiasUteis}d`}
            />
            <Stat label="Valor em risco" value={money(item.dinheiroEmRisco)} />
            <Stat label="Custo da ação" value={money(item.custoEstimado)} />
            <Stat label="Valor protegido" value={money(item.valorProtegidoEstimado)} />
            <Stat label="Score" value={item.scorePrioridade.toFixed(2)} />
            <Stat label="UF de destino" value={item.uf} />
          </div>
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
              <Status status={result.ai_status} error={result.ai_error} />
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
                <CopyButton value={message} />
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
