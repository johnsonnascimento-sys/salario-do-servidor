import { mapCalculationResult } from '../../utils/mapCalculationResult';
import { buildCalculatorResultRows } from '../../utils/calculatorResultRows';
import type { AbateTetoMemory } from '../../types/constitutionalCeiling';
/**
 * Hook de Resultados - Calculadora
 *
 * Responsavel por:
 * - Execucao de calculos via agencyService
 * - Geracao de estado calculado derivado
 * - Geracao de rows para exibicao (resultRows)
 */

import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { CalculatorState, CalculatedPayrollState, CourtConfig } from '../../types';
import { AgencyCalculationEngine } from '../../services/agency/engine/AgencyCalculationEngine';
import { mapStateToAgencyParams } from '../../services/agency/adapters/stateToParams';
import { resolveAtsRubrics } from '../../services/agency/engine/modules/atsCalculations';
import { resolvePensionSelectionContexts, type PensionSelectionContexts } from '../../services/agency/engine/modules/pensionSelectionContext';
import { assertPensionRubricsReady, PensionCalculationPendingError } from '../../services/agency/engine/modules/pensionPending';
import { calculateMonthlyPensionContext } from '../../services/agency/engine/modules/pensionContext';
import { getEmptyCalculatedPayrollState, PERSISTED_CALCULATED_INPUT_KEYS } from '../../utils/calculatorState';

const mergeEffectiveState = (state: CalculatorState, calculatedState: CalculatedPayrollState): CalculatorState => (
    { ...state, ...calculatedState } as CalculatorState
);

// The adapter returns plain data. Compare it by value because it can produce fresh
// objects even when only print fields changed. Config identity is checked separately.
function equalPayrollInputs(previous: unknown, next: unknown): boolean {
    if (Object.is(previous, next)) return true;
    if (!previous || !next || typeof previous !== 'object' || typeof next !== 'object') return false;
    if (Array.isArray(previous) !== Array.isArray(next)) return false;
    if (Array.isArray(previous) && Array.isArray(next) && previous.length !== next.length) return false;
    const before = previous as Record<string, unknown>;
    const after = next as Record<string, unknown>;
    const keys = Object.keys(before);
    return keys.length === Object.keys(after).length &&
        keys.every(key => Object.hasOwn(after, key) && equalPayrollInputs(before[key], after[key]));
}

const calculationErrorMessage = (error: unknown) => error instanceof Error ? error.message :
    'Não foi possível calcular o contracheque. Revise as entradas ou tente novamente.';

