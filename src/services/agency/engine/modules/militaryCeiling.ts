import type { MilitaryCeiling } from '../../../../types/militaryPayroll';
import type { CourtConfig } from '../../../../types';
import { resolveEffectiveConstitutionalCeiling } from '../../../config/constitutionalCeiling';
import { resolveMonth } from '../../../config/monthlyRule';
import { centsToCurrency, roundHalfUpToCents, sumClosedCents } from '../decimalPrecision';

/**
 * Abate-teto da folha mensal militar. Sem ativação na competência, não calcula. Com ativação, soma só as
 * parcelas classificadas como mensais e recusa parcela sem enquadramento.
 */
export function calculateMilitaryCeiling(
    config: CourtConfig,
    competence: string,
    amounts: Record<string, number>,
): MilitaryCeiling | undefined {
    // A ativação não tem fonte própria: vale a única versão que cobre o mês.
    const date = `${competence}-01`;
    const active = (config.abateTetoActivation?.versions ?? []).filter(version =>
        version.valid_from <= date && (version.valid_to === null || version.valid_to >= date));
    if (active.length !== 1 || active[0].enabled !== true) return undefined;
    const rule = resolveMonth(config.abateTetoRules?.versions, competence);
    const [year, month] = competence.split('-').map(Number);
    const reference = resolveEffectiveConstitutionalCeiling(
        config.constitutionalCeilingReference, config.constitutionalCeilingSubcap, year, month);
    if (!rule?.source || !rule.rubrics || !reference) {
        throw new Error('Abate-teto ativo, mas sem regra ou teto para a competência.');
    }

    let baseCents = 0;
    const excluded: string[] = [];
    for (const [code, value] of Object.entries(amounts)) {
        if (!value) continue;
        const kind = rule.rubrics[code]?.kind;
        if (!kind) throw new Error(`Abate-teto: parcela sem enquadramento (${code}).`);
        if (kind === 'monthly') baseCents = sumClosedCents([baseCents, roundHalfUpToCents(value)]);
        else excluded.push(rule.rubrics[code].provision);
    }
    const limitCents = roundHalfUpToCents(reference.amount);
    return {
        label: 'Abate-teto constitucional',
        limit: centsToCurrency(limitCents),
        base: centsToCurrency(baseCents),
        amount: centsToCurrency(Math.max(0, baseCents - limitCents)),
        excluded,
        source: rule.source,
    };
}
