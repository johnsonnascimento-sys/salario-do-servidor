import type { CourtConfig } from '../../../../types';
import type {
  HousingAllowanceConfig,
  HousingAllowanceInput,
  HousingAllowanceMemory,
  HousingAllowanceRuleVersion,
} from '../../../../types/housingAllowance';
import { resolveMonth, validCompetence } from '../../../config/monthlyRule';
import type { IAgencyCalculationParams } from '../types';

const round = (value: number) => Math.round((value + Number.EPSILON) * 100) / 100;

const formatCurrencyBr = (value: number) =>
  value.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });

export function resolveHousingAllowanceRule(
  config: HousingAllowanceConfig | undefined,
  competence: string,
): HousingAllowanceRuleVersion | undefined {
  if (!config?.enabled) return undefined;
  return resolveMonth(config.versions, competence);
}

/**
 * Resolve o valor INTEGRAL (100%) do cargo em comissão na competência,
 * preservando a regra legal de que o auxílio-moradia incide sobre o valor
 * integral do cargo em comissão e nunca sobre a fração de opção (65%).
 */
export function resolveCommissionCargoIntegral(
  config: CourtConfig | undefined,
  competence: string,
  cargoCode: string,
): number | undefined {
  const normalizedCode = cargoCode.trim().toLowerCase();
  if (!normalizedCode || !validCompetence(competence)) return undefined;
  const date = `${competence}-01`;
  const versions = config?.commission?.versions ?? [];
  const matches = versions.filter(
    (version) => version.validFrom <= date && (!version.validTo || date <= version.validTo),
  );
  if (matches.length !== 1) return undefined;
  const value = matches[0].cjIntegral?.[normalizedCode];
  return typeof value === 'number' && Number.isFinite(value) && value > 0 ? value : undefined;
}

const buildEmptyMemory = (competence: string): HousingAllowanceMemory => ({
  status: 'inactive',
  competence,
  modalidade: 'hibrido',
  cargoCode: '',
  cargoEligible: false,
  cargoIntegralAmount: 0,
  rateOnCommissionCargo: 0,
  fullMonthlyCap: 0,
  effectiveMonthlyCap: 0,
  confirmedExpense: 0,
  presencialDays: 0,
  businessDays: 22,
  amount: 0,
  limitedByExpense: false,
  excessExpenseOverCap: 0,
  ruleSource: '',
  warnings: [],
});

const DEFAULT_INPUT: HousingAllowanceInput = {
  modalidade: 'hibrido',
  cargoReferencia: '',
  despesaComprovada: 0,
  diasPresenciais: 0,
  diasUteisMes: 22,
  semImovelOuAcumulacao: true,
};

/**
 * Calcula o Auxílio-Moradia (integral ou híbrido proporcional do Anexo I da
 * Portaria PGR/MPU nº 7/2025) de forma 100% data-driven.
 */
