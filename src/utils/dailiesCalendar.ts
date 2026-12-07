export interface DailiesDiscountRules {
    foodDivisor: number;
    transportDivisor: number;
    excludeWeekendsAndHolidays: boolean;
    holidays: string[];
    halfDailyOnBusinessReturnDay?: boolean;
    halfDiscountOnBusinessReturnDay?: boolean;
    holidayCalendarLabel?: string;
    holidayCalendarReference?: string;
    holidayCalendarVersion?: string;
}

export interface DailiesRangeSummary {
    totalDays: number;
    deductibleDays: number;
    excludedDays: number;
    weekendDays: number;
    weekdayHolidayDays: number;
    weekendHolidayDays: number;
    weekendExcludedDates: string[];
    holidayExcludedDates: string[];
}

export interface DailiesPeriodModeSummary extends DailiesRangeSummary {
    payableDays: number;
    discountDays: number;
    returnDate: string;
    returnDateIsWeekend: boolean;
    returnDateIsHoliday: boolean;
    returnDateIsBusinessDay: boolean;
    halfDailyApplied: boolean;
    halfDiscountApplied: boolean;
}

export interface RangeDayInfo {
    isoDate: string;
    dayNumber: number;
    dayOfWeek: number; // 0 = Dom, 6 = Sáb
    weekdayLabel: string;
    formattedDate: string;
    isWeekend: boolean;
}

const normalizeIsoDate = (value: string): string | null => {
    if (!value || !/^\d{4}-\d{2}-\d{2}$/.test(value)) {
        return null;
    }

    const [year, month, day] = value.split('-').map(Number);
    if (!Number.isFinite(year) || !Number.isFinite(month) || !Number.isFinite(day)) {
        return null;
    }

    const utcDate = new Date(Date.UTC(year, month - 1, day));
    const normalized = `${utcDate.getUTCFullYear()}-${String(utcDate.getUTCMonth() + 1).padStart(2, '0')}-${String(utcDate.getUTCDate()).padStart(2, '0')}`;
    return normalized === value ? value : null;
};

const toUtcDate = (isoDate: string) => {
    const [year, month, day] = isoDate.split('-').map(Number);
    return new Date(Date.UTC(year, month - 1, day));
};

const toIsoDate = (date: Date) =>
    `${date.getUTCFullYear()}-${String(date.getUTCMonth() + 1).padStart(2, '0')}-${String(date.getUTCDate()).padStart(2, '0')}`;

const round2 = (value: number) => Math.round(value * 100) / 100;

const buildHolidaySet = (rules: DailiesDiscountRules) =>
    new Set(
        (rules.holidays || [])
            .map(normalizeIsoDate)
            .filter((value): value is string => !!value)
    );

const resolveNormalizedRange = (startDate: string, endDate: string): { start: Date; end: Date } | null => {
    const normalizedStart = normalizeIsoDate(startDate);
    const normalizedEnd = normalizeIsoDate(endDate);
    if (!normalizedStart || !normalizedEnd) {
        return null;
    }

    let start = toUtcDate(normalizedStart);
    let end = toUtcDate(normalizedEnd);
    if (start.getTime() > end.getTime()) {
        [start, end] = [end, start];
    }

    return { start, end };
};

export const countCalendarDaysInRange = (
    startDate: string,
    endDate: string
): number | null => {
    const range = resolveNormalizedRange(startDate, endDate);
    if (!range) {
        return null;
    }

    let days = 0;
    const cursor = new Date(range.start.getTime());
    while (cursor.getTime() <= range.end.getTime()) {
        days += 1;
        cursor.setUTCDate(cursor.getUTCDate() + 1);
    }

    return days;
};

export const enumerateDaysInRange = (startDate: string, endDate: string): RangeDayInfo[] => {
    const range = resolveNormalizedRange(startDate, endDate);
    if (!range) return [];

    const weekdayShort = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'];
    const result: RangeDayInfo[] = [];
    const cursor = new Date(range.start.getTime());

    while (cursor.getTime() <= range.end.getTime()) {
        const isoDate = toIsoDate(cursor);
        const dayOfWeek = cursor.getUTCDay();
        const dayOfMonth = String(cursor.getUTCDate()).padStart(2, '0');
        const month = String(cursor.getUTCMonth() + 1).padStart(2, '0');
        result.push({
            isoDate,
            dayNumber: cursor.getUTCDate(),
            dayOfWeek,
            weekdayLabel: weekdayShort[dayOfWeek],
            formattedDate: `${dayOfMonth}/${month}`,
            isWeekend: dayOfWeek === 0 || dayOfWeek === 6
        });
        cursor.setUTCDate(cursor.getUTCDate() + 1);
    }

    return result;
};

