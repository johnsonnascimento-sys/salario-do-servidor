import React, { useState } from 'react';
import type {
  HealthPlanAgeBandId,
  HealthPlanHolderGroupRule,
  HealthPlanInput,
  HealthPlanRuleVersion,
} from '../../../types/healthPlan';
import {
  getHealthPlanHolderRate,
  sumHealthPlanBandCount,
} from '../../../services/agency/engine/modules/healthPlanCalculations';
import { formatCurrency } from '../../../utils/calculations';

interface Props {
  rule: HealthPlanRuleVersion;
  input: HealthPlanInput;
  holderGroup?: HealthPlanHolderGroupRule;
  militaryCommissionGroup?: HealthPlanHolderGroupRule;
  patchInput: (patch: Partial<HealthPlanInput>) => void;
}

const stepBtnClass =
  'h-11 w-11 shrink-0 rounded-lg border border-neutral-300 font-semibold focus-visible:outline focus-visible:outline-2 disabled:opacity-40 dark:border-neutral-700';

const adjustFlatBandCount = (
  currentMap: Partial<Record<HealthPlanAgeBandId, number>>,
  bandId: HealthPlanAgeBandId,
  delta: number,
) => {
  const nextQty = Math.max(0, (currentMap[bandId] ?? 0) + delta);
  const nextMap = { ...currentMap };
  if (nextQty === 0) {
    delete nextMap[bandId];
  } else {
    nextMap[bandId] = nextQty;
  }
  return nextMap;
};

