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
        state.auxAlimentacao, state.auxPreEscolarQtd, state.cotaPreEscolar, state.auxTransporteGasto,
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
    const calculatedState = useMemo(() => {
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
                if (abateTetoMemory?.status === 'pending') {
                    setCompleted({ token: inputToken, pensionContexts, ceilingPending: true,
                        state: { ...getEmptyCalculatedPayrollState(), abateTetoMemory }, error: abateTetoMemory.reason || 'Revise a base do abate-teto.' });
                    return;
                }
                setCompleted({ token: inputToken, pensionContexts, error: null, state: {
                    vencimento: bd.vencimento || 0,
                    gaj: bd.gaj || 0,
                    remunerationModel: bd.remunerationModel,
                    funcaoValor: bd.funcaoValor || 0,
                    commissionMemory: bd.commissionMemory,
                    rgpsMemory: bd.rgpsMemory,
                    rgpsThirteenthMemory: bd.rgpsThirteenthMemory,
                    commissionIncomeTax: bd.commissionIncomeTax,
                    originRemuneration: bd.originRemuneration || 0,
                    inssMensal: bd.inss || 0,
                    inss13: bd.inss13 || 0,
                    commissionVacationWithholding: bd.commissionVacationWithholding || 0,
                    commissionFoodAllowance: bd.auxAlimentacao || 0,
                    aqTituloValor: bd.aqTitulo || 0,
                    aqTreinoValor: bd.aqTreino || 0,
                    gratEspecificaValor: bd.gratEspecifica || 0,
                    pssMensal: bd.pss || 0,
                    pssEA: bd.pssEA || 0,
                    valFunpresp: bd.funpresp || 0,
                    valFunpresp13: bd.funpresp13 || 0,
                    valFunprespEA: bd.funprespEA || 0,
                    valFunprespNormal: bd.funprespNormal || 0,
                    valFunprespFacultativa: bd.funprespFacultativa || 0,
                    pensionMemory: result.pensionMemory,
                    abateTetoMemory,
                    irMensal: bd.irrf || 0,
                    irEA: bd.irEA || 0,
                    irEaMemory: bd.irEaMemory,
                    irEaEntryTax: bd.irEaEntryTax,
                    irEaCurrentYearKeys: bd.irEaCurrentYearKeys,
                    overtimeCalculatedEntries: bd.overtimeCalculatedEntries,
                    nightShiftCalculatedEntries: bd.nightShiftCalculatedEntries,
                    substitutionCalculatedEntries: bd.substitutionCalculatedEntries,
                    aqIr: bd.aqIr || 0,
                    aqPss: bd.aqPss || 0,
                    gratIr: bd.gratIr || 0,
                    gratPss: bd.gratPss || 0,
                    vantagensIr: bd.vantagensIr || 0,
                    vantagensPss: bd.vantagensPss || 0,
                    abonoIr: bd.abonoIr || 0,
                    abonoPermanencia: bd.abono || 0,
                    auxPreEscolarValor: bd.auxPreEscolar || 0,
                    auxTransporteValor: bd.auxTransporte || 0,
                    auxTransporteDesc: bd.auxTransporteDebito || 0,
                    ferias1_3: bd.feriasConstitucional || 0,
                    feriasDesc: bd.feriasDesconto || 0,
                    irFerias: bd.impostoFerias || 0,
                    thirteenthMemory: bd.thirteenthMemory,
                    gratNatalinaTotal: bd.gratificacaoNatalina || 0,
                    abonoPerm13: bd.abono13 || 0,
                    pss13: bd.pss13 || 0,
                    ir13: bd.imposto13 || 0,
                    debitoPrimeiraParcela13: bd.debitoPrimeiraParcela13 || 0,
                    adiant13Venc: bd.adiant13Venc || 0,
                    adiant13FC: bd.adiant13FC || 0,
                    segunda13Venc: bd.segunda13Venc || 0,
                    segunda13FC: bd.segunda13FC || 0,
                    heVal50: bd.heVal50 || 0,
                    heVal100: bd.heVal100 || 0,
                    heTotal: bd.heTotal || 0,
                    heIr: bd.heIr || 0,
                    heIrMensal: bd.heIrMensal || 0,
                    heIrEA: bd.heIrEA || 0,
                    hePss: bd.hePss || 0,
                    adicionalNoturnoTotal: bd.adicionalNoturnoTotal || 0,
                    adicionalNoturnoIr: bd.adicionalNoturnoIr || 0,
                    adicionalNoturnoIrMensal: bd.adicionalNoturnoIrMensal || 0,
                    adicionalNoturnoIrEA: bd.adicionalNoturnoIrEA || 0,
                    substTotal: bd.substituicao || 0,
                    substIr: bd.substituicaoIr || 0,
                    substIrMensal: bd.substituicaoIrMensal || 0,
                    substIrEA: bd.substituicaoIrEA || 0,
                    substPss: bd.substituicaoPss || 0,
                    diariasValorTotal: bd.diariasValor || 0,
                    diariasValorUnitario: bd.diariasValorUnitario || 0,
                    diariasBruto: bd.diariasBruto || 0,
                    diariasGlosa: bd.diariasGlosa || 0,
                    diariasCorteLdo: bd.diariasCorteLdo || 0,
                    diariasDescAlim: bd.diariasDescAlim ?? bd.diariasDeducoes ?? 0,
                    diariasDescTransp: bd.diariasDescTransp || 0,
                    diariasDescTranspRetorno: bd.diariasDescTranspRetorno || 0,
                    diariasDiasDescontoAlimentacaoCalc: bd.diariasDiasDescAlim || 0,
                    diariasDiasDescontoTransporteCalc: bd.diariasDiasDescTransp || 0,
                    licencaValor: bd.licencaCompensatoria || 0,
                    licencaBageValor: bd.licencaCompensatoriaBage || 0,
                    transporteIndenizacaoValor: bd.transporteIndenizacaoValor || 0,
                    transporteIndenizacaoMemory: bd.transporteIndenizacaoMemory,
                    occupationalPayMemory: bd.occupationalPayMemory,
                    occupationalPayMemories: bd.occupationalPayMemories,
                    geccValor: bd.geccValor || 0, geccMemory: bd.geccMemory,
                    gaactaValor: bd.gaacta || 0,
                    gaactaBaseCalculo: bd.gaactaBase || 0,
                    rubricasTax: bd.rubricasTax || {},
                    totalBruto: result.netSalary + result.totalDeductions,
                    totalDescontos: result.totalDeductions,
                    liquido: result.netSalary,
                } });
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

    const effectiveState = useMemo(
        () => mergeEffectiveState({
            ...state,
            rubricasExtras: resolveAtsRubrics(state.rubricasExtras, { ...state, agencyConfig: courtConfig ?? undefined }).rubricas
        }, calculatedState),
        [state, calculatedState, courtConfig]
    );

    const resultGroups = useMemo(() => {
        if (!courtConfig || calculationStatus !== 'ready') {
            return { resultRows: [], dailiesResultRows: [] };
        }

        return buildCalculatorResultRows(effectiveState, courtConfig, agency?.slug);
    }, [effectiveState, courtConfig, calculationStatus, agency?.slug]);

    const { resultRows, dailiesResultRows } = resultGroups;
    return { effectiveState, calculatedState, resultRows, dailiesResultRows, calculationStatus, calculationError, calculationPending,
        pensionContexts: isCurrent ? completed.pensionContexts ?? null : null };
};
