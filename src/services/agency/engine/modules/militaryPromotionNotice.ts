import type { MilitaryPromotionNoticeConfig } from '../../../../types/militaryActiveCredits';
import { centsToCurrency, roundHalfUpToCents } from '../decimalPrecision';

export interface MilitaryPromotionForecast {
    /** Data prevista no calendário; ausente quando o ano de ingresso não está nele. */
    date?: string;
    /** A competência da folha já alcançou o mês da promoção. */
    reached: boolean;
    /** Diferença mensal de padrão e RETP na tabela da competência. */
    monthlyGain: number;
}

/** Data prevista de promoção e efeito no padrão e no RETP. Só informa: não troca a graduação. */
export function forecastMilitaryPromotion(
    config: MilitaryPromotionNoticeConfig,
    admissionYear: number | undefined,
    competence: string,
    salaries: { from: number; to: number },
    gratificationRate: number,
): MilitaryPromotionForecast | undefined {
    if (admissionYear === undefined || !Number.isInteger(admissionYear) || admissionYear < 1900) return undefined;
    const date = [...config.schedule]
        .sort((a, b) => a.admitted_until_year - b.admitted_until_year)
        .find(item => admissionYear <= item.admitted_until_year)?.promotes_on;
    const total = (salary: number) => roundHalfUpToCents(salary) + roundHalfUpToCents(salary * gratificationRate);
    return {
        ...(date ? { date } : {}),
        reached: date !== undefined && competence >= date.slice(0, 7),
        monthlyGain: centsToCurrency(total(salaries.to) - total(salaries.from)),
    };
}
