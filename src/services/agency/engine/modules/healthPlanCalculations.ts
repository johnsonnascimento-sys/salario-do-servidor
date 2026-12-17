import type { CourtConfig } from '../../../../types';
import type {
  HealthPlanAgeBandId,
  HealthPlanBandBreakdownItem,
  HealthPlanConfig,
  HealthPlanInput,
  HealthPlanMemory,
  HealthPlanRuleVersion,
} from '../../../../types/healthPlan';
import { resolveMonth, validCompetence } from '../../../config/monthlyRule';
import type { IAgencyCalculationParams } from '../types';
import { calculateSecondaryGratification } from '../remunerationModel';
import { getPeriodData, resolveSecondaryGratificationForParams } from './baseCalculations';

const round = (value: number) => Math.round((value + Number.EPSILON) * 100) / 100;

const formatCurrencyBr = (value: number) =>
  value.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });

export function resolveHealthPlanRule(
  config: HealthPlanConfig | undefined,
  competence: string,
): HealthPlanRuleVersion | undefined {
  if (!config?.enabled) return undefined;
  return resolveMonth(config.versions, competence);
}

export function resolveHealthPlanMonthlyCap(
  rule: HealthPlanRuleVersion,
  config: CourtConfig | undefined,
  periodo: number,
  params?: IAgencyCalculationParams,
): { referenceSalaryAmount: number; capAmount: number } | undefined {
  if (!config) return undefined;
  const capRule = rule.monthlyPayrollCap;
  if (
    !capRule ||
    !Number.isFinite(capRule.rate) ||
    capRule.rate <= 0 ||
    !capRule.referenceCargo ||
    !capRule.referencePadrao
  ) {
    return undefined;
  }

  const periodData = getPeriodData(periodo, config);
  const basic = periodData.salario[capRule.referenceCargo]?.[capRule.referencePadrao];
  if (typeof basic !== 'number' || !Number.isFinite(basic) || basic <= 0) {
    return undefined;
  }

  const secondary = capRule.includeActivityGratification
    ? (params
        ? resolveSecondaryGratificationForParams(
            {
              ...params,
              cargo: capRule.referenceCargo,
              padrao: capRule.referencePadrao,
            },
            basic,
            config,
          )
        : calculateSecondaryGratification(
            {
              cargo: capRule.referenceCargo,
              padrao: capRule.referencePadrao,
            },
            basic,
            config,
          )
      ).amount
    : 0;

  const referenceSalaryAmount = round(basic + secondary);
  const capAmount = round(referenceSalaryAmount * capRule.rate);
  return { referenceSalaryAmount, capAmount };
}

const buildEmptyMemory = (
  planName: string,
  competence: string,
): HealthPlanMemory => ({
  status: 'inactive',
  planName,
  competence,
  titularAmount: 0,
  dependentsCount: 0,
  dependentsAmount: 0,
  specialCount: 0,
  specialAmount: 0,
  guarantorFundAmount: 0,
  coparticipationAmount: 0,
  totalGrossCharges: 0,
  monthlyPayrollCap: 0,
  monthlyPayrollCapLabel: '',
  referenceSalaryAmount: 0,
  capApplied: false,
  payrollDiscount: 0,
  excessOverCap: 0,
  coparticipationBimonthlyLimitGeneral: 0,
  coparticipationBimonthlyLimitSpecial: 0,
  items: [],
  ruleSource: '',
  warnings: [],
});

const DEFAULT_INPUT: HealthPlanInput = {
  incluirTitular: true,
  faixaTitular: '34_38',
  dependentesPorFaixa: {},
  especiaisPorFaixa: {},
  coparticipacaoMensal: 0,
  aplicarTetoFolha: true,
};

/**
 * Calcula a mensalidade e coparticipação do plano de saúde (ex.: Plan-Assiste MPU)
 * de forma data-driven a partir da tabela etária, Fundo Garantidor e teto em folha.
 */
