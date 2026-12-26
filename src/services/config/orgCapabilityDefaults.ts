import type {
  AqSelectOption,
  SpecificGratificationOptionId,
} from '../../types/orgCapabilities';

export const DEFAULT_AQ_TITLE_OPTIONS: AqSelectOption[] = [
  { value: 0, label: 'Nenhum' },
  { value: 0.05, label: 'Graduação (5%)' },
  { value: 0.075, label: 'Especialização (7,5%)' },
  { value: 0.1, label: 'Mestrado (10%)' },
  { value: 0.125, label: 'Doutorado (12,5%)' },
];

export const DEFAULT_PJU_AQ_TRAINING_OPTIONS: AqSelectOption[] = [
  { value: 0, label: 'Nenhum' },
  { value: 0.01, label: '120h (1%)' },
  { value: 0.02, label: '240h (2%)' },
  { value: 0.03, label: '360h (3%)' },
];

export const DEFAULT_MPU_AQ_TRAINING_OPTIONS: AqSelectOption[] = [
  { value: 0, label: 'Nenhum' },
  { value: 0.025, label: '120h (2,5%)' },
  { value: 0.05, label: '240h (5%)' },
];

/** Sem múltiplos cadastrados em `power_config.aq_rules`, não há adicional a escolher. */
export const EMPTY_AQ_OPTIONS: AqSelectOption[] = [{ value: 0, label: 'Nenhum' }];

export const DEFAULT_SPECIFIC_GRATIFICATION_OPTIONS: SpecificGratificationOptionId[] = ['gae', 'gas'];

export const PJU_CAREER_LAW_URL = 'https://www.planalto.gov.br/ccivil_03/_ato2004-2006/2006/lei/l11416.htm';
export const PJU_2026_ADJUSTMENT_LAW_URL = 'https://www.planalto.gov.br/ccivil_03/_ato2023-2026/2025/lei/l15293.htm';
export const MPU_CAREER_LAW_URL = 'https://www.planalto.gov.br/ccivil_03/_ato2015-2018/2016/lei/l13316.htm';
export const MPU_2026_ADJUSTMENT_LAW_URL = 'https://www.planalto.gov.br/ccivil_03/_ato2023-2026/2026/lei/l15373.htm';
