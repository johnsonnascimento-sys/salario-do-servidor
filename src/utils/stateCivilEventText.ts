import type { StateCivilAverageMemory, StateCivilEventMemory, StateCivilLeaveCashDetail, StateCivilThirteenthDetail, StateCivilVacationDetail } from '../types/stateCivilEvents';
import { formatCurrency } from './calculations';

interface EventItem { label: string; text: string; source?: string }

const monthLabel = (competence: string) => competence.split('-').reverse().join('/');
const percentLabel = (percent: number) => `${percent.toLocaleString('pt-BR', { maximumFractionDigits: 4 })}%`;
export const twelfthsText = (count: number) => count === 1 ? '1 avo' : `${count} avos`;

/** Média, valor do mês de referência e qual dos dois valeu. */
export function stateCivilAverageText({ months, monthly, total, average, reference, addons }: StateCivilAverageMemory): string {
    const base = total !== undefined ? `${formatCurrency(total)} ÷ 12` : `${months} × ${formatCurrency(monthly ?? 0)} ÷ 12`;
    const comparison = reference === undefined ? '' : `. Mês de referência: ${formatCurrency(reference)}. Vale o maior: ${formatCurrency(Math.max(average, reference))}`;
    const added = addons ? `. Quinquênios e sexta-parte sobre a média: ${formatCurrency(addons)}` : '';
    return `${base} = ${formatCurrency(average)}${comparison}${added}.`;
}

/** Conta do 13º em uma linha. */
export function stateCivilThirteenthText({ part, permanentBase, referenceCompetence, advancePercent, countedMonths }: StateCivilThirteenthDetail): string {
    const base = `Parcelas permanentes de ${monthLabel(referenceCompetence)}: ${formatCurrency(permanentBase)}`;
    return part === 'antecipacao' ? `${base} × ${percentLabel(advancePercent)}. Os descontos saem no acerto.`
        : `${base} × ${twelfthsText(countedMonths?.length ?? 0)} de 12, mais as médias.`;
}

/** Conta do terço em uma linha. */
export const stateCivilVacationText = ({ option, referenceCompetence, monthlyBase, paidDays, period, monthDays, thirdDivisor }: StateCivilVacationDetail) =>
    `Parcelas marcadas de ${monthLabel(referenceCompetence)}: ${formatCurrency(monthlyBase)} × ${paidDays} ÷ ${monthDays} dias ÷ ${thirdDivisor}. ${option === 'integral'
        ? 'Terço inteiro, pago no primeiro período.' : `Terço proporcional ao ${period}º período.`}`;

/** Conta da licença-prêmio ou das férias em dinheiro em uma linha. */
export const stateCivilLeaveCashText = ({ kind, days, monthlyBase, monthDays, thirdDivisor }: StateCivilLeaveCashDetail) =>
    `Parcelas marcadas do mês: ${formatCurrency(monthlyBase)} × ${days} ÷ ${monthDays} dias${thirdDivisor ? `, mais 1/${thirdDivisor}` : ''}.${kind === 'ferias' && !thirdDivisor ? ' Sem o terço, que já foi pago.' : ''}`;

/** Memória do evento em texto: bruto, composição, conta e bases. */
export function stateCivilEventItems(event: StateCivilEventMemory, onlyCommission: boolean): EventItem[] {
    const { thirteenth, vacation, leaveCash, composition, bases, discounts } = event;
    const included = composition.filter(row => row.included);
    const left = composition.filter(row => !row.included);
    const list = (rows: typeof composition) => rows.map(row => `${row.label} ${formatCurrency(row.amount)}`).join('; ');
    return [
        {
            label: event.creditLabel, source: event.source || undefined,
            text: `${formatCurrency(event.gross)}${event.manual ? ', valor informado por você, que prevalece sobre a composição' : ''}. ${event.code.length > 0 ? `Código de folha ${event.code.join(', ')}.` : 'Código de folha a conferir.'}`,
        },
        ...(included.length > 0 ? [{ label: `${event.creditLabel}: composição`, text: `${list(included)}.` }] : []),
        ...(left.length > 0 ? [{ label: `${event.creditLabel}: fora da composição`, text: `${list(left)}.` }] : []),
        ...(thirteenth ? [
            { label: `${event.creditLabel}: conta`, text: stateCivilThirteenthText(thirteenth) },
            ...(thirteenth.servedDays ? [{ label: `${event.creditLabel}: dias por mês`, text: `${thirteenth.servedDays.map((days, index) => `${String(index + 1).padStart(2, '0')}: ${days}`).join('; ')}.` }] : []),
            ...thirteenth.averages.filter(item => item.included).map(item => ({ label: `${event.creditLabel}: média de ${item.label}`, text: stateCivilAverageText(item) })),
        ] : []),
        ...(vacation ? [{ label: `${event.creditLabel}: conta`, text: stateCivilVacationText(vacation) }] : []),
        ...(leaveCash ? [{ label: `${event.creditLabel}: conta`, text: stateCivilLeaveCashText(leaveCash) }] : []),
        ...(discounts.length > 0 ? [{
            label: `${event.creditLabel}: bases`,
            text: `${[...(onlyCommission ? [] : [`SPPREV ${formatCurrency(bases.spprev)}`]), `IAMSPE ${formatCurrency(bases.iamspe)}`, `rendimentos tributáveis ${formatCurrency(bases.irrf)}`].join('; ')}. Bases próprias, fora das do mês.`,
        }] : []),
        { label: `${event.creditLabel}: líquido`, text: `${formatCurrency(event.net)}.` },
    ];
}