export const useCalculatorResults = (
    state: CalculatorState,
    agencyService: AgencyCalculationEngine | null,
    courtConfig: CourtConfig | null,
    agency: { name: string; type: string; slug: string } | null
) => {
    const orgSlug = agency?.slug;
    const candidate = useMemo(() => {
        if (!agencyService || !courtConfig || !orgSlug) return null;
        try {
            return { agencyService, courtConfig, orgSlug, params: mapStateToAgencyParams(state, orgSlug, courtConfig), error: null };
        } catch (error) {
            return { agencyService, courtConfig, orgSlug, params: null, error: calculationErrorMessage(error) };
        }
    }, [state, agencyService, courtConfig, orgSlug]);
    const currentTokenRef = useRef(candidate);
    const previousToken = currentTokenRef.current;
    const matchesPrevious = previousToken === candidate || Boolean(
        previousToken && candidate && previousToken.agencyService === candidate.agencyService &&
        previousToken.courtConfig === candidate.courtConfig && previousToken.orgSlug === candidate.orgSlug &&
        previousToken.error === candidate.error && equalPayrollInputs(previousToken.params, candidate.params)
    );
    const inputToken = matchesPrevious ? previousToken : candidate;
    // Publish the token after a committed render so an abandoned render cannot
    // invalidate an in-flight calculation or schedule another render.
    useLayoutEffect(() => {
        currentTokenRef.current = inputToken;
    }, [inputToken]);
    const [completed, setCompleted] = useState<{
        token: typeof inputToken; state: CalculatedPayrollState; error: string | null;
        pensionContexts?: PensionSelectionContexts | null; selectionRequired?: boolean;
        pensionPending?: { message: string; rubricaIds: string[] };
        ceilingPending?: boolean;
    } | null>(null);
    const canCalculate = Boolean(agencyService && courtConfig && agency?.slug);
    const isCurrent = completed?.token === inputToken;
    const calculationStatus: 'idle' | 'calculating' | 'ready' | 'error' | 'selection_required' | 'pension_pending' | 'ceiling_pending' = !canCalculate
        ? 'idle' : !isCurrent ? 'calculating' : completed.pensionPending ? 'pension_pending'
            : completed.ceilingPending ? 'ceiling_pending'
                : completed.selectionRequired ? 'selection_required' : completed.error ? 'error' : 'ready';
    const calculationError = isCurrent ? completed.error : null;
    const calculationPending = isCurrent ? completed.pensionPending ?? null : null;
    const engineState = useMemo(() => {
        if (calculationStatus === 'ready' && completed) return completed.state;
        const empty = getEmptyCalculatedPayrollState();
        if (isCurrent && completed.state.occupationalPayMemory?.status === 'pending') {
            empty.occupationalPayMemory = completed.state.occupationalPayMemory;
            empty.occupationalPayMemories = completed.state.occupationalPayMemories;
        }
        if (completed?.state.geccMemory?.status === 'pending') empty.geccMemory = completed.state.geccMemory;
        if (completed?.state.birthAllowanceMemory?.status === 'pending') empty.birthAllowanceMemory = completed.state.birthAllowanceMemory;
        if (completed?.state.healthPlanMemory?.status === 'pending') empty.healthPlanMemory = completed.state.healthPlanMemory;
        if (completed?.state.housingAllowanceMemory?.status === 'pending') empty.housingAllowanceMemory = completed.state.housingAllowanceMemory;
        if (calculationStatus === 'ceiling_pending' && completed) {
            empty.abateTetoMemory = completed.state.abateTetoMemory;
        }
        // These outputs are also form inputs; retain manual amounts/enabled flags.
        for (const key of PERSISTED_CALCULATED_INPUT_KEYS) empty[key] = state[key];
        return empty;
    }, [calculationStatus, completed, isCurrent, state]);

    useEffect(() => {
        if (!inputToken) return;
        const { params, agencyService, error: inputError } = inputToken;
        let cancelled = false;
        (async () => {
            let pensionContexts: PensionSelectionContexts | null = null;
            try {
                if (!params) throw new Error(inputError ?? undefined);
                if (params.atsCalculationError) throw new Error(params.atsCalculationError);
                // Historical participation cannot be inferred from today's selection.
                // As folhas estaduais têm previdência própria e não usam os contextos do RPPS federal.
                if (!params.commissionProfile && !params.agencyConfig?.militaryPayroll && !params.agencyConfig?.stateCivilPayroll) {
                    assertPensionRubricsReady(params);
                    pensionContexts = await resolvePensionSelectionContexts(params);
                    if (cancelled || currentTokenRef.current !== inputToken) return;
                    if (pensionContexts.requiresChoice) {
                        setCompleted({ token: inputToken, state: getEmptyCalculatedPayrollState(), error: null, pensionContexts, selectionRequired: true });
                        return;
                    }
                }
                const result = await agencyService.calculateTotal(params);

                if (cancelled || currentTokenRef.current !== inputToken) {
                    return;
                }

                const bd = result.breakdown;
                if (bd.occupationalPayMemory?.status === 'pending') {
                    setCompleted({ token: inputToken, pensionContexts, error: bd.occupationalPayMemory.reason,
                        state: { ...getEmptyCalculatedPayrollState(), occupationalPayMemory: bd.occupationalPayMemory,
                            occupationalPayMemories: bd.occupationalPayMemories } });
                    return;
                }
                if (bd.geccMemory?.status === 'pending') {
                    setCompleted({ token: inputToken, pensionContexts, error: bd.geccMemory.reason || 'Revise as atividades de curso ou concurso.',
                        state: { ...getEmptyCalculatedPayrollState(), geccMemory: bd.geccMemory } });
                    return;
                }
                if (bd.birthAllowanceMemory?.status === 'pending') {
                    setCompleted({ token: inputToken, pensionContexts, error: bd.birthAllowanceMemory.reason || 'Revise os parâmetros do Auxílio-Natalidade.',
                        state: { ...getEmptyCalculatedPayrollState(), birthAllowanceMemory: bd.birthAllowanceMemory } });
                    return;
                }
                if (bd.healthPlanMemory?.status === 'pending') {
                    setCompleted({ token: inputToken, pensionContexts, error: bd.healthPlanMemory.reason || 'Revise os parâmetros do Plano de Saúde.',
                        state: { ...getEmptyCalculatedPayrollState(), healthPlanMemory: bd.healthPlanMemory } });
                    return;
                }
                if (bd.housingAllowanceMemory?.status === 'pending') {
                    setCompleted({ token: inputToken, pensionContexts, error: bd.housingAllowanceMemory.reason || 'Revise os parâmetros do Auxílio-Moradia.',
                        state: { ...getEmptyCalculatedPayrollState(), housingAllowanceMemory: bd.housingAllowanceMemory } });
                    return;
                }
                // Na folha militar o abate é um valor, com a memória em `militaryPayrollMemory`.
                const abateTetoMemory = typeof bd.abateTeto === 'object' ? bd.abateTeto as AbateTetoMemory : undefined;
                if (abateTetoMemory?.status === 'pending' || abateTetoMemory?.blocksDefinitiveResult) {
                    setCompleted({ token: inputToken, pensionContexts, ceilingPending: true,
                        state: { ...getEmptyCalculatedPayrollState(), abateTetoMemory }, error: abateTetoMemory.reason || 'Revise a base do abate-teto.' });
                    return;
                }
                setCompleted({ token: inputToken, pensionContexts, error: null, state: mapCalculationResult(result, abateTetoMemory) });
            } catch (error) {
                if (cancelled || currentTokenRef.current !== inputToken) {
                    return;
                }
                if (params && error instanceof PensionCalculationPendingError) {
                    // Editing today's selection must remain possible while a manual rubric is under review.
                    // This context guides explicit choices only; it does not certify a final calculation.
                    try {
                        const monthly = await calculateMonthlyPensionContext(params);
                        pensionContexts = { monthly, retro: {}, requiresChoice: false };
                    } catch { pensionContexts = null; }
                    if (cancelled || currentTokenRef.current !== inputToken) return;
                    setCompleted({ token: inputToken, pensionContexts, state: getEmptyCalculatedPayrollState(),
                        error: null, pensionPending: { message: error.message, rubricaIds: error.rubricaIds } });
                    return;
                }
                setCompleted({ token: inputToken, pensionContexts, state: getEmptyCalculatedPayrollState(),
                    error: calculationErrorMessage(error) });
            }
        })();

        return () => {
            cancelled = true;
        };
    }, [inputToken]);

    const resolvedState = useMemo(
        () => mergeEffectiveState({
            ...state,
            rubricasExtras: resolveAtsRubrics(state.rubricasExtras, { ...state, agencyConfig: courtConfig ?? undefined }).rubricas
        }, engineState),
        [state, engineState, courtConfig]
    );

    const resultGroups = useMemo(() => {
        if (!courtConfig || calculationStatus !== 'ready') {
            return { resultRows: [], dailiesResultRows: [], effectiveState: resolvedState, calculatedState: engineState };
        }

        const result = buildCalculatorResultRows(resolvedState, courtConfig, agency?.slug);
        return {
            ...result,
            effectiveState: resolvedState,
            calculatedState: engineState,
        };
    }, [resolvedState, engineState, courtConfig, calculationStatus, agency?.slug]);

    return { ...resultGroups, calculationStatus, calculationError, calculationPending,
        calculationInputToken: inputToken,
        pensionContexts: isCurrent ? completed.pensionContexts ?? null : null };
};
