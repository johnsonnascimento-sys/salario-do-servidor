import type {
  BirthAllowanceConfig,
  BirthAllowanceMemory,
  BirthAllowanceRuleVersion,
  FederalMinBasicSalaryReference,
} from '../../../../types/birthAllowance';
import { resolveMonth, validCompetence } from '../../../config/monthlyRule';
import type { IAgencyCalculationParams } from '../types';

const round = (value: number) => Math.round((value + Number.EPSILON) * 100) / 100;

export function resolveBirthAllowanceRule(
  config: BirthAllowanceConfig | undefined,
  competence: string
): BirthAllowanceRuleVersion | undefined {
  if (!config?.enabled) return undefined;
  return resolveMonth(config.versions, competence);
}

export function resolveFederalMinBasicSalary(
  reference: FederalMinBasicSalaryReference | undefined,
  competence: string
) {
  const version = resolveMonth(reference?.versions, competence);
  return version && typeof version.amount === 'number' && Number.isFinite(version.amount) && version.amount > 0
    ? version
    : undefined;
}

const buildEmptyMemory = (competence: string, childrenCount = 0): BirthAllowanceMemory => ({
  status: 'inactive',
  childrenCount,
  referenceAmount: 0,
  additionalChildPercent: 0,
  multiplier: 0,
  amount: 0,
  competence,
  ruleSource: '',
  referenceSource: '',
  warnings: [],
});

/**
 * Calcula o Auxílio-Natalidade de forma data-driven a partir da regra do órgão
 * e da referência global versionada do menor vencimento básico federal.
 */
export function calculateBirthAllowance(params: IAgencyCalculationParams): BirthAllowanceMemory {
  const competence = params.competencia ?? '';
  if (!params.auxilioNatalidadeAtivo) {
    return buildEmptyMemory(competence, 0);
  }

  const rawCount = params.auxilioNatalidadeQtd ?? 1;
  const childrenCount = typeof rawCount === 'number' && Number.isInteger(rawCount) && rawCount >= 1 ? rawCount : 0;
  const pending = (reason: string): BirthAllowanceMemory => ({
    ...buildEmptyMemory(competence, childrenCount),
    status: 'pending',
    reason,
  });

  if (!validCompetence(competence)) {
    return pending('Informe uma competência válida para a folha.');
  }
  if (childrenCount < 1) {
    return pending('Informe um número inteiro de nascituros igual ou maior que 1.');
  }

  const rule = resolveBirthAllowanceRule(params.agencyConfig?.birthAllowance, competence);
  if (!rule) {
    return pending('Não há uma regra de Auxílio-Natalidade confirmada e única que cubra a competência da folha.');
  }

  if (
    !Number.isFinite(rule.additionalChildPercent) ||
    rule.additionalChildPercent < 0 ||
    rule.incidences?.ir !== false ||
    rule.incidences?.pss !== false ||
    rule.incidences?.funpresp !== false ||
    rule.incidences?.ceiling !== false
  ) {
    return pending('Parâmetros ou incidências do Auxílio-Natalidade precisam de conferência na configuração.');
  }

  const reference = resolveFederalMinBasicSalary(params.agencyConfig?.federalMinBasicSalaryReference, competence);
  if (!reference) {
    return pending('Não há menor vencimento básico federal confirmado e único que cubra a competência da folha.');
  }

  const multiplier = 1 + (rule.additionalChildPercent / 100) * (childrenCount - 1);
  const amount = round(reference.amount * multiplier);
  if (!Number.isFinite(amount)) {
    return pending('O valor calculado do Auxílio-Natalidade excede o intervalo numérico permitido.');
  }

  const warnings: string[] = [
    'O valor oficial do auxílio-natalidade corresponde ao vigente na data de nascimento ou adoção (§ 1º); esta simulação utiliza a competência selecionada na folha.',
  ];
  if (params.commissionProfile) {
    warnings.push(
      'Cargo em comissão sem vínculo efetivo: nos termos do art. 17 do Ato Normativo STM nº 613/2023 (e art. 185 da Lei nº 8.112/1990), o auxílio-natalidade é devido apenas a servidor(a) titular de cargo efetivo (ativo ou aposentado). Cálculo mantido apenas para simulação.'
    );
  }

  return {
    status: 'ready',
    childrenCount,
    referenceAmount: reference.amount,
    additionalChildPercent: rule.additionalChildPercent,
    multiplier,
    amount,
    competence,
    ruleSource: rule.source,
    referenceSource: reference.source,
    warnings,
  };
}
