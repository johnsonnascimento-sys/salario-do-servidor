import type { MilitaryConsignableMarginInput, MilitaryConsignableMarginMemory } from '../../../../types/militaryActiveCredits';
import type { MilitaryPayrollRules } from '../../../../types/militaryPayroll';
import { resolveMonth } from '../../../config/monthlyRule';
import type { MilitaryMonthComposition } from './militaryMonthComposition';
import { centsToCurrency, divDecimal, mulDecimal, roundHalfUpToCents, sumClosedCents } from '../decimalPrecision';

interface MarginParcel { key: string; label: string; cents: number }

/** Parcelas do mês que podem formar a base; as eventuais e as indenizatórias nem aparecem. */
export const marginParcels = (month: MilitaryMonthComposition, rules: MilitaryPayrollRules): MarginParcel[] => {
    const { fixed } = month;
    return [
        { key: 'padrao', label: fixed.informedLabel ?? 'Padrão', cents: fixed.salaryCents },
        { key: 'retp', label: fixed.gratification.model.gratificationLabel ?? 'RETP', cents: fixed.gratificationCents },
        { key: 'quinquenio', label: fixed.serviceTime?.label ?? '', cents: fixed.atsCents },
        { key: 'sexta_parte', label: fixed.serviceTime?.sixthLabel ?? '', cents: fixed.sixthCents },
        { key: 'representacao_incorporada', label: 'Representação incorporada', cents: month.incorporatedCents },
        { key: 'insalubridade', label: rules.hazard_pay.label, cents: fixed.hazard.cents },
        { key: 'pro_labore', label: fixed.proLabore?.memory.label ?? '', cents: fixed.proLaboreCents },
        { key: 'representacao', label: 'Representação não incorporada', cents: month.representationCents },
        { key: 'compensacao_organica', label: rules.organic_compensation?.label ?? '', cents: month.organicCompensationCents },
    ];
};

/**
 * Margem consignável: só um indicador, que nunca vira desconto.
 * Base: parcelas permanentes menos os descontos obrigatórios (Decreto nº 60.435/2014, arts. 2º e 3º).
 */
export function calculateMilitaryConsignableMargin(
    input: MilitaryConsignableMarginInput | undefined,
    rules: MilitaryPayrollRules,
    competence: string,
    parcels: MarginParcel[],
    deductions: Omit<MarginParcel, 'key'>[],
): MilitaryConsignableMarginMemory | undefined {
    const settings = rules.consignable_margin;
    const rule = resolveMonth<NonNullable<typeof settings>['versions'][number]>(settings?.versions, competence);
    if (!settings || !rule) return undefined;
    const rows = parcels.filter(item => item.cents > 0).map(item => {
        const optional = rule.optional_parcels.includes(item.key);
        return { ...item, optional, included: optional ? input?.included?.[item.key] === true : true };
    });
    const present = deductions.filter(item => item.cents > 0);
    const baseCents = Math.max(0, sumClosedCents([
        ...rows.filter(item => item.included).map(item => item.cents), ...present.map(item => -item.cents),
    ]));
    return {
        label: settings.label,
        parcels: rows.map(({ cents, ...item }) => ({ ...item, amount: centsToCurrency(cents) })),
        deductions: present.map(({ label, cents }) => ({ label, amount: centsToCurrency(cents) })),
        base: centsToCurrency(baseCents),
        limits: rule.limits.map(({ label, rate, source, note }) => ({
            label, rate, source, ...(note ? { note } : {}),
            amount: centsToCurrency(roundHalfUpToCents(mulDecimal(divDecimal(baseCents, 100), rate))),
        })),
        source: rule.source,
    };
}
