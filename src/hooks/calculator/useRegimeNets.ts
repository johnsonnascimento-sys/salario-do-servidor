import { useEffect, useState } from 'react';
import type { CalculatorState, CourtConfig } from '../../types';
import type { PayslipResultRow } from '../../types/user';
import type { AbateTetoMemory } from '../../types/constitutionalCeiling';
import { mapStateToAgencyParams } from '../../services/agency/adapters/stateToParams';
import type { AgencyCalculationEngine } from '../../services/agency/engine/AgencyCalculationEngine';
import { resolveAtsRubrics } from '../../services/agency/engine/modules/atsCalculations';
import { buildPensionContext } from '../../services/agency/engine/modules/pensionContext';
import { assertPensionRubricsReady } from '../../services/agency/engine/modules/pensionPending';
import { resolvePensionSelectionContexts, type PensionSelectionContexts } from '../../services/agency/engine/modules/pensionSelectionContext';
import { buildCalculatorResultRows } from '../../utils/calculatorResultRows';
import { applyCalculatorPatch } from '../../utils/calculatorState';
import { mapCalculationResult } from '../../utils/mapCalculationResult';
import { getPayrollTotals } from '../../utils/payrollPresentation';
import { describePensionRegime, pensionRegimeGroup, type PensionRegimeGroup } from '../../utils/pensionRegimeStatus';

export interface RegimeNet {
    group: PensionRegimeGroup;
    /** Líquido do holerite, sem diárias. */
    net: number;
    inUse: boolean;
    funprespExcluded: boolean;
}

interface RegimeNetsInput {
    state: CalculatorState;
    pensionContexts: PensionSelectionContexts | null;
    agencyService: AgencyCalculationEngine | null;
    courtConfig: CourtConfig | null;
    orgSlug?: string;
}

/** Calcula o holerite no outro regime, com o mesmo motor e as mesmas linhas da tela. Com pendência, devolve `null`. */
export const calculateOtherRegimeNet = async (
    { state, pensionContexts, agencyService, courtConfig, orgSlug }: RegimeNetsInput,
): Promise<Omit<RegimeNet, 'inUse'> | null> => {
    const monthly = pensionContexts?.monthly;
    if (!monthly || !agencyService || !courtConfig || !orgSlug) return null;
    const group = pensionRegimeGroup(state.regimePrev) === 'rpc' ? 'antigo' : 'rpc';
    const allowed = buildPensionContext(
        { ...mapStateToAgencyParams(state, orgSlug, courtConfig), regimePrev: group }, monthly.base, monthly.componentes, 'mensal',
    ).allowed;
    // Mesma regra da troca de regime na tela: participação que o outro regime não aceita sai da conta.
    const other = applyCalculatorPatch(state, allowed.includes(state.funprespParticipacao)
        ? { regimePrev: group } : { regimePrev: group, funprespParticipacao: 'nao' });
    const params = mapStateToAgencyParams(other, orgSlug, courtConfig);
    if (params.atsCalculationError) return null;
    assertPensionRubricsReady(params);
    if ((await resolvePensionSelectionContexts(params)).requiresChoice) return null;

    const result = await agencyService.calculateTotal(params);
    const breakdown = result.breakdown;
    const ceiling = typeof breakdown.abateTeto === 'object' ? breakdown.abateTeto as AbateTetoMemory : undefined;
    const pending = ceiling?.status === 'pending' || ceiling?.blocksDefinitiveResult || [
        breakdown.occupationalPayMemory, breakdown.geccMemory, breakdown.birthAllowanceMemory,
        breakdown.healthPlanMemory, breakdown.housingAllowanceMemory,
    ].some(memory => memory?.status === 'pending');
    if (pending) return null;

    const calculated: CalculatorState = {
        ...other,
        rubricasExtras: resolveAtsRubrics(other.rubricasExtras, { ...other, agencyConfig: courtConfig }).rubricas,
        ...mapCalculationResult(result, ceiling),
    };
    const { resultRows, dailiesResultRows } = buildCalculatorResultRows(calculated, courtConfig, orgSlug);
    return {
        group,
        net: getPayrollTotals(calculated, resultRows, dailiesResultRows).payrollNet,
        funprespExcluded: describePensionRegime(other)?.funprespExcluded ?? false,
    };
};

/** Com "Não sei", o líquido do holerite nos dois regimes. O cálculo em uso não muda. */
export const useRegimeNets = (
    input: RegimeNetsInput & { calculationReady: boolean; effectiveState: CalculatorState; resultRows: PayslipResultRow[]; dailiesResultRows: PayslipResultRow[] },
): RegimeNet[] | null => {
    const { state, pensionContexts, agencyService, courtConfig, orgSlug, calculationReady, effectiveState, resultRows, dailiesResultRows } = input;
    const enabled = calculationReady && !state.commissionProfile && Boolean(describePensionRegime(state)?.unknown);
    const [other, setOther] = useState<{ contexts: PensionSelectionContexts | null; value: Omit<RegimeNet, 'inUse'> | null } | null>(null);

    // `pensionContexts` é novo a cada cálculo concluído: só então o outro regime é recalculado.
    useEffect(() => {
        if (!enabled) return;
        let active = true;
        calculateOtherRegimeNet({ state, pensionContexts, agencyService, courtConfig, orgSlug })
            .catch(() => null)
            .then(value => { if (active) setOther({ contexts: pensionContexts, value }); });
        return () => { active = false; };
    }, [enabled, pensionContexts, agencyService, courtConfig, orgSlug]);

    if (!enabled || other?.contexts !== pensionContexts || !other.value) return null;
    const current: RegimeNet = {
        group: pensionRegimeGroup(state.regimePrev),
        net: getPayrollTotals(effectiveState, resultRows, dailiesResultRows).payrollNet,
        inUse: true,
        funprespExcluded: describePensionRegime(state)?.funprespExcluded ?? false,
    };
    const nets = [current, { ...other.value, inUse: false }];
    return current.group === 'antigo' ? nets : nets.reverse();
};
