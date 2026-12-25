import type { MilitaryActiveCreditItem, MilitaryActiveCreditMemory, MilitarySessionFeeInput } from '../../../../types/militaryActiveCredits';
import type { MilitaryPayrollRules } from '../../../../types/militaryPayroll';
import { centsToCurrency, mulDecimal, roundHalfUpToCents, sumClosedCents } from '../decimalPrecision';
import { resolveUbvForCompetence } from './militaryFiscalUnits';
import { requireRule } from './militaryRules';

const decimal = (value: number) => value.toFixed(2).replace('.', ',');

/** Jeton: UBV × coeficiente do grupo do colegiado, por sessão a que a pessoa compareceu. */
export function calculateMilitarySessionFee(
    inputs: MilitarySessionFeeInput[] | undefined,
    rules: MilitaryPayrollRules,
    competence: string,
): MilitaryActiveCreditMemory | undefined {
    if (!inputs?.length) return undefined;
    const settings = rules.session_fee;
    if (!settings) throw new Error('Jeton não disponível para esta folha.');
    const { label } = settings;
    const rule = requireRule(settings.versions, competence, label);
    const ubv = resolveUbvForCompetence(rules, competence);
    const limit = rule.max_monthly_sessions;
    const pending: string[] = [];

    const items = inputs.map((entry): MilitaryActiveCreditItem => {
        const sessions = Number(entry.sessions) || 0;
        if (!Number.isInteger(sessions) || sessions < 0) throw new Error(`${label}: informe um número inteiro de sessões.`);
        const name = entry.organ?.trim() ? `${label} (${entry.organ.trim()})` : label;
        if (!entry.group || sessions === 0) {
            pending.push(`${name}: escolha o grupo e informe as sessões para calcular.`);
            return { label: name, amount: 0, notes: [] };
        }
        const group = rule.groups.find(item => item.code === entry.group);
        if (!group) throw new Error(`${label}: grupo "${entry.group}" não cadastrado.`);
        const paid = Math.min(sessions, limit);
        const unitCents = roundHalfUpToCents(mulDecimal(ubv.value, group.coefficient));
        if (sessions > limit) {
            pending.push(`${name}: só ${limit} sessões por mês são pagas (Decreto-Lei nº 162/1969, art. 4º). Alguns órgãos antigos têm limite maior.`);
        }
        return {
            label: `${name}, ${paid} ${paid === 1 ? 'sessão' : 'sessões'}`,
            amount: centsToCurrency(unitCents * paid),
            notes: [`${group.label}: ${decimal(group.coefficient)} × UBV (R$ ${decimal(ubv.value)}) = R$ ${decimal(centsToCurrency(unitCents))} por sessão.`],
        };
    });
    const amountCents = sumClosedCents(items.map(item => roundHalfUpToCents(item.amount)));
    return {
        label,
        amount: centsToCurrency(amountCents),
        items,
        pensionBase: 0,
        medicalBase: 0,
        taxBase: centsToCurrency(amountCents),
        pending: [
            ...pending,
            ...(amountCents > 0 ? [`${label}: entra no IRRF do mês. Previdência, CBPM, 13º, férias e teto não estão confirmados, e nada foi descontado por eles.`] : []),
        ],
        sources: [
            { label, source: rule.source }, { label: 'Limite de sessões', source: rule.limit_source }, { label: ubv.label, source: ubv.source },
        ],
    };
}
