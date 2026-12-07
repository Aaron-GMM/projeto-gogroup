export type Pedido = {
  order_id: string;
  customer_id: string;
  marca: string;
  data_pedido: string;
  valor: number;
  sku: string;
  descricao_produto: string;
  qtd_itens: number;
  brinde_no_pedido: boolean;
  tipo_excecao: string;
  status: string;
  transportadora: string;
  uf: string;
  cidade: string;
  data_prometida: string;
  data_entrega: string;
  maquina: string;
  turno: string;
  cd: string;
  lote_produto: string;
  data_abertura_excecao: string;
};
export type Cliente = {
  customer_id: string;
  n_pedidos: number;
  receita_acumulada: number;
  data_primeiro_pedido: string;
  n_contatos_atendimento: number;
};
export type Transportadora = {
  transportadora: string;
  uf_atendida: string;
  sla_contratado_dias_uteis: number;
  custo_medio_frete: number;
};
export type ParametrosOperacionais = {
  dataReferencia: string;
  capacidadeDiaria: number;
  tempoMedioTratativaMinutos: number;
  cmvPercentual: number;
  custoContato: number;
  feriados: string[];
  taxasCancelamento: {
    ate2Dias: number;
    de3a5Dias: number;
    de6a10Dias: number;
    maisDe10Dias: number;
  };
};
export type PlaybookBase = { titulo: string; canal: string; checklist: string[]; mensagem: string };
export type PedidoCalculado = Pedido & {
  cliente: Cliente;
  transportadoraInfo: Transportadora;
  diasAtraso: number;
  diasDecorridos: number;
  prazoEsperadoDiasUteis: number;
  desvioSlaDiasUteis: number;
  probCancelamento: number;
  cancelamentoEstimado: number;
  dinheiroEmRisco: number;
  custoEstimado: number;
  valorProtegidoEstimado: number;
  valorRecuperavel: number;
  roiTratativa: number;
  scorePrioridade: number;
  score: number;
  acaoRecomendada: string;
  playbook: PlaybookBase;
  naFilaDoDia: boolean;
  dentroDaCapacidade: boolean;
  qualidadeDados: {
    clienteEncontrado: boolean;
    transportadoraEncontrada: boolean;
    dataPrometidaValida: boolean;
  };
};
export type AgregacaoCausaRaiz = {
  grupo: string;
  volume: number;
  dinheiroEmRisco: number;
  valorProtegidoEstimado: number;
  valorRecuperavel: number;
  participacaoVolume: number;
  nivelImpacto: 'critico' | 'alto' | 'atencao';
  classificacaoImpacto: string;
  recomendacao: string;
};

export const PARAMETROS_PADRAO: ParametrosOperacionais = {
  dataReferencia: '2026-09-30',
  capacidadeDiaria: 150,
  tempoMedioTratativaMinutos: 12,
  cmvPercentual: 0.24,
  custoContato: 9,
  feriados: ['2026-09-07', '2026-10-12'],
  taxasCancelamento: { ate2Dias: 0.04, de3a5Dias: 0.1, de6a10Dias: 0.22, maisDe10Dias: 0.4 },
};

