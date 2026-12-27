import { parseUtcDate } from './stateServiceTime';

/** Fatos do exercício que mudam os avos (datas AAAA-MM-DD). */
export interface ThirteenthServiceInput {
    startDate?: string;
    endDate?: string;
    /** Afastamentos com prejuízo de vencimentos. */
    unpaidPeriods?: { start: string; end: string }[];
}

export interface ThirteenthTwelfths {
    /** Meses que valem um avo (1 a 12). */
    countedMonths: number[];
    /** Dias de serviço de cada mês, de janeiro a dezembro. */
    servedDays: number[];
    /** Ano inteiro trabalhado; ter 12 avos não basta quando houve ingresso, saída ou afastamento. */
    complete: boolean;
    /** Quantos meses tiveram algum dia de serviço. */
    servedMonths: number;
    /** Último mês com algum dia de serviço no exercício. */
    lastServedMonth: number;
}

const DAY = 86_400_000;

/**
 * Avos do 13º: um por mês com o mínimo de dias de serviço (LC nº 644/1989, art. 2º, § 2º),
 * sem os afastamentos com prejuízo de vencimentos (art. 3º).
 */
export function countThirteenthTwelfths(
    year: number,
    input: ThirteenthServiceInput,
    minDays: number,
): ThirteenthTwelfths {
    const yearStart = Date.UTC(year, 0, 1);
    const yearEnd = Date.UTC(year, 11, 31);
    const start = input.startDate ? parseUtcDate(input.startDate, 'o ingresso').getTime() : yearStart;
    const end = input.endDate ? parseUtcDate(input.endDate, 'o último dia de serviço').getTime() : yearEnd;
    if (start > yearEnd) throw new Error(`13º: o ingresso precisa ser até 31/12/${year}.`);
    if (input.endDate && (end < yearStart || end > yearEnd)) throw new Error(`13º: o último dia de serviço precisa estar em ${year}.`);
    if (end < start) throw new Error('13º: o último dia de serviço não pode ser anterior ao ingresso.');
    const unpaid = (input.unpaidPeriods ?? []).map(period => {
        if (!period.start || !period.end) throw new Error('13º: informe o início e o fim do afastamento sem vencimentos.');
        const from = parseUtcDate(period.start, 'o início do afastamento').getTime();
        const to = parseUtcDate(period.end, 'o fim do afastamento').getTime();
        if (to < from) throw new Error('13º: o fim do afastamento não pode ser anterior ao início.');
        return { from, to };
    });

    const countedMonths: number[] = [];
    const servedDays: number[] = [];
    let servedMonths = 0;
    let lastServedMonth = 0;
    for (let month = 1; month <= 12; month += 1) {
        const last = Math.min(end, Date.UTC(year, month, 0));
        let served = 0;
        for (let day = Math.max(start, Date.UTC(year, month - 1, 1)); day <= last; day += DAY) {
            if (!unpaid.some(period => day >= period.from && day <= period.to)) served += 1;
        }
        servedDays.push(served);
        if (served > 0) {
            servedMonths += 1;
            lastServedMonth = month;
        }
        if (served >= minDays) countedMonths.push(month);
    }
    const complete = servedDays.reduce((total, days) => total + days, 0) === (yearEnd - yearStart) / DAY + 1;
    return { countedMonths, servedDays, complete, servedMonths, lastServedMonth };
}
