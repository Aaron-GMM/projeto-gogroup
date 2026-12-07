import fs from 'node:fs';
import path from 'node:path';
import { calcularMetricas, PARAMETROS_PADRAO } from './metricas.ts';
import type { Cliente, ParametrosOperacionais, Pedido, Transportadora } from './metricas.ts';

const dataPath = (file: string) => path.join(process.cwd(), 'data', 'problema-2', file);
function parseCsv<T extends Record<string, string>>(file: string): T[] {
  const text = fs.readFileSync(dataPath(file), 'utf8').replace(/^\uFEFF/, '');
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = '';
  let quoted = false;
  for (let i = 0; i < text.length; i++) {
    const char = text[i];
    if (char === '"') {
      if (quoted && text[i + 1] === '"') {
        cell += '"';
        i++;
      } else quoted = !quoted;
    } else if (char === ',' && !quoted) {
      row.push(cell);
      cell = '';
    } else if ((char === '\n' || char === '\r') && !quoted) {
      if (char === '\r' && text[i + 1] === '\n') i++;
      row.push(cell);
      if (row.some(Boolean)) rows.push(row);
      row = [];
      cell = '';
    } else cell += char;
  }
  if (cell || row.length) {
    row.push(cell);
    rows.push(row);
  }
  const [headers = [], ...data] = rows;
  return data.map(
    (values) =>
      Object.fromEntries(headers.map((header, index) => [header, values[index] ?? ''])) as T,
  );
}
const textValue = (value: string | undefined, fallback = '') => (value ?? '').trim() || fallback;
const numberValue = (value: string | undefined, fallback = 0) => {
  const parsed = Number((value ?? '').trim().replace(',', '.'));
  return Number.isFinite(parsed) ? parsed : fallback;
};
const booleanValue = (value: string | undefined) =>
  ['true', '1', 'sim', 'yes'].includes((value ?? '').trim().toLowerCase());
function parseDateToIso(value: string): string {
  const match = value.match(/(\d{2})\/(\d{2})\/(\d{4})/);
  return match ? `${match[3]}-${match[2]}-${match[1]}` : '';
}
export function loadParametros(): ParametrosOperacionais {
  const markdown = fs.readFileSync(dataPath('parametros.md'), 'utf8');
  const reference = markdown.match(/Data de referência:\s*(\d{2}\/\d{2}\/\d{4})/i)?.[1];
  const capacity = markdown.match(/(\d+) tratativas por dia/i)?.[1];
  const minutes = markdown.match(/Tempo médio de uma tratativa:\s*(\d+) minutos/i)?.[1];
  const cmv = markdown.match(/CMV.*?\|\s*(\d+)%/i)?.[1];
  const contact = markdown.match(/Custo de um contato.*?R\$\s*([\d,.]+)/i)?.[1];
  const rates = [...markdown.matchAll(/\|\s*(1 a 2|3 a 5|6 a 10|Mais de 10)\s*\|\s*(\d+)%/gi)];
  const rateMap = new Map(rates.map((match) => [match[1].toLowerCase(), Number(match[2]) / 100]));
  const holidayLine = markdown.match(/Feriados nacionais no período:\s*([^\n]+)/i)?.[1] ?? '';
  const holidays = [...holidayLine.matchAll(/\d{2}\/\d{2}\/\d{4}/g)].map((match) =>
    parseDateToIso(match[0]),
  );
  return {
    dataReferencia: reference ? parseDateToIso(reference) : PARAMETROS_PADRAO.dataReferencia,
    capacidadeDiaria: numberValue(capacity, PARAMETROS_PADRAO.capacidadeDiaria),
    tempoMedioTratativaMinutos: numberValue(minutes, PARAMETROS_PADRAO.tempoMedioTratativaMinutos),
    cmvPercentual: numberValue(cmv, PARAMETROS_PADRAO.cmvPercentual * 100) / 100,
    custoContato: numberValue(contact, PARAMETROS_PADRAO.custoContato),
    feriados: holidays.length ? holidays : PARAMETROS_PADRAO.feriados,
    taxasCancelamento: {
      ate2Dias: rateMap.get('1 a 2') ?? PARAMETROS_PADRAO.taxasCancelamento.ate2Dias,
      de3a5Dias: rateMap.get('3 a 5') ?? PARAMETROS_PADRAO.taxasCancelamento.de3a5Dias,
      de6a10Dias: rateMap.get('6 a 10') ?? PARAMETROS_PADRAO.taxasCancelamento.de6a10Dias,
      maisDe10Dias: rateMap.get('mais de 10') ?? PARAMETROS_PADRAO.taxasCancelamento.maisDe10Dias,
    },
  };
}
export function loadDashboardData(capacidade?: number) {
  const parametros = loadParametros();
  const pedidos = parseCsv<Record<string, string>>('pedidos_excecao.csv').map((item) => ({
    order_id: textValue(item.order_id),
    customer_id: textValue(item.customer_id),
    marca: textValue(item.marca, 'Não informada'),
    data_pedido: textValue(item.data_pedido),
    valor: numberValue(item.valor),
    sku: textValue(item.sku),
    descricao_produto: textValue(item.descricao_produto),
    qtd_itens: numberValue(item.qtd_itens),
    brinde_no_pedido: booleanValue(item.brinde_no_pedido),
    tipo_excecao: textValue(item.tipo_excecao, 'não_informada'),
    status: textValue(item.status, 'sem_status'),
    transportadora: textValue(item.transportadora, 'Não informada'),
    uf: textValue(item.uf, 'N/D'),
    cidade: textValue(item.cidade, 'N/D'),
    data_prometida: textValue(item.data_prometida),
    data_entrega: textValue(item.data_entrega),
    maquina: textValue(item.maquina),
    turno: textValue(item.turno),
    cd: textValue(item.cd),
    lote_produto: textValue(item.lote_produto),
    data_abertura_excecao: textValue(item.data_abertura_excecao),
  })) as Pedido[];
  const clientes = parseCsv<Record<string, string>>('clientes.csv').map((item) => ({
    customer_id: textValue(item.customer_id),
    n_pedidos: numberValue(item.n_pedidos),
    receita_acumulada: numberValue(item.receita_acumulada),
    data_primeiro_pedido: textValue(item.data_primeiro_pedido),
    n_contatos_atendimento: numberValue(item.n_contatos_atendimento),
  })) as Cliente[];
  const transportadoras = parseCsv<Record<string, string>>('transportadoras.csv').map((item) => ({
    transportadora: textValue(item.transportadora),
    uf_atendida: textValue(item.uf_atendida),
    sla_contratado_dias_uteis: numberValue(item.sla_contratado_dias_uteis),
    custo_medio_frete: numberValue(item.custo_medio_frete),
  })) as Transportadora[];
  return calcularMetricas(pedidos, clientes, transportadoras, capacidade, parametros);
}
