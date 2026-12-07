import type { PedidoCalculado } from '@/lib/metricas';

export type DashboardData = ReturnType<typeof import('@/lib/dados').loadDashboardData>;
export type Tab = 'resumo' | 'fila' | 'processos';
export type LoadingMode = string | null;
export type QueueRow = PedidoCalculado & { naFilaDoDia: boolean };

export type Plan = {
  ai_status: string;
  ai_error?: string;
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

export type Treatment = {
  ai_status: string;
  ai_error?: string;
  decisao: string;
  canal_destino: string;
  custo_estimado: number;
  valor_protegido: number;
  justificativa_numerica: string;
  justificativa_operacional?: string;
  checklist_operador: string[];
  mensagem_pronta: string;
};

export type Diagnosis = {
  ai_status: string;
  ai_error?: string;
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

export type Simulation = {
  ai_status: string;
  ai_error?: string;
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
