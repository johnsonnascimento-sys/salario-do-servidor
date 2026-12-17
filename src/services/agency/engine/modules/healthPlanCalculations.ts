import type {
  HealthPlanAgeBandId,
  HealthPlanBandBreakdownItem,
  HealthPlanConfig,
  HealthPlanInput,
  HealthPlanMemory,
  HealthPlanNetBaseComponents,
  HealthPlanRuleVersion,
} from '../../../../types/healthPlan';
import { resolveMonth, validCompetence } from '../../../config/monthlyRule';
import type { IAgencyCalculationParams } from '../types';
import { DEFAULT_HEALTH_PLAN_INPUT } from '../../../../utils/healthAndHousingState';
import { computeHealthPlanNetBase } from './healthPlanNetBase';
import {
  computeTieredPlanCharges,
  formatCompetenceBr,
  getHealthPlanHolderRate,
  resolveHealthPlanHolderGroup,
} from './healthPlanTierHelpers';

export { getHealthPlanHolderRate, resolveHealthPlanHolderGroup };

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

const isAmount = (value: unknown): value is number =>
  typeof value === 'number' && Number.isFinite(value) && value >= 0;

function calculateBimonthlyReduction(
  entries: HealthPlanInput['coparticipacaoPorBeneficiario'],
  rule: HealthPlanRuleVersion,
  payrollMonth: string,
): { billed: number; reduction: number } | { error: string } {
  let billed = 0;
  let reduction = 0;
  for (const entry of entries ?? []) {
    const { mesAtendimento, limiteEspecial, valorSujeitoAoLimite, valorForaDoLimite, acumuladoBimestre } = entry;
    if (!validCompetence(mesAtendimento) || mesAtendimento >= payrollMonth) {
      return { error: 'Informe um mês de atendimento anterior ao desconto em folha para cada beneficiário.' };
    }
    if (![valorSujeitoAoLimite, valorForaDoLimite, acumuladoBimestre].every(isAmount)) {
      return { error: 'Informe valores iguais ou maiores que zero para cada beneficiário.' };
    }
    billed += valorSujeitoAoLimite + valorForaDoLimite;
    if (valorSujeitoAoLimite === 0) continue;
    const limits = resolveMonth(rule.coparticipationBimonthlyLimits, mesAtendimento);
    if (!limits) {
      return { error: 'O limite individual do bimestre do atendimento ainda não está cadastrado. Use o valor apurado no extrato do programa.' };
    }
    const available = Math.max(0, (limiteEspecial ? limits.specified : limits.general) - acumuladoBimestre);
    reduction += Math.max(0, valorSujeitoAoLimite - available);
  }
  return { billed: round(billed), reduction: round(reduction) };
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

/**
 * Calcula a mensalidade e coparticipação do plano de saúde (ex.: Plan-Assiste MPU)
 * de forma data-driven a partir da tabela etária, Fundo Garantidor e teto em folha.
 */
export function calculateHealthPlan(
  params: IAgencyCalculationParams,
  netBaseComponents?: HealthPlanNetBaseComponents,
): HealthPlanMemory {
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
    const earliestValidFrom = (config?.healthPlan?.versions ?? [])
      .map((v) => v.valid_from)
      .filter(Boolean)
      .sort()[0];
    const fromLabel = earliestValidFrom ? ` (vigência configurada a partir de ${formatCompetenceBr(earliestValidFrom)})` : '';
    return pending(
      `Não há tabela do ${planName} confirmada para a competência ${competence.split('-').reverse().join('/')}${fromLabel}.`,
    );
  }

  if (!Array.isArray(rule.ageBands) || rule.ageBands.length === 0) {
    return pending('A tabela de faixas etárias do plano de saúde não está configurada.');
  }

  const input: HealthPlanInput = {
    ...DEFAULT_HEALTH_PLAN_INPUT,
    ...params.planoSaudeInput,
    dependentesPorFaixa: params.planoSaudeInput?.dependentesPorFaixa ?? {},
    especiaisPorFaixa: params.planoSaudeInput?.especiaisPorFaixa ?? {},
  };

  const bandsById = new Map(rule.ageBands.map((band) => [band.id, band]));
  if (input.incluirTitular && !bandsById.has(input.faixaTitular)) {
    return pending('Selecione uma faixa etária válida para o titular.');
  }

  const usesStatement = input.modoCoparticipacao === 'extrato';
  const rawCopart = usesStatement ? input.descontoCoparticipacaoExtrato : input.coparticipacaoMensal;
  if (typeof rawCopart !== 'number' || !Number.isFinite(rawCopart) || rawCopart < 0) {
    return pending(usesStatement
      ? 'Informe o desconto em folha apurado no extrato, inclusive quando for zero.'
      : 'Informe um valor de coparticipação igual ou maior que zero.');
  }
  const hasBimonthlyLimits = Array.isArray(rule.coparticipationBimonthlyLimits) && rule.coparticipationBimonthlyLimits.length > 0;
  const limits = usesStatement || !hasBimonthlyLimits ? { billed: 0, reduction: 0 }
    : calculateBimonthlyReduction(input.coparticipacaoPorBeneficiario, rule, competence);
  if ('error' in limits) return pending(limits.error);
  const coparticipationAmount = round(rawCopart + limits.billed - limits.reduction);

  const items: HealthPlanBandBreakdownItem[] = [];
  let titularAmount = 0;
  let dependentsCount = 0;
  let dependentsAmount = 0;
  let indirectDependentsCount = 0;
  let indirectDependentsAmount = 0;
  let specialCount = 0;
  let specialAmount = 0;
  let holderGroupId: string | undefined;
  let holderGroupLabel: string | undefined;
  let holderTierId: string | undefined;
  let holderTierLabel: string | undefined;
  let militaryOverrideApplied = false;

  const isTieredPlan = Boolean(rule.planTiers?.length && rule.holderGroups?.length);
  if (isTieredPlan) {
    const tiered = computeTieredPlanCharges(rule, input, params, planName, competence);
    if ('error' in tiered) return pending(tiered.error);
    items.push(...tiered.items);
    titularAmount = tiered.titularAmount;
    dependentsCount = tiered.dependentsCount;
    dependentsAmount = tiered.dependentsAmount;
    indirectDependentsCount = tiered.indirectDependentsCount;
    indirectDependentsAmount = tiered.indirectDependentsAmount;
    specialCount = tiered.specialCount;
    specialAmount = tiered.specialAmount;
    holderGroupId = tiered.holderGroupId;
    holderGroupLabel = tiered.holderGroupLabel;
    holderTierId = tiered.holderTierId;
    holderTierLabel = tiered.holderTierLabel;
    militaryOverrideApplied = tiered.militaryOverrideApplied;
  } else {
    if (input.incluirTitular) {
      const holderBand = bandsById.get(input.faixaTitular)!;
      titularAmount = round(holderBand.holderAndDependent);
      items.push({
        bandId: holderBand.id,
        label: holderBand.label,
        role: 'titular',
        quantity: 1,
        unitAmount: titularAmount,
        subtotal: titularAmount,
      });
    }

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
  }

  const guarantorFundMode = rule.guarantorFundMode ?? 'per_holder';
  const guarantorFundLabel = rule.guarantorFundLabel?.trim() || 'Fundo Garantidor de Cobertura';
  const totalBeneficiaries = (input.incluirTitular ? 1 : 0) + dependentsCount + indirectDependentsCount + specialCount;
  const guarantorFundBeneficiariesCount =
    guarantorFundMode === 'per_beneficiary' ? totalBeneficiaries : (input.incluirTitular ? 1 : 0);
  const guarantorFundAmount = round(Math.max(0, rule.guarantorFundMonthly) * guarantorFundBeneficiariesCount);

  const capRule = rule.monthlyPayrollCap;
  const manualBase = input.remuneracaoLiquidaTitular;
  const hasManualBase = isAmount(manualBase);
  const needsCap = !usesStatement && coparticipationAmount > 0;
  if (needsCap && (!capRule || capRule.basis !== 'holder_net_pay' ||
    !isAmount(capRule.rate) || capRule.rate <= 0 || capRule.rate > 1)) {
    return pending('A regra de consignação da coparticipação sobre a remuneração líquida do titular ainda não está configurada.');
  }

  let referenceSalaryAmount = 0;
  let netBaseSource: 'calculated' | 'manual' | undefined;
  let netBaseGross: number | undefined;
  let netBaseDeductions: number | undefined;

  if (hasManualBase) {
    referenceSalaryAmount = round(manualBase);
    netBaseSource = 'manual';
  } else if (netBaseComponents) {
    const externalPaidAtOrigin =
      params.commissionProfile?.kind === 'external' && params.commissionProfile.payment === 'origin';
    const hasCustomOriginAmount = (input.composicaoRemuneracaoLiquida?.outrasParcelas ?? 0) > 0;
    if (needsCap && externalPaidAtOrigin && !hasCustomOriginAmount) {
      return pending(
        'Para vínculo externo pago no órgão de origem, informe a remuneração líquida do titular em Personalizar cálculo ou o desconto apurado no extrato.',
      );
    }
    const computed = computeHealthPlanNetBase(
      netBaseComponents,
      input.composicaoRemuneracaoLiquida,
      params.rubricasExtras,
    );
    referenceSalaryAmount = computed.net;
    netBaseGross = computed.gross;
    netBaseDeductions = computed.deductions;
    netBaseSource = 'calculated';
  } else if (needsCap) {
    return pending(`Informe a remuneração líquida do titular usada pelo ${planName} ou o desconto mensal apurado no extrato.`);
  }

  const contributions = round(
    titularAmount + dependentsAmount + indirectDependentsAmount + specialAmount + guarantorFundAmount,
  );
  const totalGrossCharges = round(contributions + coparticipationAmount);
  const monthlyPayrollCap = needsCap ? round(referenceSalaryAmount * capRule.rate) : 0;
  const coparticipationInPayroll = needsCap ? Math.min(coparticipationAmount, monthlyPayrollCap) : coparticipationAmount;
  const excessOverCap = round(coparticipationAmount - coparticipationInPayroll);
  const capApplied = excessOverCap > 0;
  const payrollDiscount = round(contributions + coparticipationInPayroll);

  const warnings: string[] = [];
  if (militaryOverrideApplied) {
    warnings.push(
      'Militar com FC/CJ: aplicada a tabela de maior valor entre o grupo militar e o grupo G2 (Ato Deliberativo nº 153/2026, art. 2º, § 1º).',
    );
  }
  if (limits.reduction > 0) {
    warnings.push(`Redução de ${formatCurrencyBr(limits.reduction)} pelos limites individuais do bimestre de atendimento.`);
  }
  if (capApplied) {
    warnings.push(`Coparticipação em folha limitada a ${formatCurrencyBr(monthlyPayrollCap)}. Saldo de ${formatCurrencyBr(excessOverCap)} para os meses seguintes.`);
  }
  if (rule.coparticipationRateNote && coparticipationAmount > 0) {
    warnings.push(rule.coparticipationRateNote);
  }
  warnings.push(
    'O desconto de plano de saúde em folha reduz apenas o valor líquido a receber e não deduz a base mensal de IRRF, PSS, INSS nem Funpresp.',
  );

  return {
    status: 'ready',
    planName,
    competence,
    ...(holderGroupId ? { holderGroupId } : {}),
    ...(holderGroupLabel ? { holderGroupLabel } : {}),
    ...(holderTierId ? { holderTierId } : {}),
    ...(holderTierLabel ? { holderTierLabel } : {}),
    titularAmount,
    dependentsCount,
    dependentsAmount,
    ...(indirectDependentsCount > 0 ? { indirectDependentsCount, indirectDependentsAmount } : {}),
    specialCount,
    specialAmount,
    guarantorFundAmount,
    guarantorFundLabel,
    guarantorFundBeneficiariesCount,
    coparticipationAmount,
    totalGrossCharges,
    monthlyPayrollCap,
    monthlyPayrollCapLabel: needsCap ? capRule.label : '',
    referenceSalaryAmount: !usesStatement && netBaseSource ? referenceSalaryAmount : 0,
    ...(netBaseSource ? { netBaseSource } : {}),
    ...(netBaseGross !== undefined ? { netBaseGross } : {}),
    ...(netBaseDeductions !== undefined ? { netBaseDeductions } : {}),
    ...(netBaseComponents ? { netBaseComponents } : {}),
    capApplied,
    payrollDiscount,
    excessOverCap,
    bimonthlyReduction: limits.reduction,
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
