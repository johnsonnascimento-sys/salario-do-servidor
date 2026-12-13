import type { BaseComponents } from './modules/baseCalculations';
import type { IAgencyCalculationParams } from './types';
import { resolveCommissionWithholding } from './modules/commissionCalculations';
import { calculateGaacta } from './modules/gaactaCalculations';
import { calculateCompensatoryLeaves } from './modules/leaveCalculations';
import { calculateMonthlyPensionContext } from './modules/pensionContext';
import { hasPensionCeiling, roundPension } from './modules/pensionCalculations';
import { calculatePss } from '../../../core/calculations/taxUtils';
import { hasSpecificCreditSelection, selectedSpecificCreditParts, specificCreditParts, specificCreditReferenceId } from '../../../utils/specificCredits';

export async function resolveSpecificCreditAmounts(params: IAgencyCalculationParams, abono: number) {
    // Absent credits contribute zero to each composition. Keep the legacy Bagé
    // input in the check because it can still hold its days in licencaDias.
    if (!params.gaactaAtivo && !(params.licencaDias > 0) && !((params.licencaBage?.dias ?? 0) > 0)) {
        return { gaacta: 0, licencaAcervo: 0, licencaBage: 0 };
    }
    const leaves = await calculateCompensatoryLeaves(params);
    return {
        gaacta: (await calculateGaacta({ ...params, abonoPermanencia: abono })).valor,
        licencaAcervo: leaves.historical,
        licencaBage: leaves.bage,
    };
}

export async function resolvePeriodicSpecificCredits(params: IAgencyCalculationParams, selection?: Record<string, boolean>) {
    if (!specificCreditParts().some(({ key }) => selection?.[specificCreditReferenceId(key)] === true)) return [];
    const amounts = params.specificCreditAmounts ??
        await resolveSpecificCreditAmounts(params, params.recebeAbono ? params.abonoPermanencia || params.pssMensal || 0 : 0);
    return selectedSpecificCreditParts(amounts, selection);
}

export async function prepareSpecificCreditAmounts(
    params: IAgencyCalculationParams,
    resolveBase?: () => Promise<BaseComponents>,
): Promise<IAgencyCalculationParams> {
    const entries = params.occupationalPayEntries ?? (params.occupationalPay ? [params.occupationalPay] : []);
    const editableBases = [...entries, ...(params.overtimeEntries ?? []), ...(params.nightShiftEntries ?? [])];
    if (!editableBases.some(entry => hasSpecificCreditSelection(entry.composicaoBase))) return params;

    // Occupational credits do not enter the monthly RPPS base used for GAACTA's abono.
    const table = params.agencyConfig?.historico_pss?.[params.tabelaPSS];
    let abono = 0;
    const profile = params.commissionProfile;
    if (params.gaactaAtivo && params.recebeAbono && profile?.kind === 'external' && profile.pensionRegime === 'rpps') {
        abono = resolveCommissionWithholding(params);
    } else if (params.gaactaAtivo && params.recebeAbono && table && !profile) {
        const { baseRppsIntegral } = await calculateMonthlyPensionContext(params, [], await resolveBase?.());
        abono = hasPensionCeiling(params.regimePrev)
            ? roundPension(calculatePss(Math.min(baseRppsIntegral, table.teto_rgps), table))
            : calculatePss(baseRppsIntegral, table);
    }
    return { ...params, specificCreditAmounts: await resolveSpecificCreditAmounts(params, abono) };
}