export function calculateHousingAllowance(params: IAgencyCalculationParams): HousingAllowanceMemory {
  const competence = params.competencia ?? '';
  if (!params.auxilioMoradiaAtivo) {
    return buildEmptyMemory(competence);
  }

  const input: HousingAllowanceInput = {
    ...DEFAULT_INPUT,
    ...params.auxilioMoradiaInput,
  };

  const pending = (reason: string): HousingAllowanceMemory => ({
    ...buildEmptyMemory(competence),
    status: 'pending',
    modalidade: input.modalidade,
    reason,
  });

  if (!validCompetence(competence)) {
    return pending('Informe uma competência válida para apurar o auxílio-moradia.');
  }

  const config = params.agencyConfig;
  const rule = resolveHousingAllowanceRule(config?.housingAllowance, competence);
  if (!rule) {
    return pending(
      'Não há regra de Auxílio-Moradia confirmada e única que cubra a competência da folha.',
    );
  }

  if (
    !Number.isFinite(rule.rateOnCommissionCargo) ||
    rule.rateOnCommissionCargo <= 0 ||
    rule.incidences?.ir !== false ||
    rule.incidences?.pss !== false ||
    rule.incidences?.funpresp !== false ||
    rule.incidences?.ceiling !== false
  ) {
    return pending('Parâmetros ou incidências do Auxílio-Moradia precisam de conferência na configuração.');
  }

  if (input.modalidade !== 'integral' && input.modalidade !== 'hibrido') {
    return pending('Selecione uma modalidade válida (integral ou híbrido).');
  }
  if (input.modalidade === 'hibrido' && !rule.hybridEnabled) {
    return pending('A modalidade híbrida de Auxílio-Moradia não está habilitada para este órgão.');
  }

  const rawExpense = input.despesaComprovada ?? 0;
  if (typeof rawExpense !== 'number' || !Number.isFinite(rawExpense) || rawExpense < 0) {
    return pending('Informe uma despesa comprovada de moradia ou hospedagem igual ou maior que zero.');
  }
  const confirmedExpense = round(rawExpense);

  const businessDays = input.diasUteisMes ?? rule.defaultBusinessDays ?? 22;
  const presencialDays = input.diasPresenciais ?? 0;
  if (input.modalidade === 'hibrido') {
    if (!Number.isInteger(businessDays) || businessDays < 1 || businessDays > 31) {
      return pending('Informe o número inteiro de dias úteis no mês entre 1 e 31.');
    }
    if (!Number.isInteger(presencialDays) || presencialDays < 0) {
      return pending('Informe um número inteiro de dias presenciais igual ou maior que zero.');
    }
    if (presencialDays > businessDays) {
      return pending('Os dias presenciais não podem superar os dias úteis do mês.');
    }
  }

  const cargoCode = (input.cargoReferencia?.trim() || params.funcao?.trim() || '').toLowerCase();
  const eligibleListLabel = rule.eligibleCargoCodes.map((code) => code.toUpperCase()).join(', ');
  const cargoEligible = Boolean(cargoCode) && cargoCode !== '0' && rule.eligibleCargoCodes.includes(cargoCode);

  if (!cargoEligible) {
    return {
      ...buildEmptyMemory(competence),
      status: 'ready',
      modalidade: input.modalidade,
      cargoCode,
      cargoEligible: false,
      rateOnCommissionCargo: rule.rateOnCommissionCargo,
      confirmedExpense,
      presencialDays,
      businessDays,
      ruleSource: rule.source,
      ruleSourceUrl: rule.sourceUrl,
      warnings: [
        cargoCode && cargoCode !== '0'
          ? `O cargo/função ${cargoCode.toUpperCase()} não integra o rol elegível para Auxílio-Moradia (${eligibleListLabel}).`
          : `Selecione um cargo em comissão elegível (${eligibleListLabel}) no card ou em Dados básicos para apurar o teto de 25%.`,
      ],
    };
  }

  const cargoIntegralAmount = resolveCommissionCargoIntegral(config, competence, cargoCode);
  if (cargoIntegralAmount === undefined) {
    return pending(
      `Não há valor integral cadastrado para ${cargoCode.toUpperCase()} na competência ${competence.split('-').reverse().join('/')}.`,
    );
  }

  const rawCargoCap = cargoIntegralAmount * rule.rateOnCommissionCargo;
  const fullMonthlyCap = round(
    rule.minimumGuaranteedCap && rule.minimumGuaranteedCap > 0
      ? Math.max(rawCargoCap, rule.minimumGuaranteedCap)
      : rawCargoCap,
  );
  const effectiveMonthlyCap =
    input.modalidade === 'integral'
      ? fullMonthlyCap
      : round((presencialDays * rawCargoCap) / businessDays);

  const warnings: string[] = [];
  let amount = 0;
  let limitedByExpense = false;
  let excessExpenseOverCap = 0;

  if (input.semImovelOuAcumulacao === false) {
    warnings.push(
      'Auxílio-Moradia zerado: há impedimento legal quando o servidor ou cônjuge/companheiro possui imóvel próprio/funcional na localidade ou já percebe o benefício (Lei nº 8.112/1990, art. 60-B).',
    );
  } else if (confirmedExpense <= 0) {
    warnings.push(
      'Informe o valor comprovado com aluguel ou nota fiscal de hospedagem para calcular o ressarcimento devido.',
    );
  } else {
    amount = round(Math.min(confirmedExpense, effectiveMonthlyCap));
    limitedByExpense = confirmedExpense < effectiveMonthlyCap;
    excessExpenseOverCap = round(Math.max(0, confirmedExpense - effectiveMonthlyCap));
    if (excessExpenseOverCap > 0) {
      warnings.push(
        `Despesa comprovada (${formatCurrencyBr(confirmedExpense)}) excede o teto aplicável (${formatCurrencyBr(effectiveMonthlyCap)}) em ${formatCurrencyBr(excessExpenseOverCap)}.`,
      );
    }
  }

  if (rule.nonAccumulationNotice) {
    warnings.push(rule.nonAccumulationNotice);
  }
  if (input.modalidade === 'hibrido' && rule.documentationNotice) {
    warnings.push(rule.documentationNotice);
  }

  return {
    status: 'ready',
    competence,
    modalidade: input.modalidade,
    cargoCode,
    cargoEligible: true,
    cargoIntegralAmount,
    rateOnCommissionCargo: rule.rateOnCommissionCargo,
    fullMonthlyCap,
    effectiveMonthlyCap,
    confirmedExpense,
    presencialDays,
    businessDays,
    amount,
    limitedByExpense,
    excessExpenseOverCap,
    ruleSource: rule.source,
    ruleSourceUrl: rule.sourceUrl,
    warnings,
  };
}
