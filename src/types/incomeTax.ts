export interface IncomeTaxDeductionBreakdown {
  pss?: number;
  inss?: number;
  funpresp?: number;
  dependentes?: number;
  retroativos?: number;
  descontoSimplificado?: boolean;
  deducoesLegais?: number;
  descontoSimplificadoValor?: number;
  metodoAplicado?: 'legal' | 'simplificado';
  empateDeducoes?: boolean;
  total: number;
}

export interface IncomeTaxCalculationMemory {
  tipo: 'mensal' | '13' | 'ferias';
  rendimentosTributaveis: number;
  deducoes: IncomeTaxDeductionBreakdown;
  baseCalculo: number;
  aliquotaFaixa: number;
  parcelaDeduzir: number;
  impostoTabela: number;
  redutorAplicavel: boolean;
  redutorLimiteSuperior?: number;
  redutorValor: number;
  impostoRetido: number;
  aliquotaEfetiva: number;
}

export interface IncomeTaxMemory {
  mensal?: IncomeTaxCalculationMemory;
  thirteenth?: IncomeTaxCalculationMemory;
  vacation?: IncomeTaxCalculationMemory;
}
