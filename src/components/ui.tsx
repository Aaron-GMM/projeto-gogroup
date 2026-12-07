import { useState } from 'react';

export const money = (value: number) =>
  value.toLocaleString('pt-BR', {
    style: 'currency',
    currency: 'BRL',
    maximumFractionDigits: 0,
  });

export const pct = (value: number) => `${Math.round(value * 100)}%`;

export const label = (value: string) =>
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

export function Badge({
  tone,
  children,
}: {
  tone: 'green' | 'yellow' | 'blue' | 'gray' | 'red';
  children: React.ReactNode;
}) {
  const classes = {
    green: 'bg-emerald-50 text-emerald-700',
    yellow: 'bg-yellow-50 text-yellow-800',
    blue: 'bg-blue-50 text-blue-700',
    gray: 'bg-slate-100 text-slate-500',
    red: 'bg-red-50 text-red-700',
  };

  return (
    <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${classes[tone]}`}>
      {children}
    </span>
  );
}

export function AiStatus({ status, error }: { status?: string; error?: string }) {
  if (!status) return null;
  const live = status === 'groq';
  return (
    <span className="inline-flex items-center gap-2" title={error}>
      <Badge tone={live ? 'green' : 'yellow'}>
        {live ? 'Groq ao vivo' : 'Fallback determinístico'}
      </Badge>
      {!live && error && (
        <span className="max-w-[240px] truncate text-xs text-amber-700">{error}</span>
      )}
    </span>
  );
}

export function CopyButton({ value }: { value: string }) {
  const [copied, setCopied] = useState(false);

  async function copy() {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      setCopied(false);
    }
  }

  return (
    <button
      onClick={copy}
      className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold"
    >
      {copied ? 'Copiado!' : 'Copiar'}
    </button>
  );
}

export function Kpi({ title, value, note }: { title: string; value: string; note: string }) {
  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
      <p className="text-sm text-slate-500">{title}</p>
      <p className="mt-3 text-2xl font-semibold">{value}</p>
      <p className="mt-1 text-xs text-slate-400">{note}</p>
    </div>
  );
}

export function Stat({ label: title, value }: { label: string; value: string }) {
  return (
    <div className="rounded-xl border border-slate-200 p-3">
      <p className="text-xs text-slate-400">{title}</p>
      <p className="mt-1 truncate font-semibold">{value}</p>
    </div>
  );
}

export function Status({ status, error }: { status?: string; error?: string }) {
  return <AiStatus status={status} error={error} />;
}

export function Breakdown({ title, items }: { title: string; items: [string, number][] }) {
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
