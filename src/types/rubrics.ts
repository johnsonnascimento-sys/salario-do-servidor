export type SecondThirteenthMode = 'excluir' | 'automatico' | 'manual';

export interface RubricaTaxDetail {
  ir: number;
  irMarginal?: number;
  pss: number;
  funpresp: number;
  totalDescontos: number;
  liquido: number;
}

export interface Rubrica {
  incideINSS?: boolean;
  vantagemPessoal?: 'VPNI' | 'ATS' | null;
  atsPercentual?: number;
  pensionOptionConfirmedValue?: number;
  competenciasEA?: string[];
  fundamentoDeducaoEA?: string;
  id: string;
  descricao: string;
  valor: number;
  tipo: 'C' | 'D';
  incideIR: boolean;
  incidePSS: boolean;
  isEA: boolean;
  pssCompetenciaSeparada: boolean;
  incideFunpresp?: boolean;
  funprespCompetenciaSeparada?: boolean;
  pensionRubricId?: string;
  pensionOptionDate?: string;
  pensionOptionReference?: string;
  pensionOptionAmountConfirmed?: boolean;
}

export interface OvertimeEntry {
  composicaoBase?: Record<string, boolean>;
  /** Verbas da base tiradas do IR neste lançamento (`false`). */
  irPorVerba?: Record<string, boolean>;
  competenciasEA?: string[];
  id: string;
  qtd50: number;
  qtd100: number;
  isEA: boolean;
  excluirIR: boolean;
  usarSubstituicaoFuncao?: boolean;
  descontarGratEspecifica?: boolean;
  competenciaRef?: string;
  valorBrutoManual?: number; // Para retrocompatibilidade/dados importados
  horasPorFuncao?: Record<string, { qtd50: number; qtd100: number; qtd50Noturna?: number; qtd100Noturna?: number }>;
  divisor?: number;
  jornadaSemanal?: number;
  jornadaPersonalizada?: boolean;
  emRecesso?: boolean;
  incluirNoturno?: boolean;
  qtd50Noturna?: number;
  qtd100Noturna?: number;
  horasNoturnasJaConvertidas?: boolean;
}

export interface CalendarDayRange {
  dataInicio: string;
  dataFim: string;
}

export interface CalendarDaySelection {
  modo: 'dias' | 'datas' | 'avulsos';
  dataInicio?: string;
  dataFim?: string;
  intervalos?: CalendarDayRange[];
  diasAvulsos?: string[];
}

export type SubstitutionPeriod = CalendarDaySelection;

export interface SubstitutionEntry {
  competenciasEA?: string[];
  valorBrutoManual?: number;
  descontarGratEspecifica?: boolean;
  id: string;
  dias: Record<string, number>;
  periodosPorFuncao?: Record<string, SubstitutionPeriod>;
  isEA: boolean;
  excluirIR?: boolean;
  pssIsEA: boolean;
}
