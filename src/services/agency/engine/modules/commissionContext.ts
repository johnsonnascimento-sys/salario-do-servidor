import type { IAgencyCalculationParams } from '../types';
import { isCommissionCargoCode, resolveCommissionPay } from './commissionCalculations';
import { resolveOrgCapabilities } from '../../../config/orgCapabilities';
import { resolveCommissionGasSelection } from './commissionGas';

export function applyCommissionProfile(params: IAgencyCalculationParams): IAgencyCalculationParams {
    if (!params.commissionProfile) return params;
    return {
        ...params,
        cargo: '',
        padrao: '',
        aqTituloPerc: 0,
        aqTreinoPerc: 0,
        aqTituloVR: 0,
        aqTreinoVR: 0,
        vpni_lei: 0,
        vpni_decisao: 0,
        ats: 0,
        gratEspecificaTipo: resolveCommissionGasSelection(params.agencyConfig, params.commissionProfile, params.funcao) ?? '0',
        gratEspecificaValor: 0,
        recebeAbono: false,
        abonoPermanencia: 0,
        pssSobreFC: false,
        incidirPSSGrat: false,
        incluirAbonoLicenca: false,
        funprespParticipacao: 'nao',
        pensionRetroEntries: undefined,
        transporteIndenizacaoAtivo: resolveOrgCapabilities(params.agencyConfig).transportIndemnity.allowCommissionedAdHoc && params.transporteIndenizacaoAtivo,
    };
}

export function requireCommissionOriginIncluded(params: IAgencyCalculationParams, benefit: 'vacation' | 'thirteenth') {
    const profile = params.commissionProfile;
    const versions = params.agencyConfig?.commission?.versions;
    if (profile?.kind !== 'external' || profile.payment !== 'judiciary' ||
        (isCommissionCargoCode(params.funcao, versions) && profile.cjOption === 'full')) return false;
    const label = benefit === 'vacation' ? 'Férias' : '13º salário';
    const confirmed = benefit === 'vacation' ? profile.vacationPaysOriginRemuneration : profile.thirteenthPaysOriginRemuneration;
    const organLabel = resolveOrgCapabilities(params.agencyConfig).career.normativeProfile === 'mpu' ? 'MPU' : 'Judiciário';
    if (typeof confirmed !== 'boolean') {
        throw new Error(`${label} pendente: informe se a remuneração de origem compõe esta verba na folha do ${organLabel}.`);
    }
    return confirmed;
}

export function resolveCommissionAlternativePay(params: IAgencyCalculationParams, funcao: string, competencia = params.competencia) {
    const code = funcao.toLowerCase();
    const current = params.funcao.toLowerCase();
    const versions = params.agencyConfig?.commission?.versions;
    const targetVersions = (versions || []).filter(version =>
        (!competencia || (version.validFrom <= `${competencia}-01` && (!version.validTo || `${competencia}-01` < version.validTo)))
    );
    const activeVersion = targetVersions[0] ?? versions?.[0];
    if (activeVersion) {
        const sameCj = Object.prototype.hasOwnProperty.call(activeVersion.cjIntegral, code)
            && Object.prototype.hasOwnProperty.call(activeVersion.cjIntegral, current);
        const sameFc = Object.prototype.hasOwnProperty.call(activeVersion.fc, code)
            && Object.prototype.hasOwnProperty.call(activeVersion.fc, current);
        if (!sameCj && !sameFc) return undefined;
    } else if (!/^(cj|cc|cne|fc)/.test(code) || isCommissionCargoCode(code) !== isCommissionCargoCode(current)) {
        return undefined;
    }
    return resolveCommissionPay({ ...params, funcao: code, competencia });
}
