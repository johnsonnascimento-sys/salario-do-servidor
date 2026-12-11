import { mapCalculationResult } from '../../utils/mapCalculationResult';
import { buildCalculatorResultRows } from '../../utils/calculatorResultRows';
import { getPayrollTotals } from '../../utils/payrollPresentation';
import type { AbateTetoMemory } from '../../types/constitutionalCeiling';
/**
 * Hook de Resultados - Calculadora
 *
 * Responsavel por:
 * - Execucao de calculos via agencyService
 * - Geracao de estado calculado derivado
 * - Geracao de rows para exibicao (resultRows)
 */

import { useEffect, useMemo, useRef, useState } from 'react';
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

export const useCalculatorResults = (
    state: CalculatorState,
    agencyService: AgencyCalculationEngine | null,
    courtConfig: CourtConfig | null,
    agency: { name: string; type: string; slug: string } | null
) => {
    const inputToken = useMemo(() => ({ state, agencyService, courtConfig, agency }), [
        agencyService,
        state.mesRef, state.anoRef, state.abateTetoVersion, state.abateTetoComposicao, state.abateTetoSubstitutionEstimate,
        state.periodo, state.cargo, state.padrao, state.performancePoints, state.funcao, state.commissionProfile,
        state.aqTituloPerc, state.aqTreinoPerc, state.aqTituloVR, state.aqTreinoVR,
        state.recebeAbono, state.gratEspecificaTipo, state.gratEspecificaValor,
        state.gratIncideVencimento, state.gratIncideGAJ, state.gratIncideFuncao,
        state.gratIncideAQTitulo, state.gratIncideAQTreino, state.gratIncideATS,
        state.gratIncideVPNI, state.gratIncideAbono, state.gratOutrasParcelas, state.gratRubricasInclusas,
        state.vpni_lei, state.vpni_decisao, state.ats,
        state.dependentes, state.regimePrev, state.funprespParticipacao, state.funprespAliq, state.funprespFacul,
        state.funprespRevisarOpcoes, state.funprespVinculadaInicio, state.funprespBaseIntegral, state.funprespIncluirFC, state.funprespIncluirGAS,
        state.funprespIncluirGAE, state.funprespIncluirAQTreino, state.funprespFaculValor,
        state.funprespFaculForma, state.pensionRetroEntries,
        state.tabelaPSS, state.tabelaIR,
        state.pssSobreFC, state.incidirPSSGrat,
        state.auxAlimentacao, state.auxAlimentacaoModo, state.auxAlimentacaoProporcional, state.auxAlimentacaoDetalhe,
        state.auxPreEscolarQtd, state.cotaPreEscolar, state.cotaPreEscolarModo, state.auxPreEscolarTotalSalvo, state.auxTransporteGasto,
        state.emprestimos, state.planoSaude, state.pensao,
        state.rubricasExtras, state.irEaContext,
        state.tipoCalculo, state.manualFerias, state.ferias1_3, state.feriasAntecipadas,
        state.feriasDesc, state.feriasDescManual,
        state.feriasIncideVencimento, state.feriasIncideGAJ, state.feriasIncideFuncao,
        state.feriasIncideAQTitulo, state.feriasIncideAQTreino, state.feriasIncideATS,
        state.feriasIncideVPNI, state.feriasIncideAbono, state.feriasIncideGrat,
        state.feriasOutrasParcelas, state.feriasRubricasInclusas,
        state.thirteenthPayroll,
        state.segunda13ModoVenc, state.segunda13ModoFC,
        state.manualAdiant13, state.adiant13Venc, state.adiant13FC, state.segunda13Venc, state.segunda13FC,
        state.decimoIncideVencimento, state.decimoIncideGAJ, state.decimoIncideFuncao,
        state.decimoIncideAQTitulo, state.decimoIncideAQTreino, state.decimoIncideATS,
        state.decimoIncideVPNI, state.decimoIncideAbono, state.decimoIncideGrat,
        state.decimoOutrasParcelas, state.decimoRubricasInclusas,
        state.heQtd50, state.heQtd100, state.heIsEA, state.heExcluirIR, state.overtimeEntries, state.nightShiftEntries, state.substDias, state.substIsEA, state.substPssIsEA, state.substitutionEntries,
        state.diariasQtd, state.diariasEmbarque, state.diariasTrechosTransporte,
        state.diariasModoDesconto, state.diariasDataInicio, state.diariasDataFim,
        state.diariasFeriados,
        state.diariasDiasDescontoAlimentacao, state.diariasDiasDescontoTransporte,
        state.diariasExtHospedagem, state.diariasExtAlimentacao, state.diariasExtTransporte,
        state.diariasDescontarAlimentacao, state.diariasDescontarTransporte,
        state.diariasAssessoramentoMagistrado, state.diariasAcompanhamentoIntegral, state.diariasAutoridadeAssistida,
        state.diariasEquipeTrabalho, state.diariasEquipeTrabalhoMaiorCargo,
        state.licencaBage, state.licencaModalidade, state.licencaResidenciaConfirmada, state.licencaComplementoBase, state.licencaDiasElegiveis, state.licencaDias, state.baseLicenca, state.incluirAbonoLicenca, state.licencaComposicaoBase,
        state.transporteIndenizacaoAtivo, state.transporteIndenizacaoDias, state.transporteIndenizacaoSelecao, state.geccEntries, state.occupationalPay, state.occupationalPayEntries,
        state.gaactaAtivo, state.gaactaValor, state.gaactaPercentual, state.gaactaRecesso,
        state.gaactaIncideVencimento, state.gaactaIncideGAJ, state.gaactaIncideFuncao,
        state.gaactaIncideAQTitulo, state.gaactaIncideAQTreino, state.gaactaIncideATS,
        state.gaactaIncideVPNI, state.gaactaIncideAbono, state.gaactaIncideGrat,
        state.gaactaOutrasParcelas, state.gaactaManualBase, state.gaactaBaseManualValor, state.gaactaRubricasInclusas,
        courtConfig,
        agency?.slug
    ]);
    const currentTokenRef = useRef(inputToken);
    currentTokenRef.current = inputToken;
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
        if (calculationStatus === 'ceiling_pending' && completed) {
            empty.abateTetoMemory = completed.state.abateTetoMemory;
        }
        // These outputs are also form inputs; retain manual amounts/enabled flags.
        for (const key of PERSISTED_CALCULATED_INPUT_KEYS) empty[key] = state[key];
        return empty;
    }, [calculationStatus, completed, isCurrent, state]);

    useEffect(() => {
        if (!agencyService || !courtConfig || !agency?.slug) return;
        let cancelled = false;
        (async () => {
            let pensionContexts: PensionSelectionContexts | null = null;
            try {
                const orgSlug = agency.slug;
                const params = mapStateToAgencyParams(state, orgSlug, courtConfig);
                if (params.atsCalculationError) throw new Error(params.atsCalculationError);
                // Historical participation cannot be inferred from today's selection.
                if (!params.commissionProfile) {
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
                const abateTetoMemory = bd.abateTeto as AbateTetoMemory | undefined;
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
                if (error instanceof PensionCalculationPendingError) {
                    // Editing today's selection must remain possible while a manual rubric is under review.
                    // This context guides explicit choices only; it does not certify a final calculation.
                    try {
                        const monthly = await calculateMonthlyPensionContext(mapStateToAgencyParams(state, agency.slug, courtConfig));
                        pensionContexts = { monthly, retro: {}, requiresChoice: false };
                    } catch { pensionContexts = null; }
                    if (cancelled || currentTokenRef.current !== inputToken) return;
                    setCompleted({ token: inputToken, pensionContexts, state: getEmptyCalculatedPayrollState(),
                        error: null, pensionPending: { message: error.message, rubricaIds: error.rubricaIds } });
                    return;
                }
                setCompleted({ token: inputToken, pensionContexts, state: getEmptyCalculatedPayrollState(),
                    error: error instanceof Error ? error.message : 'Não foi possível calcular o holerite. Revise as entradas ou tente novamente.' });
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
        const totals = getPayrollTotals(resolvedState, result.resultRows, result.dailiesResultRows);
        const amounts = {
            totalBruto: totals.totalGross,
            totalDescontos: totals.payrollDebits,
            liquido: totals.totalNet,
        };
        return {
            ...result,
            effectiveState: { ...resolvedState, ...amounts },
            calculatedState: { ...engineState, ...amounts },
        };
    }, [resolvedState, engineState, courtConfig, calculationStatus, agency?.slug]);

    return { ...resultGroups, calculationStatus, calculationError, calculationPending,
        pensionContexts: isCurrent ? completed.pensionContexts ?? null : null };
};
