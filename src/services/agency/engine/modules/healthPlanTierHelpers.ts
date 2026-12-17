import type {
  HealthPlanAgeBandId,
  HealthPlanBandBreakdownItem,
  HealthPlanHolderGroupRule,
  HealthPlanInput,
  HealthPlanRuleVersion,
} from '../../../../types/healthPlan';
import type { IAgencyCalculationParams } from '../types';

const round = (value: number) => Math.round((value + Number.EPSILON) * 100) / 100;

export const formatCompetenceBr = (value: string | undefined): string => {
  if (!value) return '';
  const parts = value.slice(0, 7).split('-');
  return parts.length === 2 ? `${parts[1]}/${parts[0]}` : value;
};

const getCommissionKind = (funcao: string | undefined): 'cj' | 'fc' | undefined => {
  const normalized = (funcao ?? '').trim().toLowerCase();
  if (!normalized || normalized === '0') return undefined;
  if (normalized.startsWith('cj')) return 'cj';
  if (normalized.startsWith('fc')) return 'fc';
  return undefined;
};

/**
 * Resolve o grupo de contribuição do titular e eventual grupo G2 aplicável a militar com FC/CJ.
 */
export function resolveHealthPlanHolderGroup(
  rule: HealthPlanRuleVersion | undefined,
  input: Pick<HealthPlanInput, 'grupoTitular'>,
  params: Pick<IAgencyCalculationParams, 'cargo' | 'funcao' | 'commissionProfile'>,
): {
  group?: HealthPlanHolderGroupRule;
  inferred: boolean;
  militaryCommissionGroup?: HealthPlanHolderGroupRule;
} {
  const groups = rule?.holderGroups;
  if (!groups?.length) return { inferred: false };

  let group: HealthPlanHolderGroupRule | undefined;
  let inferred = false;
  const explicitId = input.grupoTitular?.trim();
  if (explicitId && explicitId !== 'auto') {
    group = groups.find((item) => item.id === explicitId);
  } else {
    inferred = true;
    const commKind = getCommissionKind(params.funcao);
    if (params.commissionProfile) {
      if (commKind) {
        group = groups.find((item) => item.matchCommissionKind?.includes(commKind));
      }
    } else {
      const cargo = (params.cargo ?? '').trim().toLowerCase();
      group = groups.find((item) => item.matchCargo?.includes(cargo));
    }
  }

  let militaryCommissionGroup: HealthPlanHolderGroupRule | undefined;
  if (group?.isMilitary) {
    const commKind = getCommissionKind(params.funcao);
    if (commKind) {
      militaryCommissionGroup = groups.find((item) => item.matchCommissionKind?.includes(commKind));
    }
  }

  return { group, inferred, militaryCommissionGroup };
}

/**
 * Retorna a mensalidade do titular/dependente direto aplicando a regra de maior valor para militar com FC/CJ.
 */
export function getHealthPlanHolderRate(
  group: HealthPlanHolderGroupRule,
  tierId: string,
  bandId: HealthPlanAgeBandId,
  militaryCommissionGroup?: HealthPlanHolderGroupRule,
): { rate: number | undefined; appliedCommissionOverride: boolean } {
  const baseRate = group.ratesByTier?.[tierId]?.[bandId];
  const commRate = militaryCommissionGroup?.ratesByTier?.[tierId]?.[bandId];
  if (commRate !== undefined && (baseRate === undefined || commRate > baseRate)) {
    return { rate: commRate, appliedCommissionOverride: true };
  }
  return { rate: baseRate, appliedCommissionOverride: false };
}

export interface TieredPlanChargesResult {
  items: HealthPlanBandBreakdownItem[];
  titularAmount: number;
  dependentsCount: number;
  dependentsAmount: number;
  indirectDependentsCount: number;
  indirectDependentsAmount: number;
  specialCount: number;
  specialAmount: number;
  holderGroupId: string;
  holderGroupLabel: string;
  holderTierId: string;
  holderTierLabel: string;
  militaryOverrideApplied: boolean;
}

/**
 * Apura mensalidades por modalidade (Plano Básico / Superior) e grupo de contribuição (G1, G2, G3, G4).
 */
