import type { DailiesAbroadConfig } from '../../types';
import type { DailiesRulesConfig } from './typesDailies';

/** Sem fonte ou sem valor de referência, a opção de viagem ao exterior não aparece. */
export const mapDailiesAbroad = (rules: DailiesRulesConfig['abroad']): DailiesAbroadConfig | undefined => {
    if (!rules?.source || !(Number(rules.minister_per_diem) > 0) || !rules.rates) return undefined;
    return {
        source: rules.source,
        ministerPerDiem: Number(rules.minister_per_diem),
        rates: rules.rates,
        embarkationCurrency: rules.embarkation_currency,
        embarkationAdditional: rules.embarkation_additional,
        externalGloss: {
            hospedagem: Number(rules.external_gloss?.hospedagem ?? 0),
            alimentacao: Number(rules.external_gloss?.alimentacao ?? 0),
            transporte: Number(rules.external_gloss?.transporte ?? 0),
        },
        externalGlossLimit: rules.external_gloss_limit,
        reductionIds: rules.reduction_ids,
        notices: rules.notices,
        embarkationNotice: rules.embarkation_notice,
        discountNotice: rules.discount_notice,
        ...(rules.benefit_discounts === false ? { benefitDiscounts: false } : {}),
    };
};
