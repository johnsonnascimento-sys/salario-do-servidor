import type { CourtConfig } from '../../../../types';
import type {
    StateCivilParcel, StateCivilPayrollInput, StateCivilPayrollRules, StateCivilPendency, StateCivilPositions, StateCivilSubstitutionInput,
    StateCivilSubstitutionSegment,
} from '../../../../types/stateCivilPayroll';
import { getCalendarMonthBounds, isCalendarDate, resolveCalendarDays } from '../../../../utils/calendarDaySelection';
import { resolveMonth } from '../../../config/monthlyRule';
import { addDecimal, centsToCurrency, dec, divDecimal, mulDecimal } from '../decimalPrecision';
import { calculateStateCivilTableRemuneration } from './stateCivilCommission';
import { stateCivilDifference, stateCivilDifferenceNotices, stateCivilIncorporatedCents } from './stateCivilDifference';
import { calculateStateCivilFixedRemuneration } from './stateCivilFixedRemuneration';
import { eligibleStateCivilGratifications } from './stateCivilGratifications';
import { closeStateCivilCents, makeStateCivilParcel } from './stateCivilParcels';
import type { StateCivilPendencySource } from './stateCivilPendencies';
import { requireRule, resolveStateReferences } from './stateRuleVersions';

/** Substituição eventual ou sem resposta: fora dos quinquênios e da sexta-parte. */
export const SUBSTITUTION_ID = 'substituicao';
/** Designação em substituição ou em cargo vago (011.001 e 011.002): entra nos dois adicionais. */
export const DESIGNATION_ID = 'designacao';
export const SUBSTITUTION_IDS = [SUBSTITUTION_ID, DESIGNATION_ID];
export const substitutionRubricOf = ({ designated }: Pick<StateCivilSubstitutionInput, 'designated'>) => designated ? DESIGNATION_ID : SUBSTITUTION_ID;

interface MonthDays { competence: string; days: number; ranges: { start: string; end: string }[] }

const monthLabel = (competence: string) => `${competence.slice(5)}/${competence.slice(0, 4)}`;
const daysInMonth = (competence: string) => Number(getCalendarMonthBounds(competence)?.max.slice(-2) ?? 0);

/** Dias de cada mês, por quantidade no mês da folha ou por datas, que podem atravessar meses. */
function resolveDays({ period, quantity }: StateCivilSubstitutionInput, competence: string): MonthDays[] {
    if (period.modo === 'dias') {
        if (typeof quantity !== 'number' || !Number.isInteger(quantity) || quantity < 1 || quantity > daysInMonth(competence)) {
            throw new Error(`informe de 1 a ${daysInMonth(competence)} dias.`);
        }
        return [{ competence, days: quantity, ranges: [] }];
    }
    const selection = resolveCalendarDays(period, competence);
    if (selection.error !== undefined) throw new Error(selection.error);
    return selection.meses.map(month => ({
        competence: month.competencia, days: month.dias,
        ranges: month.intervalos.map(({ dataInicio, dataFim }) => ({ start: dataInicio, end: dataFim })),
    }));
}

const overlaps = (a: MonthDays, b: MonthDays) => a.ranges.some(x => b.ranges.some(y => x.start <= y.end && y.start <= x.end));