export function computeTieredPlanCharges(
  rule: HealthPlanRuleVersion,
  input: HealthPlanInput,
  params: IAgencyCalculationParams,
  planName: string,
  competence: string,
): TieredPlanChargesResult | { error: string } {
  const tiers = rule.planTiers!;
  const { group: holderGroup, militaryCommissionGroup } = resolveHealthPlanHolderGroup(rule, input, params);
  if (!holderGroup) {
    return { error: `Selecione o grupo de contribuição do titular no ${planName}.` };
  }
  const holderTier = tiers.find((t) => t.id === input.planoTitular) ?? tiers[0];
  const items: HealthPlanBandBreakdownItem[] = [];
  let titularAmount = 0;
  let dependentsCount = 0;
  let dependentsAmount = 0;
  let indirectDependentsCount = 0;
  let indirectDependentsAmount = 0;
  let specialCount = 0;
  let specialAmount = 0;
  let militaryOverrideApplied = false;

  if (input.incluirTitular) {
    const holderBand = rule.ageBands.find((b) => b.id === input.faixaTitular)!;
    const { rate, appliedCommissionOverride } = getHealthPlanHolderRate(
      holderGroup,
      holderTier.id,
      holderBand.id,
      militaryCommissionGroup,
    );
    if (rate === undefined) {
      return { error: `Tabela não configurada para ${holderGroup.label} (${holderTier.label}, ${holderBand.label}).` };
    }
    if (appliedCommissionOverride) militaryOverrideApplied = true;
    titularAmount = round(rate);
    items.push({
      bandId: holderBand.id,
      label: holderBand.label,
      role: 'titular',
      quantity: 1,
      unitAmount: titularAmount,
      subtotal: titularAmount,
      tierId: holderTier.id,
      tierLabel: holderTier.label,
      groupLabel: holderGroup.label,
    });
  }

  const hasExplicitDepByTier = Object.keys(input.dependentesPorPlanoEFaixa ?? {}).length > 0;
  const hasExplicitSpecByTier = Object.keys(input.especiaisPorPlanoEFaixa ?? {}).length > 0;

  for (let tierIdx = 0; tierIdx < tiers.length; tierIdx++) {
    const tier = tiers[tierIdx];
    const depMap = hasExplicitDepByTier
      ? (input.dependentesPorPlanoEFaixa?.[tier.id] ?? {})
      : (tierIdx === 0 ? input.dependentesPorFaixa : {});
    const indMap = input.dependentesIndiretosPorPlanoEFaixa?.[tier.id] ?? {};
    const specMap = hasExplicitSpecByTier
      ? (input.especiaisPorPlanoEFaixa?.[tier.id] ?? {})
      : (tierIdx === 0 ? input.especiaisPorFaixa : {});

    for (const band of rule.ageBands) {
      const depQty = depMap[band.id] ?? 0;
      if (typeof depQty !== 'number' || !Number.isInteger(depQty) || depQty < 0) {
        return { error: `Quantidade inválida de dependentes na faixa ${band.label}.` };
      }
      if (depQty > 0) {
        const { rate, appliedCommissionOverride } = getHealthPlanHolderRate(
          holderGroup,
          tier.id,
          band.id,
          militaryCommissionGroup,
        );
        if (rate === undefined) {
          return { error: `Tabela não configurada para dependente direto (${holderGroup.label}, ${tier.label}, ${band.label}).` };
        }
        if (appliedCommissionOverride) militaryOverrideApplied = true;
        const subtotal = round(depQty * rate);
        dependentsCount += depQty;
        dependentsAmount = round(dependentsAmount + subtotal);
        items.push({
          bandId: band.id,
          label: band.label,
          role: 'dependente',
          quantity: depQty,
          unitAmount: rate,
          subtotal,
          tierId: tier.id,
          tierLabel: tier.label,
          groupLabel: holderGroup.label,
        });
      }

      const indQty = indMap[band.id] ?? 0;
      if (typeof indQty !== 'number' || !Number.isInteger(indQty) || indQty < 0) {
        return { error: `Quantidade inválida de dependentes indiretos na faixa ${band.label}.` };
      }
      if (indQty > 0) {
        const indRate = rule.indirectDependentRatesByTier?.[tier.id]?.[band.id];
        if (indRate === undefined) {
          return { error: `Faixa ${band.label} não disponível para dependente indireto em ${tier.label}.` };
        }
        const subtotal = round(indQty * indRate);
        indirectDependentsCount += indQty;
        indirectDependentsAmount = round(indirectDependentsAmount + subtotal);
        items.push({
          bandId: band.id,
          label: band.label,
          role: 'indireto',
          quantity: indQty,
          unitAmount: indRate,
          subtotal,
          tierId: tier.id,
          tierLabel: tier.label,
        });
      }

      const specQty = specMap[band.id] ?? 0;
      if (typeof specQty !== 'number' || !Number.isInteger(specQty) || specQty < 0) {
        return { error: `Quantidade inválida de dependentes especiais na faixa ${band.label}.` };
      }
      if (specQty > 0) {
        const specRate = rule.specialDependentRatesByTier?.[tier.id]?.[band.id];
        if (specRate === undefined) {
          return {
            error: `A faixa etária ${band.label} não é elegível para Dependente Especial em ${tier.label} na competência ${formatCompetenceBr(competence)}.`,
          };
        }
        const subtotal = round(specQty * specRate);
        specialCount += specQty;
        specialAmount = round(specialAmount + subtotal);
        items.push({
          bandId: band.id,
          label: band.label,
          role: 'especial',
          quantity: specQty,
          unitAmount: specRate,
          subtotal,
          tierId: tier.id,
          tierLabel: tier.label,
        });
      }
    }
  }

  return {
    items,
    titularAmount,
    dependentsCount,
    dependentsAmount,
    indirectDependentsCount,
    indirectDependentsAmount,
    specialCount,
    specialAmount,
    holderGroupId: holderGroup.id,
    holderGroupLabel: holderGroup.label,
    holderTierId: holderTier.id,
    holderTierLabel: holderTier.label,
    militaryOverrideApplied,
  };
}
