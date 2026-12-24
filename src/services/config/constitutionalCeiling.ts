import type {
    ConstitutionalCeilingReference,
    ConstitutionalCeilingSubcapConfig,
    ConstitutionalCeilingSubcapVersion,
    ConstitutionalCeilingVersion,
    EffectiveConstitutionalCeiling,
} from '../../types/constitutionalCeiling';

const isIsoDate = (value: unknown): value is string => {
    if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
    const date = new Date(value);
    return Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === value;
};

const isHttpsSource = (value: unknown): boolean => {
    if (typeof value !== 'string' || !/^https:\/\/\S+$/i.test(value)) return false;
    try {
        return new URL(value).protocol === 'https:';
    } catch {
        return false;
    }
};

export function resolveConstitutionalCeiling(
    reference: ConstitutionalCeilingReference | undefined,
    year: number,
    month: number,
): ConstitutionalCeilingVersion | undefined {
    if (!Array.isArray(reference?.versions) || !Number.isInteger(year) || year < 1 || year > 9999 ||
        !Number.isInteger(month) || month < 1 || month > 12) return undefined;

    const competence = String(year).padStart(4, '0') + '-' + String(month).padStart(2, '0') + '-01';
    let applicable: ConstitutionalCeilingVersion | undefined;
    for (const version of reference.versions) {
        if (!version || !isIsoDate(version.valid_from) || !version.valid_from.endsWith('-01') ||
            (version.valid_to !== null && (!isIsoDate(version.valid_to) || version.valid_to < version.valid_from)) ||
            !Number.isFinite(version.amount) || version.amount <= 0 || !isHttpsSource(version.source)) return undefined;

        if (version.valid_from <= competence && (version.valid_to === null || competence <= version.valid_to)) {
            if (applicable) return undefined;
            applicable = version;
        }
    }
    return applicable;
}

/**
 * Resolves the effective constitutional ceiling for a competence, applying a declarative
 * state/sphere subcap when configured without ever exceeding the federal ceiling.
 */
export function resolveEffectiveConstitutionalCeiling(
    reference: ConstitutionalCeilingReference | undefined,
    subcap: ConstitutionalCeilingSubcapConfig | undefined,
    year: number,
    month: number,
): EffectiveConstitutionalCeiling | undefined {
    const federal = resolveConstitutionalCeiling(reference, year, month);
    if (!federal) return undefined;
    if (!subcap?.versions?.length) return federal;

    const competence = String(year).padStart(4, '0') + '-' + String(month).padStart(2, '0') + '-01';
    let applicable: ConstitutionalCeilingSubcapVersion | undefined;

    for (const version of subcap.versions) {
        if (
            !version ||
            !isIsoDate(version.valid_from) ||
            !version.valid_from.endsWith('-01') ||
            (version.valid_to !== null && (!isIsoDate(version.valid_to) || version.valid_to < version.valid_from)) ||
            typeof version.label !== 'string' ||
            !version.label.trim() ||
            !isHttpsSource(version.source)
        ) {
            return undefined;
        }
        const hasAmount = typeof version.amount === 'number' && Number.isFinite(version.amount) && version.amount > 0;
        const hasPct =
            typeof version.percentage_of_federal === 'number' &&
            Number.isFinite(version.percentage_of_federal) &&
            version.percentage_of_federal > 0 &&
            version.percentage_of_federal <= 1;
        if (!hasAmount && !hasPct) return undefined;

        if (version.valid_from <= competence && (version.valid_to === null || competence <= version.valid_to)) {
            if (applicable) return undefined;
            applicable = version;
        }
    }

    if (!applicable) return federal;

    const effectiveAmount =
        typeof applicable.amount === 'number' && Number.isFinite(applicable.amount) && applicable.amount > 0
            ? Math.min(federal.amount, applicable.amount)
            : Math.round(federal.amount * (applicable.percentage_of_federal as number) * 100) / 100;

    return {
        valid_from: applicable.valid_from,
        valid_to: applicable.valid_to,
        amount: effectiveAmount,
        source: applicable.source,
        isSubcap: true,
        subcapLabel: applicable.label.trim(),
        federalCeilingAmount: federal.amount,
        ...(applicable.pending_check ? { pendingCheck: applicable.pending_check } : {}),
    };
}
