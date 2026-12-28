import { CourtConfig } from '../../../../types';

const requireAgencyConfig = (config?: CourtConfig): CourtConfig => {
  if (!config) {
    throw new Error('agencyConfig is required for JMU calculations.');
  }
  return config;
};

export const getPayrollRules = (config?: CourtConfig) => {
  const agencyConfig = requireAgencyConfig(config);
  const rules = agencyConfig.payrollRules;
  if (!rules) {
    throw new Error('payrollRules is required in agencyConfig.');
  }
  return rules;
};

export const getNoFunctionCode = (config?: CourtConfig) => {
  const agencyConfig = requireAgencyConfig(config);
  const noFunctionCode = agencyConfig.careerCatalog?.noFunctionCode;
  if (!noFunctionCode) {
    throw new Error('careerCatalog.noFunctionCode is required in agencyConfig.');
  }
  return noFunctionCode;
};

export const isNoFunction = (funcao: string, config?: CourtConfig) => {
  return funcao === getNoFunctionCode(config);
};

/** Fatores da hora extra cadastrados em `payroll_rules.overtime_multipliers`. */
export const getOvertimeMultipliers = (config?: CourtConfig) => {
  const multipliers = config?.payrollRules?.overtimeMultipliers;
  if (!multipliers || !(multipliers.he50 > 0) || !(multipliers.he100 > 0)) {
    throw new Error('Hora extra pendente: os acréscimos de 50% e 100% não estão cadastrados para este órgão.');
  }
  return multipliers;
};
