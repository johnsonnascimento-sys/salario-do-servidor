/**
 * Config Service - Exportações Públicas
 */

export { ConfigService, configService, ConfigLoadError, ConfigNotFoundError, OrgComingSoonError } from './ConfigService';
export { deepMerge, deepMergeMultiple } from './mergeConfig';
export { mapEffectiveConfigToCourtConfig } from './mapEffectiveConfig';
export { resolveOrgCapabilities, resolveDailiesCapabilities, normalizeAssistedAuthority } from './orgCapabilities';
export {
    BRANCH_TABS,
    STATE_BRANCH_TAB,
    FALLBACK_PUBLIC_ORG_CATALOG,
    listPublicOrgCatalog,
    sortOrgCatalogItems,
    filterOrgCatalogItems,
} from './orgCatalogService';
export type {
    GlobalConfig,
    PowerConfig,
    OrgConfig,
    EffectiveConfig,
    IRDeductionConfig,
    PSSTablesConfig,
    SalaryBasesConfig,
    AdjustmentScheduleConfig,
    GratificationPercentagesConfig,
    AQRulesConfig,
    BenefitsConfig,
} from './types';
