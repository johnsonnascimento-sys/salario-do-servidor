import type {
    StateCivilNature, StateCivilParcel, StateCivilPayrollInput, StateCivilPayrollMemory, StateCivilPayrollRules, StateCivilPendency,
    StateCivilServiceTimeInput,
} from '../../../../types/stateCivilPayroll';
import { centsToCurrency, decimalToNumber, divDecimal, mulDecimal } from '../decimalPrecision';
import { closeStateCivilCents, makeStateCivilParcel, percentOfCents, stateCivilBaseCents } from './stateCivilParcels';
import type { StateCivilPendencySource } from './stateCivilPendencies';
import { requireRule } from './stateRuleVersions';
import { resolveRecognizedServiceTime } from './stateServiceTime';

/** A folha separa os adicionais em duas rubricas: verbas permanentes ou incorporadas, e não incorporadas. */
const GROUPS: { natures: StateCivilNature[]; quinquennium: string; sixth: string }[] = [
    { natures: ['permanente', 'incorporada'], quinquennium: 'quinquenio_permanente', sixth: 'sexta_permanente' },
    { natures: ['nao_incorporada'], quinquennium: 'quinquenio_nao_incorporado', sixth: 'sexta_nao_incorporada' },
];

interface Years { quinquennium_years: number; sixth_part_years: number }

/**
 * Quinquênios completos no primeiro dia do mês, que valem para o mês inteiro. O que se completa durante o
 * mês entra no seguinte, com aviso: nenhum ato lido diz como a folha paga os dias restantes.
 */
export function resolveStateCivilPeriods(input: StateCivilServiceTimeInput, years: Years, competence: string) {
    if ('periods' in input) {
        if (!Number.isInteger(input.periods) || input.periods < 0) throw new Error('Quinquênios: informe um número inteiro, a partir de zero.');
        return { periods: input.periods, sixthPart: input.periods * years.quinquennium_years >= years.sixth_part_years, completesInMonth: false };
    }
    const [year, month] = competence.split('-').map(Number);
    const at = (referenceDate: string) => resolveRecognizedServiceTime({
        admissionDate: input.admissionDate, interruptionDays: input.interruptionDays, referenceDate,
        quinquenniumYears: years.quinquennium_years, sixthPartYears: years.sixth_part_years,
    });
    const start = at(`${competence}-01`);
    const end = at(new Date(Date.UTC(year, month, 0)).toISOString().slice(0, 10));
    return { periods: start.periods, sixthPart: start.hasSixthPart, completesInMonth: end.periods > start.periods };
}

export interface StateCivilServiceTimeResult {
    /** Parcelas de entrada com a base do tempo de serviço resolvida. */
    parcels: StateCivilParcel[];
    additions: StateCivilParcel[];
    memory: NonNullable<StateCivilPayrollMemory['serviceTime']>;
    pendencies: StateCivilPendencySource[];
    /** Aviso do próprio mês, que não depende de regra pendente. */
    notices: StateCivilPendency[];
}

/** Quinquênios e sexta-parte por natureza. Nenhum dos dois volta para a base do AQ nem para a sua própria. */
export function calculateStateCivilServiceTime(
    input: StateCivilPayrollInput, rules: StateCivilPayrollRules, competence: string, source: StateCivilParcel[],
): StateCivilServiceTimeResult | undefined {
    if (!input.serviceTime) return undefined;
    const rule = requireRule(rules.service_time.versions, competence, 'Tempo de serviço');
    const { periods, sixthPart, completesInMonth } = resolveStateCivilPeriods(input.serviceTime, rule, competence);
    const { default: standard, pending_id: pendingId } = rules.service_time.reflects_qualification;
    const includesQualification = input.serviceTime.includesQualification ?? standard;
    const parcels = includesQualification ? source : source.map(parcel => parcel.origin !== 'qualificacao' ? parcel
        : { ...parcel, bases: { ...parcel.bases, service_time: 'no' as const, sixth_part: 'no' as const } });

    const additions = periods === 0 ? [] : GROUPS.flatMap(({ natures, quinquennium, sixth }) => {
        const group = parcels.filter(parcel => natures.includes(parcel.nature));
        const percent = decimalToNumber(mulDecimal(rule.quinquennium_percent, periods));
        const baseCents = stateCivilBaseCents(group, 'service_time');
        const quinquenniumCents = closeStateCivilCents(rules, quinquennium, percentOfCents(baseCents, percent));
        const quinquennia = quinquenniumCents > 0 ? [makeStateCivilParcel(rules, quinquennium, quinquenniumCents, {
            percent, percentBase: centsToCurrency(baseCents), source: rule.source, origin: 'tempo_servico',
        })] : [];
        if (!sixthPart) return quinquennia;
        const sixthBaseCents = stateCivilBaseCents([...group, ...quinquennia], 'sixth_part');
        const sixthCents = closeStateCivilCents(rules, sixth, divDecimal(sixthBaseCents, mulDecimal(rule.sixth_part_divisor, 100)));
        return sixthCents <= 0 ? quinquennia : [...quinquennia, makeStateCivilParcel(rules, sixth, sixthCents, {
            divisor: rule.sixth_part_divisor, percentBase: centsToCurrency(sixthBaseCents), source: rule.source, origin: 'tempo_servico',
        })];
    });
    const paysQualification = parcels.some(parcel => parcel.origin === 'qualificacao');
    return {
        parcels,
        additions,
        memory: { periods, sixthPart, ...('admissionDate' in input.serviceTime && { admissionDate: input.serviceTime.admissionDate }) },
        pendencies: [
            ...(paysQualification && includesQualification === standard
                ? additions.map(({ label }) => ({ id: pendingId, subject: label, affectsNet: true })) : []),
            ...additions.map(({ label }) => ({ id: rules.cents_rounding.pending_id, subject: label, affectsNet: true })),
        ],
        notices: completesInMonth ? [{
            id: 'tempo_servico', subjects: [], affectsNet: true,
            message: 'Você completa um quinquênio durante este mês. Ele entra na conta a partir do mês seguinte; a folha pode pagar parte já neste mês.',
        }] : [],
    };
}
