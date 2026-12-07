import { loadDashboardData } from '../src/lib/dados.ts';

const data = loadDashboardData();
const money = (value: number) =>
  value.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
const top = (items: { grupo: string; volume: number; dinheiroEmRisco: number }[]) =>
  items
    .slice(0, 5)
    .map(
      (item, index) =>
        `${index + 1}. ${item.grupo} | ${item.volume} casos | ${money(item.dinheiroEmRisco)}`,
    )
    .join('\n');

console.log('=== VERIFICAÇÃO DO MOTOR DE DECISÃO ===');
console.log(
  `Pedidos: ${data.resumoExecutivo.totalPedidos} | Abertos: ${data.resumoExecutivo.pedidosAbertos} | Resolvidos: ${data.resumoExecutivo.pedidosResolvidos}`,
);
console.log(
  `Valor bruto: ${money(data.resumoExecutivo.valorBrutoPedidos)} | Risco: ${money(data.resumoExecutivo.dinheiroEmRisco)} | Recuperável: ${money(data.resumoExecutivo.valorRecuperavel)}`,
);
console.log(
  `Capacidade: ${data.resumoExecutivo.capacidadeDiaria} | Fila do dia: ${data.pedidos.filter((item) => item.naFilaDoDia).length} | Backlog: ${data.resumoExecutivo.demandaReprimida} | Cobertura: ${(data.resumoExecutivo.coberturaPercentual * 100).toFixed(2)}%`,
);
console.log(
  `Qualidade: sem cliente=${data.qualidadeDados.pedidosSemCliente}, sem transportadora=${data.qualidadeDados.pedidosSemTransportadora}, data prometida inválida=${data.qualidadeDados.pedidosSemDataPrometida}, não finitos=${data.qualidadeDados.valoresNaoFinitos}`,
);
console.log('\n--- TOP GARGALOS: TIPO ---');
console.log(top(data.agregacoes.tipoExcecao));
console.log('\n--- TOP GARGALOS: TRANSPORTADORA + UF ---');
console.log(top(data.agregacoes.transportadoraUf));
console.log('\n--- TOP GARGALOS: MÁQUINA + TURNO ---');
console.log(top(data.agregacoes.maquinaTurno));
console.log('\n--- TOP GARGALOS: MARCA ---');
console.log(top(data.agregacoes.marca));
console.log('\n--- COMPARATIVO: ORDEM DE CHEGADA VS. FILA PRIORIZADA ---');
console.log(
  `Ordem de chegada: ${data.comparativoFila.ordemChegada.pedidosAtendidos} pedidos | ${money(data.comparativoFila.ordemChegada.dinheiroRiscoCoberto)} protegidos | ${data.comparativoFila.ordemChegada.pedidosCriticosAtendidos} críticos`,
);
console.log(
  `Fila priorizada: ${data.comparativoFila.filaPriorizada.pedidosAtendidos} pedidos | ${money(data.comparativoFila.filaPriorizada.dinheiroRiscoCoberto)} protegidos | ${data.comparativoFila.filaPriorizada.pedidosCriticosAtendidos} críticos`,
);
console.log(
  `Ganho da priorização: +${money(data.comparativoFila.diferenca.dinheiroRiscoCoberto)} protegidos | +${data.comparativoFila.diferenca.pedidosCriticosAtendidos} críticos`,
);
console.log('\n--- TOP PEDIDOS DA FILA ---');
data.pedidos
  .filter((item) => item.naFilaDoDia)
  .slice(0, 10)
  .forEach((item, index) =>
    console.log(
      `${index + 1}. ${item.order_id} | score=${item.scorePrioridade.toFixed(2)} | risco=${money(item.dinheiroEmRisco)} | atraso=${item.diasAtraso}d | SLA +${item.desvioSlaDiasUteis}d | ${item.acaoRecomendada}`,
    ),
  );
