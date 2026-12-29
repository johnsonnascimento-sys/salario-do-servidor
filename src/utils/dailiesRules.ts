import { DailiesConfig, type DiariasAutoridadeAssistida } from '../types';
import { resolveDailiesCapabilities } from '../services/config/orgCapabilities';
import {
    countDeductibleDaysInRange,
    countCalendarDaysInRange,
    enumerateDaysInRange,
    summarizeDailiesPeriodMode,
    summarizeDailiesRange,
    type DailiesDiscountRules,
    type DailiesPeriodModeSummary,
    type DailiesRangeSummary,
    type RangeDayInfo,
} from './dailiesCalendar';

export { applyLdoCapToDailiesGross } from './dailiesCap';

export {
    countCalendarDaysInRange,
    countDeductibleDaysInRange,
    enumerateDaysInRange,
    summarizeDailiesPeriodMode,
    summarizeDailiesRange,
    type DailiesDiscountRules,
    type DailiesPeriodModeSummary,
    type DailiesRangeSummary,
    type DiariasAutoridadeAssistida,
    type RangeDayInfo,
};

interface ResolveDiscountDaysInput {
    mode: 'periodo' | 'manual';
    startDate: string;
    endDate: string;
    manualFoodDays: number;
    manualTransportDays: number;
    applyFoodDiscount: boolean;
    applyTransportDiscount: boolean;
    fallbackDays: number;
    rules: DailiesDiscountRules;
}

export interface ResolveDailyRateInput {
    documentedRegularRate?: number;
    dailiesConfig: DailiesConfig | undefined;
    cargo: string;
    funcao?: string;
    hasCommissionRole?: boolean;
    /** Quem vem de fora da carreira recebe pela FC. Na carreira, a FC não muda a diária do cargo. */
    foraDaCarreira?: boolean;
    assessoramentoMagistrado?: boolean;
    acompanhamentoIntegral?: boolean;
    autoridadeAssistida?: DiariasAutoridadeAssistida;
    reducoes?: string[];
    /** O valor documentado veio da tabela do órgão, e não do contracheque: aceita as reduções da viagem. */
    documentedRateFromTable?: boolean;
    equipeTrabalho?: boolean;
    equipeTrabalhoMaiorCargo?: string;
}

interface ResolveEmbarkationInput {
    dailiesConfig: DailiesConfig | undefined;
    embarkationType: 'nenhum' | 'metade' | 'completo';
    trechosTransporte?: string[];
    reducoes?: string[];
    /** Cidades de destino, só nos órgãos que pagam o adicional por cidade. */
    cidades?: number;
}

const round2 = (value: number) => Math.round(value * 100) / 100;

const normalizeKey = (value: string) =>
    String(value || '')
        .trim()
        .toLowerCase()
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '');

const pickCaseInsensitive = (values: Record<string, number> | undefined, keyCandidates: string[]): number | null => {
    if (!values) return null;

    const normalizedMap = new Map(
        Object.entries(values).map(([key, value]) => [normalizeKey(key), Number(value)])
    );

    for (const key of keyCandidates) {
        const normalized = normalizeKey(key);
        if (!normalized) continue;
        const value = normalizedMap.get(normalized);
        if (Number.isFinite(value)) return Number(value);
    }

    return null;
};

export const resolveRateKeyCandidates = (
    cargo: string,
    funcao?: string,
    hasCommissionRole?: boolean,
    foraDaCarreira?: boolean
): string[] => {
    const candidates: string[] = [];
    const rawFuncao = normalizeKey(funcao || '');
    const cleanFuncao = rawFuncao.replace(/[\s\-_]/g, '');
    const isCommission = Boolean(
        hasCommissionRole ||
        cleanFuncao.startsWith('cj') ||
        cleanFuncao.startsWith('cc') ||
        cleanFuncao === 'cne'
    );

    if (isCommission) {
        if (cleanFuncao) {
            candidates.push(cleanFuncao);
        }
        candidates.push('cj', 'cc', 'cargo_comissao', 'comissao');
    } else if (cleanFuncao && foraDaCarreira) {
        candidates.push(cleanFuncao);
    }

    const normalizedCargo = normalizeKey(cargo);
    if (normalizedCargo.includes('desembargador')) {
        candidates.push('desembargador', 'juiz', 'magistrado');
    } else if (normalizedCargo.includes('substituto')) {
        candidates.push('juiz_substituto', 'juiz', 'magistrado');
    } else if (normalizedCargo.includes('juiz') || normalizedCargo.includes('magistrado')) {
        candidates.push('juiz_titular', 'juiz', 'magistrado');
    } else if (normalizedCargo.includes('analista')) {
        candidates.push('analista', 'analista_judiciario');
    } else if (normalizedCargo.includes('tecnico')) {
        candidates.push('tecnico', 'tecnico_judiciario');
    } else if (normalizedCargo.includes('auxiliar')) {
        candidates.push('auxiliar', 'auxiliar_judiciario');
    } else if (normalizedCargo) {
        candidates.push(normalizedCargo);
    }
    if (cleanFuncao) candidates.push(cleanFuncao);

    return Array.from(new Set(candidates));
};

