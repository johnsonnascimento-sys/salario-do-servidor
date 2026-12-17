import type { CourtConfig } from '../../../../types';
import type { ExternalCommissionProfile } from '../../../../types/commissionProfile';
import { resolveOrgCapabilities } from '../../../config/orgCapabilities';

export function resolveCommissionGasReference(
    config: CourtConfig | undefined, profile: ExternalCommissionProfile | undefined, functionCode: string,
) {
    const rule = config?.commission?.gas;
    if (!rule?.source?.trim() || config?.commission?.enabled !== true) return undefined;
    if (profile?.kind !== 'exclusive_cj' && (profile?.kind !== 'external' || profile.originLink !== 'statutory')) return undefined;
    return rule.references?.find(reference => reference.functions?.includes(functionCode.toLowerCase()));
}

export function resolveCommissionGasSelection(
    config: CourtConfig | undefined, profile: ExternalCommissionProfile | undefined, functionCode: string,
) {
    const designation = profile?.gasDesignation;
    if (!designation || designation.functionCode !== functionCode || !resolveCommissionGasReference(config, profile, functionCode)) return;
    if (designation.type === 'gas' || designation.type === 'gas_pesquisa') return designation.type;
}

export function commissionGasOptions(config: CourtConfig | undefined) {
    return resolveOrgCapabilities(config).specificGratification.options.filter(type => type === 'gas' || type === 'gas_pesquisa');
}
