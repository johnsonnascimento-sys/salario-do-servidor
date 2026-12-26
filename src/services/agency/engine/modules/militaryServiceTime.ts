import type { MilitaryPayrollMemory, MilitaryPayrollRules } from '../../../../types/militaryPayroll';
import {
    centsToCurrency,
    divDecimal,
    mulDecimal,
    sumClosedCents,
} from '../decimalPrecision';
import type { IAgencyCalculationParams } from '../types';
import { closeRubricCents, isTruncatedRubric } from './militaryRounding';
import { requireRule } from './militaryRules';

const ISO_DATE_RE = /^(\d{4})-(\d{2})-(\d{2})$/;
const MS_PER_DAY = 86_400_000;

export function parseUtcDate(value: string, fieldName: string): Date {
    const match = ISO_DATE_RE.exec(value);
    if (!match) throw new Error(`Data inválida para ${fieldName}: "${value}". Use AAAA-MM-DD.`);
    const year = Number(match[1]);
    const month = Number(match[2]);
    const day = Number(match[3]);
    const date = new Date(Date.UTC(year, month - 1, day));
    if (
        date.getUTCFullYear() !== year ||
        date.getUTCMonth() !== month - 1 ||
        date.getUTCDate() !== day
    ) {
        throw new Error(`Data inexistente para ${fieldName}: "${value}".`);
    }
    return date;
}

function formatUtcDate(date: Date): string {
    return date.toISOString().slice(0, 10);
}

function addCalendarYears(date: Date, years: number): Date {
    const targetYear = date.getUTCFullYear() + years;
    const month = date.getUTCMonth();
    const day = date.getUTCDate();
    const lastDayOfTargetMonth = new Date(Date.UTC(targetYear, month + 1, 0)).getUTCDate();
    return new Date(Date.UTC(targetYear, month, Math.min(day, lastDayOfTargetMonth)));
}

function addDays(date: Date, days: number): Date {
    return new Date(date.getTime() + days * MS_PER_DAY);
}

export interface RecognizedServiceTimeInput {
    admissionDate: string;
    referenceDate: string;
    interruptionDays?: number;
    /** Informativo: não subtrai nem duplica os 583 dias da pandemia (LC 191/2022 e LC 226/2026). */
    pandemicDaysAlreadyCounted?: boolean;
}

export interface RecognizedServiceTimeResult {
    periods: number;
    hasSixthPart: boolean;
    fifthYearAcquisitionDate: string;
    twentiethYearAcquisitionDate: string;
    interruptionDays: number;
    pandemicDaysDuplicated: false;
    automaticRetroactiveGenerated: false;
}

/**
 * Resolve quinquênios completos e aquisição da sexta-parte (20 anos) a partir
 * de tempo efetivamente reconhecido, sem duplicar os 583 dias da pandemia nem
 * gerar atrasados automáticos (LC nº 191/2022, LC nº 226/2026, Dec. nº 70.396/2026).
 */
export function resolveRecognizedServiceTime(input: RecognizedServiceTimeInput): RecognizedServiceTimeResult {
    const admission = parseUtcDate(input.admissionDate, 'admissionDate');
    const reference = parseUtcDate(input.referenceDate, 'referenceDate');
    const interruptionDays = input.interruptionDays ?? 0;
    if (!Number.isInteger(interruptionDays) || interruptionDays < 0) {
        throw new Error('Dias de interrupção devem ser um número inteiro não negativo.');
    }

    const fifthYearAcquisitionDate = addDays(addCalendarYears(admission, 5), interruptionDays);
    const twentiethYearAcquisitionDate = addDays(addCalendarYears(admission, 20), interruptionDays);

    let periods = 0;
    if (reference.getTime() >= admission.getTime()) {
        while (addDays(addCalendarYears(admission, (periods + 1) * 5), interruptionDays).getTime() <= reference.getTime()) {
            periods += 1;
        }
    }

    return {
        periods,
        hasSixthPart: periods >= 4,
        fifthYearAcquisitionDate: formatUtcDate(fifthYearAcquisitionDate),
        twentiethYearAcquisitionDate: formatUtcDate(twentiethYearAcquisitionDate),
        interruptionDays,
        pandemicDaysDuplicated: false,
        automaticRetroactiveGenerated: false,
    };
}

/**
 * Quinquênios (5% por período sem capitalização, sem teto legal) e sexta-parte
 * (1/6 aos 20 anos) com controles explícitos e independentes de insalubridade.
 */