/** Troca a tabela do órgão pela do destino marcado (ex.: cidade de até 200 mil habitantes). */
const withDestinationTable = (config: DailiesConfig | undefined, reducoes?: string[]): DailiesConfig | undefined => {
    const table = config?.rateReductions?.find(item => item.rates && reducoes?.includes(item.id));
    return !config || !table ? config : {
        ...config,
        rates: table.rates!,
        embarkationAdditional: table.embarkationAdditional ?? config.embarkationAdditional,
        rateReductions: config.rateReductions!.filter(item => item !== table),
    };
};

export const resolveAssistedAuthorityDailyRate = (
    dailiesConfig: DailiesConfig | undefined,
    autoridade?: DiariasAutoridadeAssistida,
    acompanhamentoIntegral?: boolean,
    reducoes?: string[]
): { authorityRate: number; serverRate: number; authorityLabel: string; percentage: number } => {
    if (reducoes) return resolveAssistedAuthorityDailyRate(withDestinationTable(dailiesConfig, reducoes), autoridade, acompanhamentoIntegral);
    const derived = dailiesConfig?.derivedFromMinister;
    const ministerPerDiem = Math.max(0, Number(derived?.ministerPerDiem || 0));
    // Zero no cadastro: o órgão não tem percentual maior para o acompanhamento integral.
    const assistRatio = acompanhamentoIntegral && derived?.fullTimeAccompanimentPercentage !== 0
        ? Number(derived?.fullTimeAccompanimentPercentage ?? 0)
        : Number(derived?.assistancePercentage ?? 0);

    const dailiesCap = resolveDailiesCapabilities(dailiesConfig);
    const usesStmProfile = dailiesCap.normProfile === 'stm' ||
        autoridade === 'ministro_stm' ||
        autoridade === 'juiz_militar';
    const usesMpuProfile = dailiesCap.normProfile === 'mpu' ||
        autoridade === 'pgr_subprocurador' ||
        autoridade === 'procurador_regional' ||
        autoridade === 'procurador_republica';
    const configuredAuthority = autoridade
        ? dailiesCap.assistedAuthorities.find(item => item.id === autoridade)
        : undefined;

    let authorityRate: number;
    let authorityLabel: string;

    if (usesMpuProfile && (
        autoridade === 'pgr_subprocurador' ||
        autoridade === 'procurador_regional' ||
        autoridade === 'procurador_republica' ||
        !autoridade
    )) {
        const effectiveMpuAuthority = autoridade || 'pgr_subprocurador';
        const rateKey = configuredAuthority?.rateKey ?? (
            effectiveMpuAuthority === 'pgr_subprocurador' ? 'pgr'
                : effectiveMpuAuthority === 'procurador_regional' ? 'procurador_regional'
                    : 'procurador_republica'
        );
        const pct = Number(derived?.ratesPercentages?.[rateKey] ?? configuredAuthority?.defaultPercentage ?? 0);
        const nominal = dailiesConfig?.rates?.[rateKey];
        authorityRate = typeof nominal === 'number' && Number.isFinite(nominal) && nominal > 0
            ? round2(nominal)
            : round2(ministerPerDiem * pct);
        authorityLabel = configuredAuthority?.label ?? (
            effectiveMpuAuthority === 'pgr_subprocurador' ? 'PGR / PG de Ramo / Subprocurador-Geral'
                : effectiveMpuAuthority === 'procurador_regional' ? 'Procurador Regional / Procurador de Justiça'
                    : 'Procurador da República / Trabalho / Promotor'
        );
    } else if (configuredAuthority?.rateKey) {
        const nominal = Number(dailiesConfig?.rates?.[configuredAuthority.rateKey] ?? 0);
        const pct = Number(derived?.ratesPercentages?.[configuredAuthority.rateKey] ?? 0);
        authorityRate = nominal > 0 ? round2(nominal) : round2(ministerPerDiem * pct);
        authorityLabel = configuredAuthority.label;
    } else if (autoridade === 'ministro_stm') {
        authorityRate = ministerPerDiem;
        authorityLabel = 'Ministro do STM';
    } else if (autoridade === 'ministro_cjf') {
        authorityRate = ministerPerDiem;
        authorityLabel = 'Ministro / Membro do CJF';
    } else if (autoridade === 'desembargador_trf') {
        const desembargadorPct = Number(derived?.ratesPercentages?.desembargador ?? 0);
        authorityRate = round2(ministerPerDiem * desembargadorPct);
        authorityLabel = 'Desembargador Federal / Membro do TRF';
    } else if (autoridade === 'juiz_militar' || (autoridade === 'juiz_federal' && usesStmProfile)) {
        const juizPct = derived?.ratesPercentages?.juiz_titular !== undefined
            ? Number(derived.ratesPercentages.juiz_titular)
            : derived?.ratesPercentages?.juiz !== undefined
                ? Number(derived.ratesPercentages.juiz)
                : 0;
        authorityRate = round2(ministerPerDiem * juizPct);
        authorityLabel = 'Juiz Federal da Justiça Militar / Substituto';
    } else if (autoridade === 'juiz_federal') {
        const juizPct = derived?.ratesPercentages?.juiz_titular !== undefined
            ? Number(derived.ratesPercentages.juiz_titular)
            : derived?.ratesPercentages?.juiz !== undefined
                ? Number(derived.ratesPercentages.juiz)
                : 0;
        authorityRate = round2(ministerPerDiem * juizPct);
        authorityLabel = 'Juiz Federal / Juiz Federal Substituto';
    } else if (usesStmProfile) {
        authorityRate = ministerPerDiem;
        authorityLabel = 'Ministro do STM';
    } else {
        const desembargadorPct = Number(derived?.ratesPercentages?.desembargador ?? 0);
        authorityRate = round2(ministerPerDiem * desembargadorPct);
        authorityLabel = 'Desembargador Federal / Membro do TRF';
    }

    return {
        authorityRate,
        serverRate: derived?.truncateCents ? Math.floor(authorityRate * assistRatio * 100 + 1e-6) / 100 : round2(authorityRate * assistRatio),
        authorityLabel,
        percentage: assistRatio
    };
};

