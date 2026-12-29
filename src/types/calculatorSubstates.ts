import type { DiariasAutoridadeAssistida } from './orgCapabilities';

export interface GaactaCalculatorState {
  // GAACTA (Resolução STM nº 397/2026)
  gaactaAtivo: boolean;
  gaactaValor: number;
  gaactaBaseCalculo: number;
  /** Parte da GAACTA que passou do teto do funcionalismo e não é paga. */
  gaactaCorteTeto?: number;
  gaactaPercentual: number;
  gaactaRecesso: boolean;
  /** Opção do card quando o órgão tem mais de um regime (ex.: TSE ou TRE). */
  gaactaLotacao?: string;
  /** Percentual menor que o máximo da norma, em pontos (8 = 8%). */
  gaactaPercentualInformado?: number;
  gaactaIncideVencimento: boolean;
  gaactaIncideGAJ: boolean;
  gaactaIncideFuncao: boolean;
  gaactaIncideAQTitulo: boolean;
  gaactaIncideAQTreino: boolean;
  gaactaIncideATS: boolean;
  gaactaIncideVPNI: boolean;
  gaactaIncideAbono: boolean;
  gaactaIncideGrat: boolean;
  gaactaOutrasParcelas: number;
  gaactaManualBase: boolean;
  gaactaBaseManualValor: number;
  gaactaRubricasInclusas?: Record<string, boolean>;
}

export interface AlimonyCalculatorState {
  // Composição da Base e Cálculo da Pensão Alimentícia
  pensaoAlimenticiaAtiva?: boolean;
  pensaoTipo?: 'percentual' | 'fixo';
  pensaoPercentual?: number;
  pensaoValorFixo?: number;
  pensaoBaseBruta?: number;
  pensaoTotalDeducoes?: number;
  pensaoBaseCalculo?: number;
  /** Decisão judicial, acordo homologado ou escritura: só assim a pensão reduz o IRRF. */
  pensaoTituloJudicial?: boolean;
  pensaoParcela13?: number;
  pensaoParcelaFerias?: number;

  // Parcelas de crédito incidentes na base da pensão
  pensaoIncideVencimento?: boolean;
  pensaoIncideGAJ?: boolean;
  pensaoIncideFuncao?: boolean;
  pensaoIncideAQTitulo?: boolean;
  pensaoIncideAQTreino?: boolean;
  pensaoIncideGrat?: boolean;
  pensaoIncideGAACTA?: boolean;
  pensaoGAACTAEscolhaExplicita?: boolean;
  pensaoIncideVPNI?: boolean;
  pensaoIncideATS?: boolean;
  pensaoIncideAbono?: boolean;
  pensaoIncide13?: boolean;
  pensaoIncideFerias?: boolean;
  pensaoIncideHoraExtra?: boolean;
  pensaoIncideSubstituicao?: boolean;
  pensaoRubricasCreditoInclusas?: Record<string, boolean>;
  pensaoOutrasParcelas?: number;

  // Deduções da base da pensão (cálculo sobre o líquido)
  pensaoDeduzirIRRF?: boolean;
  pensaoDeduzirPSS?: boolean;
  pensaoDeduzirFunpresp?: boolean;
  pensaoRubricasDescontoInclusas?: Record<string, boolean>;
  pensaoOutrosDescontosDedutiveis?: number;
}

export interface DailiesCalculatorState {
  // Diarias
  diariasQtd: number;
  diariasMeiaQtd: number;
  diariasEmbarque: 'nenhum' | 'metade' | 'completo';
  diariasEmbarqueSentido?: 'ida' | 'volta';
  diariasTrechosTransporte?: string[];
  /** Cidades de destino, nos órgãos que pagam o adicional por cidade. Ausente vale 1. */
  diariasCidadesDestino?: number;
  diariasModoDesconto: 'periodo' | 'manual';
  diariasDataInicio: string;
  diariasDataFim: string;
  diariasFeriados: string[];
  diariasDiasDescontoAlimentacao: number;
  diariasDiasDescontoTransporte: number;
  diariasDiasDescontoAlimentacaoCalc: number;
  diariasDiasDescontoTransporteCalc: number;
  diariasMotivo: string;
  diariasDescontarAlimentacao: boolean;
  diariasDescontarTransporte: boolean;
  diariasValorTotal: number;
  diariasBruto: number;
  diariasGlosa: number;
  diariasCorteLdo: number;
  diariasDescAlim: number;
  diariasDescTransp: number;
  diariasDescTranspRetorno: number;
  diariasExtHospedagem: boolean;
  diariasExtAlimentacao: boolean;
  diariasExtTransporte: boolean;
  diariasAssessoramentoMagistrado: boolean;
  diariasAcompanhamentoIntegral: boolean;
  diariasAutoridadeAssistida: DiariasAutoridadeAssistida;
  diariasReducoes?: string[];
  diariasEquipeTrabalho: boolean;
  diariasEquipeTrabalhoMaiorCargo: string;
  diariasVeiculoProprioKm?: number;
  /** Viagem ao exterior. Presente só quando a pessoa escolhe viagem internacional. */
  diariasExterior?: import('./dailiesAbroad').DailiesAbroadInput;
  diariasExteriorMemory?: import('./dailiesAbroad').DailiesAbroadMemory;
  diariasComparacaoAerea?: { vooRegular?: boolean; custoVeiculo?: number; custoAereo?: number };
  diariasVeiculoProprioKmConsiderado?: number;
  diariasVeiculoProprioValor?: number;
}