export function calculateHealthPlan(params: IAgencyCalculationParams): HealthPlanMemory {
  const config = params.agencyConfig;
  const planName = config?.healthPlan?.planName?.trim() || 'Plano de Saúde';
  const competence = params.competencia ?? '';

  if (!params.planoSaudeAtivo) {
    return buildEmptyMemory(planName, competence);
  }

  const pending = (reason: string): HealthPlanMemory => ({
    ...buildEmptyMemory(planName, competence),
    status: 'pending',
    reason,
  });

  if (!validCompetence(competence)) {
    return pending('Informe uma competência válida para apurar o plano de saúde.');
  }

  const rule = resolveHealthPlanRule(config?.healthPlan, competence);
  if (!rule) {
    return pending(
      `Não há tabela do ${planName} confirmada para a competência ${competence.split('-').reverse().join('/')} (vigência configurada a partir de 04/2026).`,
    );
  }

  if (!Array.isArray(rule.ageBands) || rule.ageBands.length === 0) {
    return pending('A tabela de faixas etárias do plano de saúde não está configurada.');
  }

  const input: HealthPlanInput = {
    ...DEFAULT_INPUT,
    ...params.planoSaudeInput,
    dependentesPorFaixa: params.planoSaudeInput?.dependentesPorFaixa ?? {},
    especiaisPorFaixa: params.planoSaudeInput?.especiaisPorFaixa ?? {},
  };

  const bandsById = new Map(rule.ageBands.map((band) => [band.id, band]));
  if (input.incluirTitular && !bandsById.has(input.faixaTitular)) {
    return pending('Selecione uma faixa etária válida para o titular.');
  }

  const rawCopart = input.coparticipacaoMensal ?? 0;
  if (typeof rawCopart !== 'number' || !Number.isFinite(rawCopart) || rawCopart < 0) {
    return pending('Informe um valor de coparticipação igual ou maior que zero.');
  }
  const coparticipationAmount = round(rawCopart);

  const items: HealthPlanBandBreakdownItem[] = [];
  let titularAmount = 0;
  let guarantorFundAmount = 0;
  if (input.incluirTitular) {
    const holderBand = bandsById.get(input.faixaTitular)!;
    titularAmount = round(holderBand.holderAndDependent);
    guarantorFundAmount = round(Math.max(0, rule.guarantorFundMonthly));
    items.push({
      bandId: holderBand.id,
      label: holderBand.label,
      role: 'titular',
      quantity: 1,
      unitAmount: titularAmount,
      subtotal: titularAmount,
    });
  }

  let dependentsCount = 0;
  let dependentsAmount = 0;
  let specialCount = 0;
  let specialAmount = 0;

  for (const band of rule.ageBands) {
    const depQtyRaw = input.dependentesPorFaixa[band.id] ?? 0;
    if (typeof depQtyRaw !== 'number' || !Number.isInteger(depQtyRaw) || depQtyRaw < 0) {
      return pending(`Quantidade inválida de dependentes na faixa ${band.label}.`);
    }
    if (depQtyRaw > 0) {
      const subtotal = round(depQtyRaw * band.holderAndDependent);
      dependentsCount += depQtyRaw;
      dependentsAmount = round(dependentsAmount + subtotal);
      items.push({
        bandId: band.id,
        label: band.label,
        role: 'dependente',
        quantity: depQtyRaw,
        unitAmount: band.holderAndDependent,
        subtotal,
      });
    }

    const specQtyRaw = input.especiaisPorFaixa[band.id] ?? 0;
    if (typeof specQtyRaw !== 'number' || !Number.isInteger(specQtyRaw) || specQtyRaw < 0) {
      return pending(`Quantidade inválida de beneficiários especiais na faixa ${band.label}.`);
    }
    if (specQtyRaw > 0) {
      const subtotal = round(specQtyRaw * band.specialBeneficiary);
      specialCount += specQtyRaw;
      specialAmount = round(specialAmount + subtotal);
      items.push({
        bandId: band.id,
        label: band.label,
        role: 'especial',
        quantity: specQtyRaw,
        unitAmount: band.specialBeneficiary,
        subtotal,
      });
    }
  }

  const capResolution = resolveHealthPlanMonthlyCap(rule, config, params.periodo, params);
  if (!capResolution) {
    return pending('Não foi possível resolver o teto mensal de desconto em folha para a competência.');
  }

  const totalGrossCharges = round(
    titularAmount + dependentsAmount + specialAmount + guarantorFundAmount + coparticipationAmount,
  );
  const monthlyPayrollCap = capResolution.capAmount;
  const applyCap = input.aplicarTetoFolha !== false;
  const capApplied = applyCap && monthlyPayrollCap > 0 && totalGrossCharges > monthlyPayrollCap;
  const payrollDiscount = capApplied ? monthlyPayrollCap : totalGrossCharges;
  const excessOverCap = capApplied ? round(totalGrossCharges - monthlyPayrollCap) : 0;

  const warnings: string[] = [];
  if (capApplied) {
    warnings.push(
      `Desconto limitado ao teto mensal em folha de ${formatCurrencyBr(monthlyPayrollCap)} (${rule.monthlyPayrollCap.label}). Excedente de ${formatCurrencyBr(excessOverCap)} fica fora da retenção deste mês (saldo para cobrança/parcelamento posterior conforme regulamento).`,
    );
  }
  if (rule.coparticipationLimitsEffectiveFrom && `${competence}-01` < rule.coparticipationLimitsEffectiveFrom) {
    warnings.push(
      `Os limites individuais bimestrais de coparticipação (${formatCurrencyBr(rule.coparticipationBimonthlyLimitGeneral)} geral e ${formatCurrencyBr(rule.coparticipationBimonthlyLimitSpecial)} beneficiários especificados) passam a vigorar em maio/2026.`,
    );
  } else if (coparticipationAmount > 0) {
    const applicableBimonthlyLimit =
      specialCount > 0 ? rule.coparticipationBimonthlyLimitSpecial : rule.coparticipationBimonthlyLimitGeneral;
    if (coparticipationAmount > applicableBimonthlyLimit) {
      warnings.push(
        `A coparticipação informada (${formatCurrencyBr(coparticipationAmount)}) supera o limite individual bimestral de referência (${formatCurrencyBr(applicableBimonthlyLimit)}). Confira o parcelamento/isenção no extrato do programa.`,
      );
    }
  }
  warnings.push(
    'O desconto de plano de saúde em folha reduz apenas o valor líquido a receber e não deduz a base mensal de IRRF, PSS, INSS nem Funpresp.',
  );

  return {
    status: 'ready',
    planName,
    competence,
    titularAmount,
    dependentsCount,
    dependentsAmount,
    specialCount,
    specialAmount,
    guarantorFundAmount,
    coparticipationAmount,
    totalGrossCharges,
    monthlyPayrollCap,
    monthlyPayrollCapLabel: rule.monthlyPayrollCap.label,
    referenceSalaryAmount: capResolution.referenceSalaryAmount,
    capApplied,
    payrollDiscount,
    excessOverCap,
    coparticipationBimonthlyLimitGeneral: rule.coparticipationBimonthlyLimitGeneral,
    coparticipationBimonthlyLimitSpecial: rule.coparticipationBimonthlyLimitSpecial,
    coparticipationLimitsEffectiveFrom: rule.coparticipationLimitsEffectiveFrom,
    items,
    ruleSource: rule.source,
    ruleSourceUrl: rule.sourceUrl,
    warnings,
  };
}

export const sumHealthPlanBandCount = (map: Partial<Record<HealthPlanAgeBandId, number>> | undefined): number =>
  Object.values(map ?? {}).reduce((sum, qty) => sum + (Number.isInteger(qty) && (qty ?? 0) > 0 ? (qty ?? 0) : 0), 0);