export const resolveDailiesDailyRate = ({
    dailiesConfig: baseConfig,
    cargo,
    funcao,
    hasCommissionRole,
    foraDaCarreira,
    assessoramentoMagistrado,
    acompanhamentoIntegral,
    autoridadeAssistida,
    reducoes,
    equipeTrabalho,
    equipeTrabalhoMaiorCargo,
    documentedRegularRate,
    documentedRateFromTable
}: ResolveDailyRateInput): number => {
    const dailiesConfig = withDestinationTable(baseConfig, reducoes);
    const cleanFuncao = normalizeKey(funcao || '').replace(/[\s\-_]/g, '');
    const isCommission = hasCommissionRole ?? Boolean(cleanFuncao && (cleanFuncao.startsWith('cj') || cleanFuncao.startsWith('cc') || cleanFuncao === 'cne'));
    const fallbackCandidates = resolveRateKeyCandidates(cargo, funcao, isCommission, foraDaCarreira);

    const derived = dailiesConfig?.derivedFromMinister;
    const ministerPerDiem = derived?.enabled ? Math.max(0, Number(derived.ministerPerDiem || 0)) : 0;

    const calculateRateForCandidates = (candidates: string[]): number => {
        const fallback = pickCaseInsensitive(dailiesConfig?.rates, candidates) ?? 0;
        if (!derived?.enabled || ministerPerDiem <= 0) {
            return Math.max(0, fallback);
        }
        const percentage = pickCaseInsensitive(derived.ratesPercentages, candidates) ?? 0;
        if (percentage <= 0) {
            return Math.max(0, fallback);
        }
        return round2(ministerPerDiem * percentage);
    };

    const regularRate = documentedRegularRate ?? calculateRateForCandidates(fallbackCandidates);

    const isMagistrate = fallbackCandidates.some((c) =>
        ['desembargador', 'juiz_titular', 'juiz_substituto', 'juiz', 'magistrado'].includes(c)
    );

    const reductionFactor = (dailiesConfig?.rateReductions ?? [])
        .filter(item => reducoes?.includes(item.id) && !(item.serverOnly && isMagistrate) && item.factor > 0 && item.factor <= 1)
        .reduce((factor, item) => factor * item.factor, 1);
    const keepsDocumented = documentedRegularRate !== undefined && !documentedRateFromTable;
    const reduce = (rate: number) => reductionFactor === 1 ? rate : round2(rate * reductionFactor);

    if (!isMagistrate && assessoramentoMagistrado) {
        return reduce(resolveAssistedAuthorityDailyRate(
            dailiesConfig,
            autoridadeAssistida,
            acompanhamentoIntegral
        ).serverRate);
    }

    if (!isMagistrate && equipeTrabalho && equipeTrabalhoMaiorCargo) {
        const teamCandidates = resolveRateKeyCandidates(equipeTrabalhoMaiorCargo, equipeTrabalhoMaiorCargo);
        const teamRate = calculateRateForCandidates(teamCandidates);
        return keepsDocumented
            ? Math.max(regularRate, reduce(teamRate)) : reduce(Math.max(regularRate, teamRate));
    }

    return keepsDocumented ? regularRate : reduce(regularRate);
};