export function calculateMilitaryServiceTime(
    params: IAgencyCalculationParams,
    rules: MilitaryPayrollRules,
    fixedBaseCents: number,
    hazardCents: number,
    incorporatedBaseCents = 0,
): MilitaryPayrollMemory['serviceTime'] | undefined {
    const rawPeriods = params.militaryServicePeriods ?? 0;
    if (!Number.isFinite(rawPeriods) || !Number.isInteger(rawPeriods) || rawPeriods < 0) {
        throw new Error('Quantidade de quinquênios inválida.');
    }
    const periods = rawPeriods;
    if (periods <= 0) return undefined;

    const config = rules.service_time;
    if (!config) throw new Error('Tempo de serviço não disponível para esta folha.');
    if (
        typeof config.max_input_periods === 'number' &&
        Number.isFinite(config.max_input_periods) &&
        periods > config.max_input_periods
    ) {
        throw new Error('Quantidade de quinquênios não disponível.');
    }

    const rule = requireRule(config.versions, params.competencia ?? '', config.label);
    const hazardInBase = hazardCents > 0 && (params.militaryServiceOnHazard ?? config.hazard_in_base_default);
    const quinquenniumBaseCents = sumClosedCents([
        fixedBaseCents,
        incorporatedBaseCents,
        hazardInBase ? hazardCents : 0,
    ]);

    const quinquenniumOf = (cents: number) => closeRubricCents(rules, 'quinquenio',
        mulDecimal(divDecimal(cents, 100), mulDecimal(rule.period_rate, periods)),
    );
    const amountCents = quinquenniumOf(quinquenniumBaseCents);
    const hazardAmountCents = hazardInBase ? amountCents - quinquenniumOf(quinquenniumBaseCents - hazardCents) : 0;

    const sixth = periods >= rule.sixth_min_periods;
    const hazardInSixth = sixth && hazardCents > 0 && (params.militarySixthOnHazard ?? rule.sixth_includes_hazard);
    const sixthBaseCents = sixth
        ? sumClosedCents([
            fixedBaseCents,
            incorporatedBaseCents,
            amountCents,
            hazardInSixth ? hazardCents : 0,
        ])
        : 0;
    const sixthOf = (cents: number) => closeRubricCents(rules, 'sexta_parte', divDecimal(divDecimal(cents, 100), rule.sixth_divisor));
    // Quando trunca, o pagador fecha a sexta-parte da insalubridade em rubrica separada.
    const splitHazardCents = hazardInSixth && isTruncatedRubric(rules, 'sexta_parte') ? hazardCents : 0;
    const sixthHazardCents = splitHazardCents ? sixthOf(splitHazardCents) : 0;
    const sixthAmountCents = sixth
        ? sumClosedCents([sixthOf(sixthBaseCents - splitHazardCents), sixthHazardCents])
        : 0;

    const indirectHazardReflectionInSixth = Boolean(sixth && hazardInBase && !hazardInSixth);
    const sixthHazardRulePending = Boolean(sixth && hazardCents > 0 && rule.sixth_includes_hazard_pending);
    let sixthHazardPremise: string | undefined;
    if (sixth && hazardCents > 0) {
        if (hazardInSixth) {
            sixthHazardPremise = rule.sixth_includes_hazard_pending
                ? `Insalubridade incluída diretamente na sexta-parte (prática atual da folha; Pendência ${rule.sixth_includes_hazard_pending} em conferência frente ao art. 3º, III, da LC nº 731/1993).`
                : rule.sixth_includes_hazard
                    ? 'Insalubridade incluída na sexta-parte, como no demonstrativo de pagamento conferido.'
                    : 'Insalubridade incluída diretamente na sexta-parte por opção explícita.';
        } else if (indirectHazardReflectionInSixth) {
            sixthHazardPremise = 'Insalubridade excluída diretamente da sexta-parte (LC nº 731/1993, art. 3º, III), com reflexo indireto decorrente do quinquênio incluído na base.';
        } else {
            sixthHazardPremise = 'Insalubridade excluída da sexta-parte (LC nº 731/1993, art. 3º, III).';
        }
    }

    return {
        label: config.label,
        periods,
        rate: rule.period_rate,
        base: centsToCurrency(quinquenniumBaseCents),
        amount: centsToCurrency(amountCents),
        hazardInBase,
        sixthLabel: config.sixth_label,
        sixthBase: centsToCurrency(sixthBaseCents),
        sixthAmount: centsToCurrency(sixthAmountCents),
        hazardInSixth,
        ...(hazardAmountCents > 0 ? { hazardAmount: centsToCurrency(hazardAmountCents) } : {}),
        ...(sixthHazardCents > 0 ? {
            sixthHazardBase: centsToCurrency(splitHazardCents),
            sixthHazardAmount: centsToCurrency(sixthHazardCents),
        } : {}),
        indirectHazardReflectionInSixth,
        sixthHazardRulePending,
        ...(sixthHazardPremise ? { sixthHazardPremise } : {}),
        source: rule.source,
    };
}
