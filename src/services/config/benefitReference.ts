import type { CourtConfig } from '../../types';
import { MONTH_TOKEN_TO_INDEX, normalizeReferenceToken, pickBestMenuOptionByReference } from '../../utils/referenceDateUtils';
import { resolveOrgCapabilities } from './orgCapabilities';
import { validCompetence } from './monthlyRule';

export function transportAttendanceMaxDays(config: CourtConfig | undefined, competence: string | undefined): number {
    const from = resolveOrgCapabilities(config).benefits.transportByAttendanceFrom;
    if (!validCompetence(competence) || !from || `${competence}-01` < from) return 0;
    const [year, month] = competence.split('-').map(Number);
    return new Date(Date.UTC(year, month, 0)).getUTCDate();
}

export type BenefitValueMode = 'auto' | 'manual';

export function resolveBenefitValueMode(mode: BenefitValueMode | undefined, value: number | undefined): BenefitValueMode {
    if (mode === 'auto' || mode === 'manual') return mode;
    return typeof value === 'number' && Number.isFinite(value) && value > 0 ? 'manual' : 'auto';
}

const parseTransition = (label: string) => {
    const match = normalizeReferenceToken(label).match(/((?:19|20)\d{2})_([a-z]+)(\d{2})?/);
    const month = match ? MONTH_TOKEN_TO_INDEX[match[2]] : 0;
    return match && month ? { year: Number(match[1]), month, day: Number(match[3] ?? 1) } : undefined;
};

/** Uses the same tables and transition convention previously applied in the competence form. */
export function resolveBenefitReference(config: CourtConfig, competence?: string): {
    food: number; preschool: number; foodLabel?: string; missingWorkdays?: boolean;
} {
    const fallback = { food: config.values?.food_allowance ?? 0, preschool: config.values?.pre_school ?? 0 };
    if (!competence || !/^\d{4}-(0[1-9]|1[0-2])$/.test(competence)) return fallback;
    const [year, month] = competence.split('-').map(Number);
    const foodOptions = config.menus?.food_allowance ?? [];
    const preschoolOptions = config.menus?.preschool_allowance ?? [];
    const food = pickBestMenuOptionByReference(foodOptions, year, month)?.value ?? fallback.food;
    const preschool = pickBestMenuOptionByReference(preschoolOptions, year, month)?.value ?? fallback.preschool;
    const transitions = foodOptions.flatMap(option => {
        const parsed = parseTransition(option.label);
        return parsed ? [{ ...parsed, value: option.value }] : [];
    }).sort((a, b) => a.year - b.year || a.month - b.month || a.day - b.day);
    const index = transitions.findIndex(entry => entry.year === year && entry.month === month && entry.day > 1);
    if (index <= 0) return { food, preschool };
    const previous = transitions[index - 1].value;
    const current = transitions[index];
    const payrollDays = Number(config.payrollRules?.transportWorkdays) || 0;
    const oldDays = current.day + 1;
    const newDays = payrollDays - oldDays;
    if (Math.abs(previous - current.value) <= .009) return { food, preschool };
    if (!payrollDays) return { food, preschool, missingWorkdays: true };
    if (oldDays <= 0 || newDays <= 0) return { food, preschool };
    const tag = resolveOrgCapabilities(config).benefits.proportionalFoodLabelTag;
    return { food: Math.round(((previous * oldDays + current.value * newDays) / payrollDays) * 100) / 100, preschool,
        foodLabel: `AUXILIO-ALIMENTACAO PROPORCIONAL ${tag} (${oldDays}/${payrollDays} ANTIGO + ${newDays}/${payrollDays} NOVO)` };
}