/** Limite da LDO por diária na competência da folha. Sem limite anterior cadastrado, vale sempre o atual. */
export const resolveDailiesPerDiemLimit = (dailiesConfig: DailiesConfig | undefined, competencia?: string): number => {
    const cap = dailiesConfig?.ldoCap;
    const earlier = competencia ? (cap?.earlierLimits ?? []).filter(item => competencia <= item.validTo)
        .sort((a, b) => a.validTo.localeCompare(b.validTo))[0] : undefined;
    return Math.max(0, Number(earlier?.perDiemLimit ?? cap?.perDiemLimit) || 0);
};

export const resolveDailiesEmbarkationAdditional = ({
    dailiesConfig: baseConfig,
    embarkationType,
    trechosTransporte,
    reducoes,
    cidades
}: ResolveEmbarkationInput): number => {
    const dailiesConfig = withDestinationTable(baseConfig, reducoes);
    const times = dailiesConfig?.embarkationPerCity ? Math.max(1, Math.floor(Number(cidades) || 1)) : 1;
    const fallbackCompleto = Number(dailiesConfig?.embarkationAdditional?.completo ?? 0);
    const fallbackMetade = Number(dailiesConfig?.embarkationAdditional?.metade ?? 0);

    const derived = dailiesConfig?.derivedFromMinister;
    const ministerPerDiem = derived?.enabled ? Math.max(0, Number(derived.ministerPerDiem || 0)) : 0;
    const fullPercentage = derived?.enabled ? Math.max(0, Number(derived.embarkationPercentageFull || 0)) : 0;
    const halfPercentage = derived?.enabled
        ? (derived.embarkationPercentageHalf !== undefined
            ? Math.max(0, Number(derived.embarkationPercentageHalf || 0))
            : fullPercentage / 2)
        : 0;

    const fullValue = (derived?.enabled && ministerPerDiem > 0 && fullPercentage > 0)
        ? round2(ministerPerDiem * fullPercentage)
        : Math.max(0, fallbackCompleto);

    const halfValue = (derived?.enabled && ministerPerDiem > 0 && halfPercentage > 0)
        ? round2(ministerPerDiem * halfPercentage)
        : Math.max(0, fallbackMetade);

    if (Array.isArray(trechosTransporte)) {
        const count = Math.min(4, Math.max(0, trechosTransporte.length));
        if (count === 0) return 0;
        if (count === 4) return fullValue;
        if (count === 2) return halfValue;
        return round2(fullValue * (count / 4));
    }

    if (embarkationType === 'nenhum') return 0;
    if (embarkationType === 'metade') return round2(halfValue * times);
    if (embarkationType === 'completo') return round2(fullValue * times);

    return 0;
};

