import type { DailiesAbroadInput, DailiesAbroadMemory, DailiesConfig } from '../types';
import {
    resolveDailiesDailyRate,
    resolveDailiesEmbarkationAdditional,
    resolveRateKeyCandidates,
    type ResolveDailyRateInput,
} from './dailiesRules';

const round2 = (value: number) => Math.round(value * 100) / 100;

export const formatUsd = (value: number) => value.toLocaleString('pt-BR', { style: 'currency', currency: 'USD' });

export const isDailiesAbroad = (input: DailiesAbroadInput | undefined, config: DailiesConfig | undefined): boolean =>
    Boolean(input?.ativo && config?.abroad);

/** Mantém só números válidos e não negativos; lançamento sem viagem ao exterior vira undefined. */
export const normalizeDailiesAbroad = (value: unknown): DailiesAbroadInput | undefined => {
    if (!value || typeof value !== 'object' || (value as DailiesAbroadInput).ativo !== true) return undefined;
    const input = value as DailiesAbroadInput;
    const amount = (field: 'dias' | 'cotacao' | 'diasDescAlimentacao' | 'diasDescTransporte') => {
        const number = Number(input[field]);
        return Number.isFinite(number) && number > 0 ? { [field]: number } : {};
    };
    return { ativo: true, ...amount('dias'), ...amount('cotacao'), ...amount('diasDescAlimentacao'), ...amount('diasDescTransporte') };
};

/** A mesma configuração de diárias, com a tabela em dólar no lugar da nacional. */
export const getAbroadDailiesConfig = (config: DailiesConfig): DailiesConfig => {
    const abroad = config.abroad!;
    return {
        ...config,
        rates: abroad.rates,
        embarkationAdditional: abroad.embarkationCurrency === 'USD'
            ? abroad.embarkationAdditional ?? { completo: 0, metade: 0 }
            : { completo: 0, metade: 0 },
        derivedFromMinister: config.derivedFromMinister
            ? { ...config.derivedFromMinister, enabled: false, ministerPerDiem: abroad.ministerPerDiem }
            : undefined,
        externalGloss: abroad.externalGloss,
        rateReductions: config.rateReductions?.filter(item => abroad.reductionIds?.includes(item.id)),
    };
};

/** Diária por dia no exterior, em dólar. Zero indica que a tabela não prevê a função. */
export const resolveAbroadDailyRate = (
    config: DailiesConfig,
    input: Omit<ResolveDailyRateInput, 'dailiesConfig' | 'documentedRegularRate' | 'documentedRateFromTable'>
): number => {
    const view = getAbroadDailiesConfig(config);
    if (input.foraDaCarreira && !input.assessoramentoMagistrado && !input.equipeTrabalho) {
        // Quem vem de fora só tem a função: não usa o último cargo escolhido no formulário.
        const [key] = resolveRateKeyCandidates('', input.funcao, input.hasCommissionRole, true);
        if (key?.startsWith('fc') && !(view.rates[key] > 0)) return 0;
    }
    return resolveDailiesDailyRate({ ...input, dailiesConfig: view });
};

/** Adicional de embarque da viagem ao exterior, na moeda que a norma do órgão define. */
export const resolveAbroadEmbarkation = (
    config: DailiesConfig,
    embarkationType: 'nenhum' | 'metade' | 'completo',
    trechosTransporte?: string[]
): { usd: number; brl: number } => {
    const currency = config.abroad?.embarkationCurrency;
    if (!currency) return { usd: 0, brl: 0 };
    const value = resolveDailiesEmbarkationAdditional({
        dailiesConfig: currency === 'USD' ? getAbroadDailiesConfig(config) : config,
        embarkationType,
        trechosTransporte,
    });
    return currency === 'USD' ? { usd: value, brl: 0 } : { usd: 0, brl: value };
};

interface AbroadTotalsInput {
    dias: number;
    valorUnitarioUsd: number;
    embarque: { usd: number; brl: number };
    glossFraction: number;
    cotacao?: number;
    descAlim: number;
    descTransp: number;
}

/** No exterior não há meia diária no retorno nem limite da LDO, que vale no território nacional. */
export const calculateAbroadTotals = (input: AbroadTotalsInput): DailiesAbroadMemory => {
    const diariasUsd = round2(input.dias * input.valorUnitarioUsd);
    const glosaUsd = round2(diariasUsd * Math.min(1, Math.max(0, input.glossFraction)));
    const embarqueUsd = input.dias > 0 ? input.embarque.usd : 0;
    const cotacao = input.cotacao && input.cotacao > 0 ? input.cotacao : undefined;
    const active = Boolean(cotacao) && input.dias > 0;
    const toBrl = (value: number) => active ? round2(value * cotacao!) : 0;
    const diariasBrl = toBrl(diariasUsd);
    const glosaBrl = toBrl(glosaUsd);
    const embarqueBrl = active ? round2(toBrl(embarqueUsd) + input.embarque.brl) : 0;
    const descAlim = active ? round2(input.descAlim) : 0;
    const descTransp = active ? round2(input.descTransp) : 0;
    return {
        dias: input.dias,
        valorUnitarioUsd: input.valorUnitarioUsd,
        diariasUsd,
        embarqueUsd,
        glosaUsd,
        totalUsd: round2(diariasUsd + embarqueUsd - glosaUsd),
        ...(cotacao ? { cotacao } : {}),
        diariasBrl,
        embarqueBrl,
        glosaBrl,
        descAlim,
        descTransp,
        totalBrl: round2(Math.max(0, diariasBrl + embarqueBrl - glosaBrl - descAlim - descTransp)),
    };
};