/** Dias por substituição e por mês, conferidos. O erro diz o que corrigir. */
function resolveSchedule(
    items: StateCivilSubstitutionInput[], rules: StateCivilPayrollRules, positions: StateCivilPositions, config: CourtConfig, competence: string,
) {
    const schedule = items.flatMap((item, index) => {
        const prefix = `Substituição${items.length > 1 ? ` ${index + 1}` : ''}: `;
        if (!item.positionId) throw new Error(`${prefix}escolha o cargo substituído.`);
        try {
            return resolveDays(item, competence).map(month => ({ item, month }));
        } catch (error) {
            const reason = error instanceof Error ? error.message : '';
            throw new Error(`${prefix}${reason.charAt(0).toLowerCase()}${reason.slice(1)}`);
        }
    }).sort((a, b) => a.month.competence.localeCompare(b.month.competence));

    const totals = new Map<string, number>();
    schedule.forEach(({ month }, index) => {
        const label = monthLabel(month.competence);
        if (month.competence.slice(0, 4) !== competence.slice(0, 4)) {
            throw new Error(`Substituição: ${label} é de ano anterior e tem cálculo próprio de Imposto de Renda, ainda não disponível. Retire esses dias.`);
        }
        if (!resolveMonth(positions.versions, month.competence) || !resolveMonth(rules.substitution.versions, month.competence)
            || resolveStateReferences(config, month.competence).periodo === undefined) {
            throw new Error(`Substituição: ${label} não tem tabela cadastrada. Retire esses dias.`);
        }
        if (schedule.slice(0, index).some(other => overlaps(other.month, month))) {
            throw new Error(`Substituição: há dias repetidos em ${label}.`);
        }
        const total = (totals.get(month.competence) ?? 0) + month.days;
        if (total > daysInMonth(month.competence)) throw new Error(`Substituição: ${label} passa de ${daysInMonth(month.competence)} dias.`);
        totals.set(month.competence, total);
    });
    return schedule;
}

/** Primeiro problema das substituições informadas, para a tela perguntar antes do cálculo. */
export function stateCivilSubstitutionProblem(
    items: StateCivilSubstitutionInput[] | undefined, rules: StateCivilPayrollRules, positions: StateCivilPositions, config: CourtConfig, competence: string,
): string | undefined {
    if (!items?.length || !isCalendarDate(`${competence}-01`)) return undefined;
    try {
        resolveSchedule(items, rules, positions, config, competence);
        return undefined;
    } catch (error) {
        return error instanceof Error ? error.message : 'Substituição: revise os dados.';
    }
}

export interface StateCivilSubstitutionResult {
    parcels: StateCivilParcel[];
    pendencies: StateCivilPendencySource[];
    notices: StateCivilPendency[];
    /** As mesmas substituições no nível inicial de cada cargo, para a base do AQ. */
    atInitialStep: StateCivilSubstitutionInput[];
}

/**
 * Substituição: o que falta, no mês, entre o que a pessoa recebe e a tabela do cargo substituído, pelos dias. Cada mês usa a sua
 * tabela. O mês inteiro paga a diferença inteira, e nenhum mês paga mais que ela. A rubrica fecha em centavos uma vez.
 */