const parseDate = (value: string) => {
  const [year, month, day] = value.split('-').map(Number);
  return new Date(Date.UTC(year, month - 1, day));
};
function diasUteisEntre(inicio: string, fim: string, feriados: string[]): number {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(inicio) || !/^\d{4}-\d{2}-\d{2}$/.test(fim)) return 0;
  const from = parseDate(inicio);
  const to = parseDate(fim);
  if (to <= from) return 0;
  const holidaySet = new Set(feriados);
  let count = 0;
  const cursor = new Date(from);
  cursor.setUTCDate(cursor.getUTCDate() + 1);
  while (cursor <= to) {
    const weekday = cursor.getUTCDay();
    const iso = cursor.toISOString().slice(0, 10);
    if (weekday !== 0 && weekday !== 6 && !holidaySet.has(iso)) count++;
    cursor.setUTCDate(cursor.getUTCDate() + 1);
  }
  return count;
}
function taxaCancelamento(
  dias: number,
  taxas: ParametrosOperacionais['taxasCancelamento'],
): number {
  if (dias <= 0) return 0;
  if (dias <= 2) return taxas.ate2Dias;
  if (dias <= 5) return taxas.de3a5Dias;
  if (dias <= 10) return taxas.de6a10Dias;
  return taxas.maisDe10Dias;
}
function acaoPara(tipo: string): string {
  if (['atraso_entrega', 'rastreio_parado', 'extravio', 'devolvido_transportadora'].includes(tipo))
    return 'Acionar transportadora';
  if (tipo === 'endereco_divergente') return 'Regularizar endereço';
  if (tipo === 'pagamento_pendente') return 'Regularizar pagamento';
  if (tipo === 'falha_personalizacao') return 'Produzir novamente';
  if (['item_faltante', 'avaria_transporte', 'vazamento_produto'].includes(tipo))
    return 'Disparar reenvio expresso';
  if (tipo === 'ruptura_pos_venda') return 'Oferecer reembolso preventivo';
  return 'Investigar e contatar cliente';
}
function playbookPara(tipo: string, orderId: string, transportadora: string): PlaybookBase {
  if (tipo === 'endereco_divergente')
    return {
      titulo: 'Regularizar endereço',
      canal: 'Cliente',
      checklist: [
        'Validar endereço do pedido',
        'Confirmar complemento e telefone',
        'Liberar expedição somente após confirmação',
      ],
      mensagem: `Olá! Precisamos confirmar o endereço do pedido ${orderId} para concluir a entrega. Pode nos confirmar o endereço completo e um telefone para contato?`,
    };
  if (tipo === 'pagamento_pendente')
    return {
      titulo: 'Regularizar pagamento',
      canal: 'Cliente / financeiro',
      checklist: [
        'Verificar status da transação',
        'Solicitar nova tentativa ou comprovante',
        'Cancelar reserva se o prazo expirar',
      ],
      mensagem: `Olá! O pagamento do pedido ${orderId} ainda está pendente. Podemos ajudar com uma nova tentativa para liberar o pedido?`,
    };
  if (tipo === 'falha_personalizacao')
    return {
      titulo: 'Reproduzir personalização',
      canal: 'Operação / produção',
      checklist: [
        'Conferir arte e dados personalizados',
        'Reprocessar na impressora e turno',
        'Inspecionar a peça antes de embalar',
      ],
      mensagem: `Produção: reprocessar o pedido ${orderId}, validar a personalização na inspeção final e registrar a causa da falha.`,
    };
  if (tipo === 'ruptura_pos_venda')
    return {
      titulo: 'Resolver ruptura',
      canal: 'Cliente / estoque',
      checklist: [
        'Confirmar indisponibilidade do SKU',
        'Oferecer alternativa ou reembolso',
        'Registrar baixa de estoque e causa',
      ],
      mensagem: `Olá! O item do pedido ${orderId} ficou indisponível. Podemos oferecer uma alternativa ou realizar o reembolso imediatamente. Como prefere seguir?`,
    };
  if (['item_faltante', 'avaria_transporte', 'vazamento_produto'].includes(tipo))
    return {
      titulo: 'Disparar reenvio',
      canal: 'Cliente / expedição',
      checklist: [
        'Confirmar item afetado e evidências',
        'Separar reposição e validar endereço',
        `Expedir com prioridade e rastrear pela ${transportadora}`,
      ],
      mensagem: `Olá! Identificamos uma ocorrência no pedido ${orderId}. Já estamos preparando a reposição e enviaremos o rastreio assim que despachado.`,
    };
  return {
    titulo: 'Acionar transportadora',
    canal: 'Transportadora / cliente',
    checklist: [
      `Abrir chamado com a ${transportadora}`,
      'Enviar pedido, rastreio e prazo prometido',
      'Definir retorno e atualizar o cliente',
    ],
    mensagem: `Olá! Estamos acompanhando o pedido ${orderId} com a transportadora e solicitamos uma atualização prioritária do rastreio.`,
  };
}
function recomendacaoCausa(grupo: string, dimensao: string): string {
  if (dimensao === 'maquina_turno')
    return `Revisar calibração e inspeção de primeira peça na combinação ${grupo}.`;
  if (dimensao === 'transportadora_uf')
    return `Criar SLA de retorno para ${grupo} e plano de recuperação das entregas críticas.`;
  if (grupo.includes('falha_personalizacao'))
    return 'Auditar pré-impressão, checklist e inspeção final por turno.';
  return `Criar playbook específico para ${grupo}, com responsável, prazo e indicador diário.`;
}
function finite(value: number): number {
  return Number.isFinite(value) ? value : 0;
}

