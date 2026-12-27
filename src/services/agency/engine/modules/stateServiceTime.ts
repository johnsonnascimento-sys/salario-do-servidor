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
    /** Anos de cada quinquênio e da sexta-parte, quando a configuração os traz. */
    quinquenniumYears?: number;
    sixthPartYears?: number;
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
    const { interruptionDays = 0, quinquenniumYears = 5, sixthPartYears = 20 } = input;
    if (!Number.isInteger(interruptionDays) || interruptionDays < 0) {
        throw new Error('Dias de interrupção devem ser um número inteiro não negativo.');
    }

    const fifthYearAcquisitionDate = addDays(addCalendarYears(admission, quinquenniumYears), interruptionDays);
    const twentiethYearAcquisitionDate = addDays(addCalendarYears(admission, sixthPartYears), interruptionDays);

    let periods = 0;
    if (reference.getTime() >= admission.getTime()) {
        while (addDays(addCalendarYears(admission, (periods + 1) * quinquenniumYears), interruptionDays).getTime() <= reference.getTime()) {
            periods += 1;
        }
    }

    return {
        periods,
        hasSixthPart: twentiethYearAcquisitionDate.getTime() <= reference.getTime(),
        fifthYearAcquisitionDate: formatUtcDate(fifthYearAcquisitionDate),
        twentiethYearAcquisitionDate: formatUtcDate(twentiethYearAcquisitionDate),
        interruptionDays,
        pandemicDaysDuplicated: false,
        automaticRetroactiveGenerated: false,
    };
}