export function calculateStateCivilSubstitution(
    input: StateCivilPayrollInput, rules: StateCivilPayrollRules, positions: StateCivilPositions, config: CourtConfig, competence: string,
): StateCivilSubstitutionResult {
    if (!input.substitutions?.length) return { parcels: [], pendencies: [], notices: [], atInitialStep: [] };
    const labelOf = (id: string) => rules.rubrics.find(item => item.id === id)?.label ?? 'Substituição';
    const label = labelOf(SUBSTITUTION_ID);
    const subjects = [...new Set(input.substitutions.map(item => labelOf(substitutionRubricOf(item))))];
    const notice = (id: string, message: string, affectsNet = true): StateCivilPendency => ({ id: `${SUBSTITUTION_ID}_${id}`, message, subjects, affectsNet });

    const { salaryCents: incorporatedCents } = stateCivilIncorporatedCents(input);
    const paidByMonth = new Map<string, number>();
    const without = new Set<string>();
    const suspended = new Set<string>();
    let source = '';
    const doubts = new Map<string, StateCivilPendency>();
    const initialSteps = new Map<number, string>();
    const paid = SUBSTITUTION_IDS.map(id => ({ id, totalCents: dec(0), segments: [] as StateCivilSubstitutionSegment[] }));
    for (const { item, month } of resolveSchedule(input.substitutions, rules, positions, config, competence)) {
        const { month_day_divisor: divisor, source: ruleSource } = requireRule(rules.substitution.versions, month.competence, label);
        const own = calculateStateCivilTableRemuneration(input, rules, positions, config, month.competence);
        const replaced = calculateStateCivilFixedRemuneration({
            situation: 'so_comissao', positionId: item.positionId, workplace: item.workplace, step: item.step,
        }, rules, positions, config, month.competence);
        initialSteps.set(item.id, replaced.initialStep);
        const { differenceCents, totals } = stateCivilDifference(replaced, own.pay, incorporatedCents);
        // Quem já está em comissão tem o aviso dela.
        if (!own.commission) stateCivilDifferenceNotices(replaced.parcels, own.parcels, SUBSTITUTION_ID, subjects).forEach(item => doubts.set(item.id, item));
        if (differenceCents === 0) {
            without.add(replaced.position.label);
            continue;
        }
        const used = paidByMonth.get(month.competence) ?? 0;
        const paidDays = Math.min(month.days === daysInMonth(month.competence) ? divisor : month.days, divisor - used);
        paidByMonth.set(month.competence, used + paidDays);
        const target = paid.find(({ id }) => id === substitutionRubricOf(item))!;
        target.totalCents = addDecimal(target.totalCents, divDecimal(mulDecimal(differenceCents, paidDays), divisor));
        source = ruleSource;
        target.segments.push({
            position: replaced.position.label, workplace: item.workplace, step: item.step, competence: month.competence,
            ranges: month.ranges, days: month.days, paidDays, divisor,
            ...totals, difference: centsToCurrency(differenceCents),
        });
        const eligible = eligibleStateCivilGratifications(rules, replaced.position, { workplace: item.workplace }, month.competence).map(option => option.id);
        for (const id of input.gratifications ?? []) {
            if (!eligible.includes(id)) suspended.add(rules.rubrics.find(rubric => rubric.id === id)?.label ?? id);
        }
    }

    // O fechamento recebe reais, com a fração exata de centavo.
    const parcels = paid.flatMap(({ id, totalCents, segments }) => {
        const amountCents = closeStateCivilCents(rules, id, divDecimal(totalCents, 100));
        return amountCents > 0 ? [makeStateCivilParcel(rules, id, amountCents, { source, origin: 'substituicao', segments })] : [];
    });
    const segments = paid.flatMap(item => item.segments);
    // Só pesa no líquido de quem tem quinquênio. Sem diferença a pagar, não há o que classificar.
    const outside = segments.length > 0 ? input.substitutions.filter(item => !item.designated) : [];
    const paysTime = input.serviceTime !== undefined;
    const list = (names: Set<string>) => [...names].join(', ');
    return {
        parcels,
        atInitialStep: input.substitutions.map(item => ({ ...item, step: initialSteps.get(item.id) ?? item.step })),
        pendencies: parcels.map(parcel => ({ id: rules.cents_rounding.pending_id, subject: parcel.label, affectsNet: true })),
        notices: [
            ...(without.size > 0 ? [notice('sem_diferenca', `A tabela não passa do que você já recebe, e a conta não paga diferença: ${list(without)}.`)] : []),
            ...doubts.values(),
            ...(outside.some(item => item.designated === undefined) ? [notice('tipo',
                'Diga se é designação ou substituição eventual. Na designação, a diferença entra nos quinquênios e na sexta-parte. Sem a resposta, a conta deixa de fora.', paysTime)] : []),
            ...(outside.some(item => item.designated === false) ? [notice('eventual',
                'O tutorial da folha só trata da designação. A conta deixa a substituição eventual fora dos quinquênios e da sexta-parte. Confira o contracheque.', paysTime)] : []),
            ...(segments.length > 0 ? [notice('dias',
                `O Regulamento não diz como contar os dias. A conta divide a diferença do mês por ${[...new Set(segments.map(item => item.divisor))].join(' ou ')}.`)] : []),
            ...(segments.some(item => item.competence !== competence) ? [notice('meses',
                'Os dias de meses anteriores usam a tabela de cada mês e o seu cargo atual. Os descontos saem no mês do pagamento.')] : []),
            ...(suspended.size > 0 ? [notice('gratificacoes',
                `A folha pode suspender durante a substituição: ${list(suspended)}. A conta mantém o valor do mês inteiro.`)] : []),
        ],
    };
}