export const summarizeDailiesRange = (
    startDate: string,
    endDate: string,
    rules: DailiesDiscountRules
): DailiesRangeSummary | null => {
    const range = resolveNormalizedRange(startDate, endDate);
    if (!range) {
        return null;
    }

    const holidays = buildHolidaySet(rules);

    let totalDays = 0;
    let deductibleDays = 0;
    let excludedDays = 0;
    let weekendDays = 0;
    let weekdayHolidayDays = 0;
    let weekendHolidayDays = 0;
    const weekendExcludedDates: string[] = [];
    const holidayExcludedDates: string[] = [];

    const cursor = new Date(range.start.getTime());
    while (cursor.getTime() <= range.end.getTime()) {
        totalDays += 1;

        const iso = toIsoDate(cursor);
        const dayOfWeek = cursor.getUTCDay();
        const isWeekend = dayOfWeek === 0 || dayOfWeek === 6;
        const isHoliday = holidays.has(iso);

        if (isWeekend) {
            weekendDays += 1;
        }

        if (isHoliday && isWeekend) {
            weekendHolidayDays += 1;
        } else if (isHoliday) {
            weekdayHolidayDays += 1;
        }

        const shouldSkip = rules.excludeWeekendsAndHolidays && (isWeekend || isHoliday);
        if (shouldSkip) {
            excludedDays += 1;
            if (isWeekend) {
                weekendExcludedDates.push(iso);
            }
            if (isHoliday) {
                holidayExcludedDates.push(iso);
            }
        } else {
            deductibleDays += 1;
        }

        cursor.setUTCDate(cursor.getUTCDate() + 1);
    }

    return {
        totalDays,
        deductibleDays,
        excludedDays,
        weekendDays,
        weekdayHolidayDays,
        weekendHolidayDays,
        weekendExcludedDates,
        holidayExcludedDates
    };
};

export const summarizeDailiesPeriodMode = (
    startDate: string,
    endDate: string,
    rules: DailiesDiscountRules
): DailiesPeriodModeSummary | null => {
    const range = resolveNormalizedRange(startDate, endDate);
    if (!range) {
        return null;
    }

    const summary = summarizeDailiesRange(startDate, endDate, rules);
    if (!summary) {
        return null;
    }

    const returnDate = toIsoDate(range.end);
    const returnDay = toUtcDate(returnDate).getUTCDay();
    const returnDateIsWeekend = returnDay === 0 || returnDay === 6;
    const returnDateIsHoliday = buildHolidaySet(rules).has(returnDate);
    const returnDateIsBusinessDay = !returnDateIsWeekend && !returnDateIsHoliday;
    const halfDailyApplied = Boolean(rules.halfDailyOnBusinessReturnDay && summary.totalDays > 0);
    const halfDiscountApplied = Boolean(
        rules.excludeWeekendsAndHolidays &&
        rules.halfDiscountOnBusinessReturnDay &&
        returnDateIsBusinessDay
    );

    const payableDays = Math.max(0, round2(summary.totalDays - (halfDailyApplied ? 0.5 : 0)));
    const discountDays = Math.max(0, round2(summary.deductibleDays - (halfDiscountApplied ? 0.5 : 0)));

    return {
        ...summary,
        payableDays,
        discountDays,
        returnDate,
        returnDateIsWeekend,
        returnDateIsHoliday,
        returnDateIsBusinessDay,
        halfDailyApplied,
        halfDiscountApplied
    };
};

export const countDeductibleDaysInRange = (
    startDate: string,
    endDate: string,
    rules: DailiesDiscountRules
): number | null => {
    const summary = summarizeDailiesRange(startDate, endDate, rules);
    return summary ? summary.deductibleDays : null;
};
