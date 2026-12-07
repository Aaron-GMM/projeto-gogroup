import { useState } from 'react';
import type { PedidoCalculado } from '@/lib/metricas';
import { Filter } from './ui-helpers';
import { Badge as UiBadge, label, money } from './ui';
import type { DashboardData, QueueRow } from './types';

const PAGE_SIZE = 25;

export function FilaExcecoesTab({
  data,
  rows,
  capacity,
  setCapacity,
  treated,
  onExport,
  onOpen,
}: {
  data: DashboardData;
  rows: QueueRow[];
  capacity: number;
  setCapacity: (value: number) => void;
  treated: Set<string>;
  onExport: (rows: QueueRow[]) => void;
  onOpen: (item: PedidoCalculado) => void;
}) {
  const [page, setPage] = useState(1);
  const [filters, setFilters] = useState({
    tipo: 'todos',
    status: 'todos',
    transportadora: 'todos',
    uf: 'todos',
    marca: 'todos',
  });
  const filtered = rows.filter(
    (item) =>
      (filters.tipo === 'todos' || item.tipo_excecao === filters.tipo) &&
      (filters.status === 'todos' || item.status === filters.status) &&
      (filters.transportadora === 'todos' || item.transportadora === filters.transportadora) &&
      (filters.uf === 'todos' || item.uf === filters.uf) &&
      (filters.marca === 'todos' || item.marca === filters.marca),
  );
  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const currentPage = Math.min(page, totalPages);
  const visible = filtered.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE);
  const updateFilter = (key: keyof typeof filters, value: string) => {
    setPage(1);
    setFilters((current) => ({ ...current, [key]: value }));
  };

  return (
    <section className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="eyebrow">Execução</p>
          <h2 className="mt-1 text-2xl font-semibold">Fila de Exceções</h2>
          <p className="mt-2 text-sm text-slate-500">
            {filtered.length} pedidos filtrados · clique em um pedido para abrir a tratativa.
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
            onClick={() => onExport(filtered)}
            className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm font-semibold"
          >
            Exportar CSV
          </button>
        </div>
      </div>
      <div className="rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="flex flex-wrap gap-2 border-b border-slate-100 p-4">
          <Filter
            name="tipo"
            value={filters.tipo}
            onChange={(value) => updateFilter('tipo', value)}
            options={data.porTipo.map(([item]) => item)}
          />
          <Filter
            name="status"
            value={filters.status}
            onChange={(value) => updateFilter('status', value)}
            options={[...new Set(data.pedidos.map((item) => item.status))]}
          />
          <Filter
            name="transportadora"
            value={filters.transportadora}
            onChange={(value) => updateFilter('transportadora', value)}
            options={[...new Set(data.pedidos.map((item) => item.transportadora))]}
          />
          <Filter
            name="UF"
            value={filters.uf}
            onChange={(value) => updateFilter('uf', value)}
            options={[...new Set(data.pedidos.map((item) => item.uf))]}
          />
          <Filter
            name="marca"
            value={filters.marca}
            onChange={(value) => updateFilter('marca', value)}
            options={[...new Set(data.pedidos.map((item) => item.marca))]}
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
              {visible.map((item) => (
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
                      <UiBadge tone="blue">Tratado</UiBadge>
                    ) : item.naFilaDoDia ? (
                      <UiBadge tone="green">Atacar hoje</UiBadge>
                    ) : (
                      <UiBadge tone="gray">Backlog</UiBadge>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {visible.length === 0 && (
            <p className="p-8 text-center text-sm text-slate-500">
              Nenhum pedido corresponde aos filtros atuais.
            </p>
          )}
        </div>
        <div className="flex items-center justify-between border-t border-slate-100 px-5 py-4 text-sm">
          <span>
            Página {currentPage} de {totalPages}
          </span>
          <div className="flex gap-2">
            <button
              disabled={currentPage === 1}
              onClick={() => setPage((value) => Math.max(1, value - 1))}
              className="rounded-lg border px-3 py-1.5 disabled:opacity-40"
            >
              Anterior
            </button>
            <button
              disabled={currentPage === totalPages}
              onClick={() => setPage((value) => Math.min(totalPages, value + 1))}
              className="rounded-lg border px-3 py-1.5 disabled:opacity-40"
            >
              Próxima
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