export function calcularMetricas(
  pedidos: Pedido[],
  clientes: Cliente[],
  transportadoras: Transportadora[],
  capacidade?: number,
  parametros: ParametrosOperacionais = PARAMETROS_PADRAO,
) {
  const capacidadeDiaria = Math.max(0, Math.floor(capacidade ?? parametros.capacidadeDiaria));
  const clienteMap = new Map(
    clientes.filter((item) => item.customer_id).map((item) => [item.customer_id, item]),
  );
  const carrierExact = new Map(
    transportadoras
      .filter((item) => item.transportadora && item.uf_atendida)
      .map((item) => [`${item.transportadora}|${item.uf_atendida}`, item]),
  );
  const carrierFallback = new Map<string, Transportadora>();
  transportadoras.forEach((item) => {
    if (item.transportadora && !carrierFallback.has(item.transportadora))
      carrierFallback.set(item.transportadora, item);
  });
  const calculados = pedidos
    .map((pedido) => {
      const cliente = clienteMap.get(pedido.customer_id) ?? {
        customer_id: pedido.customer_id,
        n_pedidos: 0,
        receita_acumulada: 0,
        data_primeiro_pedido: '',
        n_contatos_atendimento: 0,
      };
      const transportadoraInfo = carrierExact.get(`${pedido.transportadora}|${pedido.uf}`) ??
        carrierFallback.get(pedido.transportadora) ?? {
          transportadora: pedido.transportadora || 'Não informada',
          uf_atendida: pedido.uf || 'N/D',
          sla_contratado_dias_uteis: 0,
          custo_medio_frete: 0,
        };
      const dataObservada = pedido.data_entrega || parametros.dataReferencia;
      const dataPrometidaValida = /^\d{4}-\d{2}-\d{2}$/.test(pedido.data_prometida);
      const diasAtraso = dataPrometidaValida
        ? diasUteisEntre(pedido.data_prometida, dataObservada, parametros.feriados)
        : 0;
      const diasDecorridos = diasUteisEntre(pedido.data_pedido, dataObservada, parametros.feriados);
      const prazoEsperadoDiasUteis = 1 + Math.max(0, transportadoraInfo.sla_contratado_dias_uteis);
      const desvioSlaDiasUteis = Math.max(0, diasDecorridos - prazoEsperadoDiasUteis);
      const probCancelamento = taxaCancelamento(diasAtraso, parametros.taxasCancelamento);
      const recompraBase = cliente.receita_acumulada > 1500 ? 0.7 : 0.28;
      const recompraAjustada = cliente.n_contatos_atendimento > 0 ? recompraBase / 2 : recompraBase;
      const valor = finite(pedido.valor);
      const cancelamentoEstimado = valor * probCancelamento;
      const riscoRetencao = valor * recompraAjustada * 0.25;
      const dinheiroEmRisco = cancelamentoEstimado + riscoRetencao;
      const acaoRecomendada = acaoPara(pedido.tipo_excecao);
      const custoEstimado =
        acaoRecomendada === 'Oferecer reembolso preventivo'
          ? valor
          : ['Acionar transportadora', 'Regularizar endereço', 'Regularizar pagamento'].includes(
                acaoRecomendada,
              )
            ? parametros.custoContato
            : valor * parametros.cmvPercentual + transportadoraInfo.custo_medio_frete;
      const valorProtegidoEstimado = dinheiroEmRisco;
      const valorRecuperavel = Math.max(0, valorProtegidoEstimado - custoEstimado);
      const roiTratativa =
        custoEstimado > 0 ? (valorRecuperavel - custoEstimado) / custoEstimado : 0;
      const scorePrioridade =
        dinheiroEmRisco +
        diasAtraso * 8 +
        desvioSlaDiasUteis * 5 +
        (cliente.receita_acumulada > 1500 ? 20 : 0) +
        cliente.n_contatos_atendimento * 2 +
        (valorRecuperavel > 0 ? 10 : 0);
      return {
        ...pedido,
        valor,
        cliente,
        transportadoraInfo,
        diasAtraso,
        diasDecorridos,
        prazoEsperadoDiasUteis,
        desvioSlaDiasUteis,
        probCancelamento,
        cancelamentoEstimado,
        dinheiroEmRisco,
        custoEstimado,
        valorProtegidoEstimado,
        valorRecuperavel,
        roiTratativa,
        scorePrioridade: finite(scorePrioridade),
        score: finite(scorePrioridade),
        acaoRecomendada,
        playbook: playbookPara(
          pedido.tipo_excecao,
          pedido.order_id,
          transportadoraInfo.transportadora,
        ),
        naFilaDoDia: false,
        dentroDaCapacidade: false,
        qualidadeDados: {
          clienteEncontrado: clienteMap.has(pedido.customer_id),
          transportadoraEncontrada:
            carrierExact.has(`${pedido.transportadora}|${pedido.uf}`) ||
            carrierFallback.has(pedido.transportadora),
          dataPrometidaValida,
        },
      };
    })
    .sort((a, b) => b.scorePrioridade - a.scorePrioridade);
  let filaIndex = 0;
  calculados.forEach((item) => {
    item.naFilaDoDia = item.status !== 'resolvida' && filaIndex++ < capacidadeDiaria;
    item.dentroDaCapacidade = item.naFilaDoDia;
  });
  const abertos = calculados.filter((item) => item.status !== 'resolvida');
  const fifo = [...abertos].sort(
    (a, b) =>
      a.data_abertura_excecao.localeCompare(b.data_abertura_excecao) ||
      a.order_id.localeCompare(b.order_id),
  );
  const scoreOrder = [...abertos].sort((a, b) => a.scorePrioridade - b.scorePrioridade);
  const criticalThreshold =
    scoreOrder[Math.max(0, Math.floor(scoreOrder.length * 0.75))]?.scorePrioridade ?? 0;
  const filaStats = (items: PedidoCalculado[]) => {
    const atendidos = items.slice(0, capacidadeDiaria);
    return {
      pedidosAtendidos: atendidos.length,
      dinheiroRiscoCoberto: atendidos.reduce((sum, item) => sum + item.dinheiroEmRisco, 0),
      pedidosCriticosAtendidos: atendidos.filter(
        (item) => item.scorePrioridade >= criticalThreshold,
      ).length,
    };
  };
  const comparativoFila = {
    ordemChegada: filaStats(fifo),
    filaPriorizada: filaStats(abertos),
    diferenca: {
      dinheiroRiscoCoberto:
        filaStats(abertos).dinheiroRiscoCoberto - filaStats(fifo).dinheiroRiscoCoberto,
      pedidosCriticosAtendidos:
        filaStats(abertos).pedidosCriticosAtendidos - filaStats(fifo).pedidosCriticosAtendidos,
    },
  };
  const aggregate = (
    key: (item: PedidoCalculado) => string,
    dimensao: string,
  ): AgregacaoCausaRaiz[] => {
    const totalRisk = abertos.reduce((sum, item) => sum + item.dinheiroEmRisco, 0);
    return Object.entries(
      abertos.reduce<Record<string, PedidoCalculado[]>>((acc, item) => {
        const group = key(item);
        if (group && group !== 'Sem máquina · Sem turno') (acc[group] ??= []).push(item);
        return acc;
      }, {}),
    )
      .map(([grupo, items]) => {
        const dinheiroEmRisco = items.reduce((sum, item) => sum + item.dinheiroEmRisco, 0);
        const participacaoRisco = totalRisk ? dinheiroEmRisco / totalRisk : 0;
        const nivelImpacto: AgregacaoCausaRaiz['nivelImpacto'] =
          participacaoRisco >= 0.1 ? 'critico' : participacaoRisco >= 0.05 ? 'alto' : 'atencao';
        return {
          grupo,
          volume: items.length,
          dinheiroEmRisco,
          valorProtegidoEstimado: dinheiroEmRisco,
          valorRecuperavel: items.reduce((sum, item) => sum + item.valorRecuperavel, 0),
          participacaoVolume: abertos.length ? items.length / abertos.length : 0,
          nivelImpacto,
          classificacaoImpacto:
            nivelImpacto === 'critico'
              ? 'Crítico · concentração relevante de risco'
              : nivelImpacto === 'alto'
                ? 'Alto · merece intervenção'
                : 'Atenção · monitorar tendência',
          recomendacao: recomendacaoCausa(grupo, dimensao),
        };
      })
      .sort((a, b) => b.dinheiroEmRisco - a.dinheiroEmRisco);
  };
  const agregacoes = {
    tipoExcecao: aggregate((item) => item.tipo_excecao || 'Não informado', 'tipo_excecao'),
    transportadoraUf: aggregate(
      (item) => `${item.transportadora || 'Não informada'} · ${item.uf || 'N/D'}`,
      'transportadora_uf',
    ),
    maquinaTurno: aggregate(
      (item) =>
        item.maquina ? `${item.maquina} · ${item.turno || 'Sem turno'}` : 'Sem máquina · Sem turno',
      'maquina_turno',
    ),
    marca: aggregate((item) => item.marca || 'Não informada', 'marca'),
  };
  const alertasProcesso = [
    ...agregacoes.tipoExcecao.slice(0, 6).map((item) => ({ ...item, tipo: 'tipo_excecao' })),
    ...agregacoes.transportadoraUf
      .slice(0, 6)
      .map((item) => ({ ...item, tipo: 'transportadora_uf' })),
    ...agregacoes.maquinaTurno.slice(0, 6).map((item) => ({ ...item, tipo: 'maquina_turno' })),
  ]
    .sort((a, b) => b.dinheiroEmRisco - a.dinheiroEmRisco)
    .slice(0, 10);
  const resumoExecutivo = {
    totalPedidos: calculados.length,
    pedidosAbertos: abertos.length,
    pedidosResolvidos: calculados.length - abertos.length,
    valorBrutoPedidos: calculados.reduce((sum, item) => sum + item.valor, 0),
    dinheiroEmRisco: abertos.reduce((sum, item) => sum + item.dinheiroEmRisco, 0),
    valorProtegidoEstimado: abertos.reduce((sum, item) => sum + item.valorProtegidoEstimado, 0),
    valorRecuperavel: abertos.reduce((sum, item) => sum + item.valorRecuperavel, 0),
    custoEstimadoFila: abertos
      .filter((item) => item.naFilaDoDia)
      .reduce((sum, item) => sum + item.custoEstimado, 0),
    riscoCobertoHoje: abertos
      .filter((item) => item.naFilaDoDia)
      .reduce((sum, item) => sum + item.valorProtegidoEstimado, 0),
    coberturaPercentual: abertos.reduce((sum, item) => sum + item.dinheiroEmRisco, 0)
      ? abertos
          .filter((item) => item.naFilaDoDia)
          .reduce((sum, item) => sum + item.dinheiroEmRisco, 0) /
        abertos.reduce((sum, item) => sum + item.dinheiroEmRisco, 0)
      : 0,
    capacidadeDiaria,
    demandaReprimida: Math.max(0, abertos.length - capacidadeDiaria),
    comparativoFila,
  };
  const quality = {
    pedidosSemCliente: calculados.filter((item) => !item.qualidadeDados.clienteEncontrado).length,
    pedidosSemTransportadora: calculados.filter(
      (item) => !item.qualidadeDados.transportadoraEncontrada,
    ).length,
    pedidosSemDataPrometida: calculados.filter((item) => !item.qualidadeDados.dataPrometidaValida)
      .length,
    valoresNaoFinitos: calculados.filter(
      (item) =>
        ![item.valor, item.dinheiroEmRisco, item.custoEstimado, item.scorePrioridade].every(
          Number.isFinite,
        ),
    ).length,
  };
  return {
    parametros,
    pedidos: calculados,
    total: calculados.length,
    abertos: abertos.length,
    resolvidos: calculados.length - abertos.length,
    capacidade: capacidadeDiaria,
    demandaReprimida: resumoExecutivo.demandaReprimida,
    dinheiroEmRisco: resumoExecutivo.dinheiroEmRisco,
    valorRecuperavel: resumoExecutivo.valorRecuperavel,
    cobertoHoje: resumoExecutivo.riscoCobertoHoje,
    porTipo: agregacoes.tipoExcecao.map((item) => [item.grupo, item.volume] as [string, number]),
    porTransportadora: agregacoes.transportadoraUf.map(
      (item) => [item.grupo, item.volume] as [string, number],
    ),
    porMaquina: agregacoes.maquinaTurno.map(
      (item) => [item.grupo, item.volume] as [string, number],
    ),
    agregacoes,
    alertasProcesso,
    resumoExecutivo,
    comparativoFila,
    qualidadeDados: quality,
  };
}