export const resolveDailiesDiscountRules = (
    dailiesConfig: DailiesConfig | undefined,
    fallbackDivisor: number
): DailiesDiscountRules => {
    // Zero indica divisor não cadastrado: o motor avisa e a tela não estima o desconto.
    const fallback = Number.isFinite(fallbackDivisor) && fallbackDivisor > 0 ? fallbackDivisor : 0;
    const rules = dailiesConfig?.discountRules;
    const foodDivisorRaw = Number(rules?.foodDivisor);
    const transportDivisorRaw = Number(rules?.transportDivisor);
    const foodDivisor = Number.isFinite(foodDivisorRaw) && foodDivisorRaw > 0 ? foodDivisorRaw : fallback;
    const transportDivisor = Number.isFinite(transportDivisorRaw) && transportDivisorRaw > 0 ? transportDivisorRaw : fallback;

    return {
        foodDivisor,
        transportDivisor,
        excludeWeekendsAndHolidays: Boolean(rules?.excludeWeekendsAndHolidays),
        holidays: Array.isArray(rules?.holidays) ? rules!.holidays : [],
        halfDailyOnBusinessReturnDay: Boolean(rules?.halfDailyOnBusinessReturnDay),
        halfDiscountOnBusinessReturnDay: Boolean(rules?.halfDiscountOnBusinessReturnDay),
        holidayCalendarLabel: rules?.holidayCalendarLabel,
        holidayCalendarReference: rules?.holidayCalendarReference,
        holidayCalendarVersion: rules?.holidayCalendarVersion
    };
};

export const resolveDailiesDiscountDays = ({
    mode,
    startDate,
    endDate,
    manualFoodDays,
    manualTransportDays,
    applyFoodDiscount,
    applyTransportDiscount,
    fallbackDays,
    rules
}: ResolveDiscountDaysInput) => {
    const normalizedFallbackDays = Math.max(0, Number(fallbackDays) || 0);
    const normalizedManualFoodDays = Math.max(0, Number(manualFoodDays) || 0);
    const normalizedManualTransportDays = Math.max(0, Number(manualTransportDays) || 0);

    if (mode === 'manual') {
        return {
            foodDays: applyFoodDiscount ? normalizedManualFoodDays : 0,
            transportDays: applyTransportDiscount ? normalizedManualTransportDays : 0
        };
    }

    const autoDays = countDeductibleDaysInRange(startDate, endDate, rules);
    const resolvedAutoDays = autoDays !== null ? autoDays : normalizedFallbackDays;

    return {
        foodDays: applyFoodDiscount ? resolvedAutoDays : 0,
        transportDays: applyTransportDiscount ? resolvedAutoDays : 0
    };
};

export const calculateOwnVehicleIndemnity = (
    kmInput: number,
    ownVehicle?: DailiesConfig['ownVehicle']
) => {
    const kmInformado = Math.max(0, Number(kmInput) || 0);
    if (!ownVehicle?.enabled || kmInformado <= 0 || !Number.isFinite(ownVehicle.ratePerKm) || ownVehicle.ratePerKm <= 0) {
        return {
            kmInformado,
            kmConsiderado: 0,
            ratePerKm: Number(ownVehicle?.ratePerKm ?? 0),
            maxKmPerTrip: ownVehicle?.maxKmPerTrip,
            capped: false,
            valor: 0,
        };
    }
    const maxKm = typeof ownVehicle.maxKmPerTrip === 'number' && Number.isFinite(ownVehicle.maxKmPerTrip) && ownVehicle.maxKmPerTrip > 0
        ? ownVehicle.maxKmPerTrip
        : undefined;
    const kmConsiderado = maxKm !== undefined ? Math.min(kmInformado, maxKm) : kmInformado;
    return {
        kmInformado,
        kmConsiderado,
        ratePerKm: ownVehicle.ratePerKm,
        maxKmPerTrip: maxKm,
        capped: maxKm !== undefined && kmInformado > maxKm,
        valor: round2(kmConsiderado * ownVehicle.ratePerKm),
    };
};