export const HealthPlanDependentsSection: React.FC<Props> = ({
  rule,
  input,
  holderGroup,
  militaryCommissionGroup,
  patchInput,
}) => {
  const isTieredPlan = Boolean(rule.planTiers?.length && rule.holderGroups?.length);
  const tiers = rule.planTiers ?? [];
  const [activeTierId, setActiveTierId] = useState<string>(
    () => input.planoTitular && tiers.some((t) => t.id === input.planoTitular) ? input.planoTitular : (tiers[0]?.id ?? 'basico'),
  );

  if (!isTieredPlan) {
    const totalDependents = sumHealthPlanBandCount(input.dependentesPorFaixa);
    const totalSpecial = sumHealthPlanBandCount(input.especiaisPorFaixa);

    return (
      <div className="space-y-2">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="text-body-xs font-semibold text-brand-ink dark:text-white">
            Dependentes e beneficiários especiais por faixa etária
          </p>
          <span className="text-body-xs text-neutral-600 dark:text-neutral-300">
            {totalDependents} dep. · {totalSpecial} esp.
          </span>
        </div>

        <div className="divide-y divide-neutral-200 rounded-xl border border-neutral-200 bg-white dark:divide-neutral-800 dark:border-neutral-800 dark:bg-neutral-900/60">
          {rule.ageBands.map((band) => {
            const depQty = input.dependentesPorFaixa[band.id] ?? 0;
            const specQty = input.especiaisPorFaixa[band.id] ?? 0;
            return (
              <div key={band.id} className="grid grid-cols-1 gap-3 p-3 sm:grid-cols-[minmax(90px,1fr)_auto_auto] sm:items-center">
                <div className="whitespace-nowrap text-body-xs font-semibold text-brand-ink dark:text-white">
                  {band.label} anos
                </div>

                <div className="flex min-w-0 items-center justify-between gap-2 sm:justify-start">
                  <span className="text-body-xs text-neutral-600 dark:text-neutral-300">
                    Dep. ({formatCurrency(band.holderAndDependent)})
                  </span>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      aria-label={`Remover dependente ${band.label}`}
                      className={stepBtnClass}
                      disabled={depQty <= 0}
                      onClick={() => patchInput({ dependentesPorFaixa: adjustFlatBandCount(input.dependentesPorFaixa, band.id, -1) })}
                    >
                      −
                    </button>
                    <span className="w-7 text-center font-mono text-body-xs font-semibold" aria-label={`Quantidade dependentes ${band.label}`}>
                      {depQty}
                    </span>
                    <button
                      type="button"
                      aria-label={`Adicionar dependente ${band.label}`}
                      className={stepBtnClass}
                      onClick={() => patchInput({ dependentesPorFaixa: adjustFlatBandCount(input.dependentesPorFaixa, band.id, 1) })}
                    >
                      +
                    </button>
                  </div>
                </div>

                <div className="flex min-w-0 items-center justify-between gap-2 sm:justify-start">
                  <span className="text-body-xs text-neutral-600 dark:text-neutral-300">
                    Esp. ({formatCurrency(band.specialBeneficiary)})
                  </span>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      aria-label={`Remover beneficiário especial ${band.label}`}
                      className={stepBtnClass}
                      disabled={specQty <= 0}
                      onClick={() => patchInput({ especiaisPorFaixa: adjustFlatBandCount(input.especiaisPorFaixa, band.id, -1) })}
                    >
                      −
                    </button>
                    <span className="w-7 text-center font-mono text-body-xs font-semibold" aria-label={`Quantidade especiais ${band.label}`}>
                      {specQty}
                    </span>
                    <button
                      type="button"
                      aria-label={`Adicionar beneficiário especial ${band.label}`}
                      className={stepBtnClass}
                      onClick={() => patchInput({ especiaisPorFaixa: adjustFlatBandCount(input.especiaisPorFaixa, band.id, 1) })}
                    >
                      +
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    );
  }

  const currentTier = tiers.find((t) => t.id === activeTierId) ?? tiers[0];
  const tierId = currentTier.id;

  const countTierMembers = (tId: string) =>
    sumHealthPlanBandCount(input.dependentesPorPlanoEFaixa?.[tId]) +
    sumHealthPlanBandCount(input.dependentesIndiretosPorPlanoEFaixa?.[tId]) +
    sumHealthPlanBandCount(input.especiaisPorPlanoEFaixa?.[tId]);

  const adjustTierBandCount = (
    field: 'dependentesPorPlanoEFaixa' | 'dependentesIndiretosPorPlanoEFaixa' | 'especiaisPorPlanoEFaixa',
    bandId: HealthPlanAgeBandId,
    delta: number,
  ) => {
    const rootMap = { ...(input[field] ?? {}) };
    const nextTierMap = adjustFlatBandCount(rootMap[tierId] ?? {}, bandId, delta);
    if (Object.keys(nextTierMap).length === 0) {
      delete rootMap[tierId];
    } else {
      rootMap[tierId] = nextTierMap;
    }
    patchInput({ [field]: rootMap });
  };

  return (
    <div className="space-y-2.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-body-xs font-semibold text-brand-ink dark:text-white">
          Dependentes por modalidade e faixa etária
        </p>
        <div className="flex flex-wrap gap-1.5" role="tablist" aria-label="Modalidade do plano para dependentes">
          {tiers.map((tier) => {
            const isSelected = tier.id === tierId;
            const count = countTierMembers(tier.id);
            return (
              <button
                key={tier.id}
                type="button"
                role="tab"
                aria-selected={isSelected}
                onClick={() => setActiveTierId(tier.id)}
                className={`min-h-10 rounded-lg border px-3 py-1.5 text-body-xs font-semibold transition-colors focus-visible:outline focus-visible:outline-2 ${
                  isSelected
                    ? 'border-brand-primary bg-brand-primary/10 text-brand-primary dark:border-brand-accent dark:bg-brand-accent/20 dark:text-brand-accent'
                    : 'border-neutral-300 text-neutral-700 dark:border-neutral-700 dark:text-neutral-300'
                }`}
              >
                {tier.label}{count > 0 ? ` (${count})` : ''}
              </button>
            );
          })}
        </div>
      </div>

      <div className="divide-y divide-neutral-200 rounded-xl border border-neutral-200 bg-white dark:divide-neutral-800 dark:border-neutral-800 dark:bg-neutral-900/60">
        {rule.ageBands.map((band) => {
          const directQty = input.dependentesPorPlanoEFaixa?.[tierId]?.[band.id] ?? 0;
          const indirectQty = input.dependentesIndiretosPorPlanoEFaixa?.[tierId]?.[band.id] ?? 0;
          const specialQty = input.especiaisPorPlanoEFaixa?.[tierId]?.[band.id] ?? 0;

          const directRate = holderGroup
            ? getHealthPlanHolderRate(holderGroup, tierId, band.id, militaryCommissionGroup).rate
            : undefined;
          const indirectRate = rule.indirectDependentRatesByTier?.[tierId]?.[band.id];
          const specialRate = rule.specialDependentRatesByTier?.[tierId]?.[band.id];

          const renderStepper = (
            roleLabel: string,
            ariaPrefix: string,
            qty: number,
            rate: number | undefined,
            onStep: (delta: number) => void,
          ) => (
            <div className="flex min-w-0 items-center justify-between gap-2 md:flex-col md:items-start md:gap-1.5">
              <span className="text-body-xs leading-snug text-neutral-600 dark:text-neutral-300">
                <span className="font-medium text-brand-ink dark:text-neutral-100">{roleLabel}</span>{' '}
                <span className="whitespace-nowrap">({rate !== undefined ? formatCurrency(rate) : '—'})</span>
              </span>
              <div className="flex shrink-0 items-center gap-1">
                <button
                  type="button"
                  aria-label={`Remover ${ariaPrefix} ${currentTier.label} ${band.label}`}
                  className={stepBtnClass}
                  disabled={qty <= 0}
                  onClick={() => onStep(-1)}
                >
                  −
                </button>
                <span className="w-6 text-center font-mono text-body-xs font-semibold" aria-label={`Quantidade ${ariaPrefix} ${currentTier.label} ${band.label}`}>
                  {qty}
                </span>
                <button
                  type="button"
                  aria-label={`Adicionar ${ariaPrefix} ${currentTier.label} ${band.label}`}
                  className={stepBtnClass}
                  disabled={rate === undefined}
                  onClick={() => onStep(1)}
                >
                  +
                </button>
              </div>
            </div>
          );

          return (
            <div key={band.id} className="grid grid-cols-1 gap-3 p-3 md:grid-cols-[84px_repeat(3,minmax(0,1fr))] md:items-center">
              <div className="whitespace-nowrap text-body-xs font-semibold text-brand-ink dark:text-white">
                {band.label} anos
              </div>
              {renderStepper('Direto', 'dependente direto', directQty, directRate, (d) =>
                adjustTierBandCount('dependentesPorPlanoEFaixa', band.id, d),
              )}
              {renderStepper('Indireto', 'dependente indireto', indirectQty, indirectRate, (d) =>
                adjustTierBandCount('dependentesIndiretosPorPlanoEFaixa', band.id, d),
              )}
              {renderStepper('Especial', 'dependente especial', specialQty, specialRate, (d) =>
                adjustTierBandCount('especiaisPorPlanoEFaixa', band.id, d),
              )}
            </div>
          );
        })}
      </div>

      {rule.specialDependentMaxAgeNote && (
        <p className="text-body-xs text-neutral-600 dark:text-neutral-400">
          {rule.specialDependentMaxAgeNote}
        </p>
      )}
    </div>
  );
};
