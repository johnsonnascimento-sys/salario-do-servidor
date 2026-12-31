import type { MilitaryActiveCreditMemory, MilitaryPermanenceInput } from '../../../../types/militaryActiveCredits';
import type { MilitaryPayrollRules } from '../../../../types/militaryPayroll';
import { centsToCurrency, divDecimal, mulDecimal, roundHalfUpToCents } from '../decimalPrecision';
import { requireRule } from './militaryRules';

/** Chave do abono na composição do 13º e do terço. */
export const PERMANENCE_KEY = 'abono_permanencia';

/** Abono de permanência: devolve a contribuição previdenciária do mês a quem já tem título. Não decide o direito. */
export function calculateMilitaryPermanence(
    input: MilitaryPermanenceInput | undefined,
    rules: MilitaryPayrollRules,
    competence: string,
    contributionCents: number,
): MilitaryActiveCreditMemory | undefined {
    if (!input) return undefined;
    const settings = rules.permanence_allowance;
    if (!settings) throw new Error('Abono de permanência não disponível para esta folha.');
    const { label } = settings;
    const rule = requireRule(settings.versions, competence, label);
    const percent = input.percent ?? 100;
    if (!Number.isFinite(percent) || percent <= 0 || percent > 100) throw new Error(`${label}: informe um percentual de 1 a 100.`);
    const informed = input.informedAmount;
    if (informed !== undefined && (!Number.isFinite(informed) || informed < 0)) throw new Error(`${label}: valor inválido.`);

    const granted = input.hasTitle === true;
    const cents = !granted ? 0 : informed ? roundHalfUpToCents(informed)
        : roundHalfUpToCents(divDecimal(mulDecimal(divDecimal(contributionCents, 100), percent), 100));
    const note = !granted
        ? 'Sem decisão judicial ou ato que conceda o abono, nada é calculado. A lei estadual fala em servidor de cargo efetivo e não cita o militar (LC nº 1.354/2020, art. 28).'
        : informed ? 'Valor informado.'
            : `${percent === 100 ? 'Igual à' : `${String(percent).replace('.', ',')}% da`} contribuição previdenciária do mês (${rules.pension.label}).`;
    return {
        label,
        amount: centsToCurrency(cents),
        items: [{ label, amount: centsToCurrency(cents), notes: [note] }],
        pensionBase: 0,
        medicalBase: 0,
        taxBase: centsToCurrency(cents),
        pending: cents === 0 ? [] : [
            `${label}: entra no IRRF (Tema 424 do STJ), sem quinquênio e sexta-parte. O valor e os reflexos dependem do que a sua decisão ou o seu ato manda pagar.`,
            ...(cents > contributionCents ? [`${label}: o valor informado passa da contribuição previdenciária do mês. Confira o contracheque.`] : []),
        ],
        sources: [
            { label, source: rule.source }, { label: 'Reflexos no 13º e nas férias', source: rule.reflex_source }, { label: 'IRRF do abono', source: rule.tax_source },
        ],
    };
}
