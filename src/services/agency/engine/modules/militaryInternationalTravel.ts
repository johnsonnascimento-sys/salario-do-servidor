import type { MilitaryActiveCreditMemory, MilitaryInternationalTravelInput } from '../../../../types/militaryActiveCredits';
import type { MilitaryPayrollRules } from '../../../../types/militaryPayroll';
import { centsToCurrency, roundHalfUpToCents, sumClosedCents } from '../decimalPrecision';
import { requireRule } from './militaryRules';

/** Viagem ao exterior: sem tabela pública, soma os valores informados como indenização. */
export function calculateMilitaryInternationalTravel(
    inputs: MilitaryInternationalTravelInput[] | undefined,
    rules: MilitaryPayrollRules,
    competence: string,
): MilitaryActiveCreditMemory | undefined {
    if (!inputs?.length) return undefined;
    const settings = rules.international_travel;
    if (!settings) throw new Error('Viagem internacional não disponível para esta folha.');
    const { label } = settings;
    const rule = requireRule(settings.versions, competence, label);
    const items = inputs.map(entry => {
        const value = entry.amount ?? 0;
        if (!Number.isFinite(value) || value < 0) throw new Error(`${label}: valor inválido.`);
        const destination = entry.destination.trim();
        return {
            label: destination ? `${label} (${destination})` : label,
            amount: centsToCurrency(roundHalfUpToCents(value)),
            notes: [value > 0 ? 'Valor informado.' : 'Informe o valor recebido em reais.'],
        };
    });
    const amountCents = sumClosedCents(items.map(item => roundHalfUpToCents(item.amount)));
    return {
        label,
        amount: centsToCurrency(amountCents),
        items,
        pensionBase: 0,
        medicalBase: 0,
        taxBase: 0,
        pending: amountCents === 0 ? [] : [
            `${label}: não há tabela pública de valores. Usei o valor informado, como indenização, sem descontos. Confira no ato da viagem.`,
        ],
        sources: [{ label, source: rule.source }],
    };
}
