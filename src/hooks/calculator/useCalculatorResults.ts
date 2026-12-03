import type { PayslipResultRow } from '../../types/user';
import type { AbateTetoMemory } from '../../types/constitutionalCeiling';
import type { OccupationalPayMemory } from '../../types/occupationalPay';
import { thirteenthPaymentRows } from '../../utils/thirteenthPresentation';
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
import { resolveDailiesEmbarkationAdditional } from '../../utils/dailiesRules';
import { getEmptyCalculatedPayrollState, PERSISTED_CALCULATED_INPUT_KEYS } from '../../utils/calculatorState';

const roundCurrency = (value: number) => Math.round(value * 100) / 100;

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
        state.periodo, state.cargo, state.padrao, state.funcao, state.commissionProfile,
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

        const rows: PayslipResultRow[] = [];
        const isNovoAQ = effectiveState.periodo >= 1;

        if (effectiveState.vencimento > 0) rows.push({ label: 'VENCIMENTO-ATIVO EC', value: effectiveState.vencimento, type: 'C' });
        if (effectiveState.gaj > 0) rows.push({ label: 'GRAT. ATIV. JUD. (GAJ)', value: effectiveState.gaj, type: 'C' });

        if (effectiveState.gratEspecificaValor > 0) {
            const label = effectiveState.gratEspecificaTipo === 'gae'
                ? 'GRATIFICAÇÃO DE ATIVIDADE EXTERNA (GAE)'
                : 'GRATIFICAÇÃO DE ATIVIDADE DE SEGURANÇA (GAS)';
            rows.push({ label, value: effectiveState.gratEspecificaValor, type: 'C' });
        }

        if (effectiveState.aqTituloValor > 0) {
            const label = isNovoAQ ? 'AQ TÍTULOS (LEI 15.292)' : 'ADICIONAL QUALIFICAÇÃO (TÍTULO)';
            rows.push({ label, value: effectiveState.aqTituloValor, type: 'C' });
        }
        if (effectiveState.aqTreinoValor > 0) {
            const label = isNovoAQ ? 'AQ TREINAMENTO (LEI 15.292)' : 'ADICIONAL QUALIFICAÇÃO (TREINAMENTO)';
            rows.push({ label, value: effectiveState.aqTreinoValor, type: 'C' });
        }

        if ((effectiveState.originRemuneration ?? 0) > 0) {
            rows.push({ label: 'REMUNERAÇÃO DE ORIGEM PAGA PELO JUDICIÁRIO', value: effectiveState.originRemuneration!, type: 'C' });
        }
        if ((effectiveState.funcaoValor ?? 0) > 0) {
            const option = effectiveState.commissionMemory?.option;
            const label = option === 'full' ? 'CARGO EM COMISSÃO INTEGRAL'
                : option === 'effective_plus_65' ? 'CARGO EM COMISSÃO (OPÇÃO PELA REMUNERAÇÃO DE ORIGEM)'
                    : effectiveState.funcao.startsWith('cj') ? 'CARGO EM COMISSÃO' : 'FUNÇÃO COMISSIONADA';
            rows.push({ label: `${label} - ${effectiveState.funcao.toUpperCase()}`, value: effectiveState.funcaoValor!, type: 'C' });
        }

        for (const entry of effectiveState.substitutionCalculatedEntries ?? []) {
            if (entry.total <= 0) continue;
            const label = entry.excluirIR ? 'EXCLUÍDO IR' : entry.isEA ? 'IR EA' : 'IR MENSAL';
            rows.push({ label: `SUBSTITUIÇÃO DE FUNÇÃO (${label})`, value: entry.total, type: 'C' });
        }
        for (const entry of effectiveState.overtimeCalculatedEntries ?? []) {
            if (entry.heTotal <= 0) continue;
            const label = entry.excluirIR ? 'EXCLUÍDO IR' : entry.isEA ? 'IR EA' : 'IR MENSAL';
            rows.push({ label: `SERVIÇO EXTRAORDINÁRIO (${label})`, value: entry.heTotal, type: 'C' });
        }
        for (const entry of effectiveState.nightShiftCalculatedEntries ?? []) {
            if (entry.valorBruto <= 0) continue;
            const label = entry.excluirIR ? 'EXCLUÍDO IR' : entry.isEA ? 'IR EA' : 'IR MENSAL';
            rows.push({ label: `ADICIONAL NOTURNO (${label})`, value: entry.valorBruto, type: 'C' });
        }

        if (!effectiveState.commissionProfile) {
            if (effectiveState.vpni_lei > 0) rows.push({ label: 'VPNI - LEI 9.527/97', value: effectiveState.vpni_lei, type: 'C' });
            if (effectiveState.vpni_decisao > 0) rows.push({ label: 'VPNI - DECISÃO JUDICIAL', value: effectiveState.vpni_decisao, type: 'C' });
            if (effectiveState.ats > 0) rows.push({ label: 'ADICIONAL TEMPO DE SERVIÇO', value: effectiveState.ats, type: 'C' });
        }

        const foodAllowance = effectiveState.commissionProfile ? effectiveState.commissionFoodAllowance ?? 0 : effectiveState.auxAlimentacao;
        if (foodAllowance > 0) {
            rows.push({
                label: effectiveState.auxAlimentacaoProporcional && effectiveState.auxAlimentacaoDetalhe
                    ? effectiveState.auxAlimentacaoDetalhe
                    : 'AUXILIO-ALIMENTACAO',
                value: foodAllowance,
                type: 'C'
            });
        }

        if (effectiveState.auxPreEscolarValor > 0) rows.push({ label: 'AUXÍLIO PRÉ-ESCOLAR', value: effectiveState.auxPreEscolarValor, type: 'C' });
        if (effectiveState.auxTransporteValor > 0) rows.push({ label: 'AUXÍLIO-TRANSPORTE', value: effectiveState.auxTransporteValor, type: 'C' });
        const occupationalPays = (Array.isArray(effectiveState.occupationalPayMemories)
            ? effectiveState.occupationalPayMemories
            : effectiveState.occupationalPayMemory ? [effectiveState.occupationalPayMemory] : [])
            .filter((memory): memory is Extract<OccupationalPayMemory, { status: 'ready' }> => memory.status === 'ready');
        const occupationalIrMensalTotal = occupationalPays.reduce((sum, pay) => sum + (pay.irMensal ?? 0), 0);
        occupationalPays.forEach((pay, index) => {
            const instanceSuffix = occupationalPays.length > 1 ? ` — INSTÂNCIA ${index + 1}` : '';
            const occupationalLabel = pay.label.toUpperCase();
            rows.push({
                label: occupationalLabel + instanceSuffix + (pay.tax === 'rra' ? ' (RRA)' : ''), value: pay.amount, type: 'C',
            });
        });
        const geccMonthly = effectiveState.geccMemory?.mensalAmount ?? effectiveState.geccValor ?? 0;
        const geccRra = effectiveState.geccMemory?.eaAmount ?? 0;
        if (geccMonthly > 0) rows.push({ label: 'GRATIFICAÇÃO POR ENCARGO DE CURSO OU CONCURSO', value: geccMonthly, type: 'C' });
        if (geccRra > 0) rows.push({ label: 'GRATIFICAÇÃO POR ENCARGO DE CURSO OU CONCURSO (RRA)', value: geccRra, type: 'C' });
        if (effectiveState.transporteIndenizacaoValor > 0) rows.push({ label: 'INDENIZAÇÃO DE TRANSPORTE', value: effectiveState.transporteIndenizacaoValor, type: 'C' });
        if (effectiveState.licencaValor > 0) rows.push({ label: 'INDENIZAÇÃO LICENÇA COMPENSATÓRIA — CUMULAÇÃO DE ACERVO', value: effectiveState.licencaValor, type: 'C' });
        if ((effectiveState.licencaBageValor ?? 0) > 0) rows.push({ label: 'INDENIZAÇÃO LICENÇA COMPENSATÓRIA — BAGÉ (RES. 366/2025)', value: effectiveState.licencaBageValor!, type: 'C' });
        if (effectiveState.gaactaValor > 0) rows.push({ label: 'INDENIZAÇÃO- GRAT AT ALTA COMPLEX TEC ADM (GAACTA) - EC', value: effectiveState.gaactaValor, type: 'C' });
        if (effectiveState.abonoPermanencia > 0) rows.push({ label: 'ABONO DE PERMANÊNCIA', value: effectiveState.abonoPermanencia, type: 'C' });
        if (effectiveState.ferias1_3 > 0) rows.push({ label: 'ADICIONAL 1/3 FÉRIAS', value: effectiveState.ferias1_3, type: 'C' });

        if (effectiveState.thirteenthMemory) rows.push(...thirteenthPaymentRows(effectiveState));
        else {
        if (effectiveState.adiant13Venc > 0) rows.push({ label: 'GRATIFICACAO NATALINA-ADIANT. 1a PARCELA ATIVO EC', value: effectiveState.adiant13Venc, type: 'C', displayGroup: 'thirteenth-credit' });
        if (effectiveState.adiant13FC > 0) rows.push({ label: 'GRATIFICACAO NATALINA-ADIANT. 1a PARCELA FC/CJ ATIVO EC', value: effectiveState.adiant13FC, type: 'C', displayGroup: 'thirteenth-credit' });
        if (effectiveState.segunda13Venc > 0) rows.push({ label: 'GRATIFICACAO NATALINA-2a PARCELA ATIVO EC', value: effectiveState.segunda13Venc, type: 'C', displayGroup: 'thirteenth-credit' });
        if (effectiveState.segunda13FC > 0) rows.push({ label: 'GRATIFICACAO NATALINA-2a PARCELA FC/CJ ATIVO EC', value: effectiveState.segunda13FC, type: 'C', displayGroup: 'thirteenth-credit' });
        }
        if (effectiveState.abonoPerm13 && effectiveState.abonoPerm13 > 0) {
            rows.push({ label: 'ABONO DE PERMANENCIA-GN (13o) EC 41/2003 ATIVO EC', value: effectiveState.abonoPerm13, type: 'C' });
        }

        if (effectiveState.pssMensal > 0) rows.push({ label: 'CONTRIBUIÇÃO RPPS (PSS)', value: effectiveState.pssMensal, type: 'D' });
        if ((effectiveState.inssMensal ?? 0) > 0) rows.push({ label: 'CONTRIBUIÇÃO RGPS (INSS)', value: effectiveState.inssMensal!, type: 'D' });
        if (effectiveState.pssEA > 0) rows.push({ label: 'CONTRIBUIÇÃO RPPS-EA', value: effectiveState.pssEA, type: 'D' });
        if (effectiveState.valFunprespNormal > 0) rows.push({ label: effectiveState.funprespParticipacao === 'vinculado' ? 'FUNPRESP-JUD CONTRIBUIÇÃO VINCULADA' : 'FUNPRESP-JUD CONTRIBUIÇÃO NORMAL', value: effectiveState.valFunprespNormal, type: 'D' });
        if (effectiveState.valFunprespFacultativa > 0) rows.push({ label: 'FUNPRESP-JUD CONTRIBUIÇÃO FACULTATIVA / APORTE EM FOLHA', value: effectiveState.valFunprespFacultativa, type: 'D' });
        if (effectiveState.valFunpresp > 0 && !effectiveState.valFunprespNormal && !effectiveState.valFunprespFacultativa) rows.push({ label: 'FUNPRESP-JUD', value: effectiveState.valFunpresp, type: 'D' });
        if (effectiveState.valFunprespEA > 0) rows.push({ label: 'FUNPRESP-JUD RETROATIVOS', value: effectiveState.valFunprespEA, type: 'D' });
        if (effectiveState.valFunpresp13 > 0) rows.push({ label: 'FUNPRESP-JUD GRATIFICAÇÃO NATALINA (13º)', value: effectiveState.valFunpresp13, type: 'D' });
        const heIrMensal = Math.max(0, effectiveState.heIrMensal || 0);
        const heIrEA = Math.max(0, effectiveState.heIrEA || 0);
        const substIrMensal = Math.max(0, effectiveState.substIrMensal || 0);
        const substIrEA = Math.max(0, effectiveState.substIrEA || 0);
        const geccIrMensal = effectiveState.geccMemory?.irMensal ?? 0;
        const geccIrEA = effectiveState.geccMemory?.irEA ?? 0;
        const irMensalOutrasRubricas = Math.max(0, roundCurrency((effectiveState.irMensal || 0) - heIrMensal - substIrMensal - geccIrMensal - occupationalIrMensalTotal));
        if (irMensalOutrasRubricas > 0) rows.push({ label: 'IMPOSTO DE RENDA-EC (DEMAIS RUBRICAS)', value: irMensalOutrasRubricas, type: 'D' });
        if (heIrMensal > 0) rows.push({ label: 'IMPOSTO DE RENDA-EC (HORA EXTRA)', value: heIrMensal, type: 'D' });
        if (substIrMensal > 0) rows.push({ label: 'IMPOSTO DE RENDA-EC (SUBSTITUIÇÃO)', value: substIrMensal, type: 'D' });
        occupationalPays.forEach((pay, index) => {
            const instanceSuffix = occupationalPays.length > 1 ? ` — INSTÂNCIA ${index + 1}` : '';
            const occupationalLabel = pay.label.toUpperCase();
            if (pay.irMensal) rows.push({ label: `IMPOSTO DE RENDA (${occupationalLabel}${instanceSuffix})`, value: pay.irMensal, type: 'D' });
            if (pay.irEA) rows.push({ label: `IMPOSTO DE RENDA-EA (${occupationalLabel}${instanceSuffix})`, value: pay.irEA, type: 'D' });
        });
        if (geccIrMensal > 0) rows.push({ label: 'IMPOSTO DE RENDA-EC (GECC)', value: geccIrMensal, type: 'D' });
        if (heIrEA > 0) rows.push({ label: 'IMPOSTO DE RENDA-EA (HORA EXTRA)', value: heIrEA, type: 'D' });
        if (substIrEA > 0) rows.push({ label: 'IMPOSTO DE RENDA-EA (SUBSTITUIÇÃO)', value: substIrEA, type: 'D' });
        if (geccIrEA > 0) rows.push({ label: 'IMPOSTO DE RENDA-EA (GECC)', value: geccIrEA, type: 'D' });

        effectiveState.rubricasExtras.filter(r => r.tipo === 'C' && r.isEA && !effectiveState.irEaCurrentYearKeys?.includes(`rubrica:${r.id}`)).forEach((rubrica, index) => {
            const value = effectiveState.irEaEntryTax?.[`rubrica:${rubrica.id}`] ?? 0;
            if (value > 0) rows.push({ label: `IMPOSTO DE RENDA-EA (${(rubrica.descricao.trim() || `RUBRICA MANUAL ${index + 1}`).toUpperCase()})`, value, type: 'D' });
        });

        if (effectiveState.irFerias > 0) rows.push({ label: 'IMPOSTO DE RENDA (FÉRIAS)', value: effectiveState.irFerias, type: 'D' });
        if ((effectiveState.commissionVacationWithholding ?? 0) > 0) {
            const regime = effectiveState.commissionMemory?.regime === 'rgps' ? 'RGPS (INSS)' : 'RPPS (PSS)';
            rows.push({ label: `CONTRIBUIÇÃO ${regime} — FÉRIAS`, value: effectiveState.commissionVacationWithholding!, type: 'D' });
        }
        if (effectiveState.feriasDesc && effectiveState.feriasDesc > 0) rows.push({ label: 'ADICIONAL 1/3 DE FÉRIAS (ANTECIPADO)', value: effectiveState.feriasDesc, type: 'D' });
        if (effectiveState.pss13 && effectiveState.pss13 > 0) rows.push({ label: 'CONTRIBUIÇÃO RPPS-GN(13º) ATIVO EC', value: effectiveState.pss13, type: 'D' });
        if ((effectiveState.inss13 ?? 0) > 0) rows.push({ label: 'CONTRIBUIÇÃO RGPS (INSS) — 13º', value: effectiveState.inss13!, type: 'D' });
        if (effectiveState.ir13 && effectiveState.ir13 > 0) rows.push({ label: 'IMPOSTO DE RENDA-GN(13º) EC', value: effectiveState.ir13, type: 'D' });
        if (!effectiveState.thirteenthMemory && effectiveState.debitoPrimeiraParcela13 > 0) rows.push({ label: 'GRATIFICACAO NATALINA-ADIANT. 1a PARCELA (ABATIMENTO)', value: effectiveState.debitoPrimeiraParcela13, type: 'D', displayGroup: 'thirteenth-advance' });
        if (effectiveState.abateTetoMemory?.status === 'ready' && effectiveState.abateTetoMemory.amount > 0) {
            const label = effectiveState.abateTetoMemory.substitutionEstimate
                ? 'Abate-teto constitucional (estimado)' : 'Abate-teto constitucional';
            rows.push({ label, type: 'D', value: effectiveState.abateTetoMemory.amount });
        }
        if (effectiveState.auxTransporteDesc > 0) rows.push({ label: 'COTA-PARTE AUXÍLIO-TRANSPORTE', value: effectiveState.auxTransporteDesc, type: 'D' });
        if (effectiveState.emprestimos > 0) rows.push({ label: 'CONSIGNAÇÕES / EMPRÉSTIMOS', value: effectiveState.emprestimos, type: 'D' });
        if (effectiveState.planoSaude > 0) rows.push({ label: 'PLANO DE SAÚDE', value: effectiveState.planoSaude, type: 'D' });
        if (effectiveState.pensao > 0) rows.push({ label: 'PENSÃO ALIMENTÍCIA', value: effectiveState.pensao, type: 'D' });

        // Preserve row identity for presentation without changing the persisted row format.
        const dailiesStart = rows.length;
        const embarkationLabel = (courtConfig?.dailies?.embarkationLabel?.trim() || 'Adicional de embarque');
        const embarkationLabelUpper = embarkationLabel.toUpperCase();
        const dailiesParams = mapStateToAgencyParams(effectiveState, agency?.slug || courtConfig?.orgSlug || '', courtConfig ?? undefined);
        const diariasAdicionalEmbarque = resolveDailiesEmbarkationAdditional({
            dailiesConfig: courtConfig?.dailies,
            embarkationType: dailiesParams.diariasEmbarque,
            trechosTransporte: dailiesParams.diariasTrechosTransporte
        });
        const diariasSemAdicionalEmbarque = Math.max(0, effectiveState.diariasBruto - diariasAdicionalEmbarque);

        if (diariasSemAdicionalEmbarque > 0) {
            rows.push({ label: `DIÁRIAS (SEM ${embarkationLabelUpper})`, value: diariasSemAdicionalEmbarque, type: 'C' });
        }
        if (diariasAdicionalEmbarque > 0) {
            rows.push({ label: `${embarkationLabelUpper} (DIÁRIAS)`, value: diariasAdicionalEmbarque, type: 'C' });
        }
        if (effectiveState.diariasBruto > 0 && diariasSemAdicionalEmbarque <= 0 && diariasAdicionalEmbarque <= 0) {
            rows.push({ label: 'DIÁRIAS', value: effectiveState.diariasBruto, type: 'C' });
        }
        if (effectiveState.diariasCorteLdo > 0) rows.push({ label: 'CORTE TETO LDO (DIÁRIAS)', value: effectiveState.diariasCorteLdo, type: 'D' });
        if (effectiveState.diariasGlosa > 0) rows.push({ label: 'ABATIMENTO BENEF. EXTERNO (ART. 4º)', value: effectiveState.diariasGlosa, type: 'D' });
        if (effectiveState.diariasDescAlim > 0) rows.push({ label: 'RESTITUIÇÃO AUX. ALIM. (DIÁRIAS)', value: effectiveState.diariasDescAlim, type: 'D' });
        if (effectiveState.diariasDescTransp > 0) rows.push({ label: 'RESTITUIÇÃO AUX. TRANSP. (DIÁRIAS)', value: effectiveState.diariasDescTransp, type: 'D' });

        const dailiesResultRows = rows.slice(dailiesStart);

        effectiveState.rubricasExtras.forEach((r, index) => {
            if (r.valor <= 0) {
                return;
            }

            const descricaoBase = r.descricao.trim() || `${r.tipo === 'C' ? 'CREDITO' : 'DESCONTO'} MANUAL ${index + 1}`;
            const bases: string[] = [];
            if (r.incideIR) bases.push('BASE IR');
            if (r.isEA) bases.push(effectiveState.irEaCurrentYearKeys?.includes(`rubrica:${r.id}`) ? 'BASE IR' : 'BASE IR (EA)');
            if (effectiveState.commissionProfile?.kind === 'exclusive_cj' && r.incideINSS) bases.push('BASE INSS');
            if (!effectiveState.commissionProfile) {
                if (r.incidePSS) bases.push('BASE PSS');
                if (r.pssCompetenciaSeparada) bases.push('BASE PSS (EA)');
                if (r.incideFunpresp) bases.push('BASE FUNPRESP');
                if (r.funprespCompetenciaSeparada) bases.push('FUNPRESP POR COMPETÊNCIA');
            }
            const sufixoBase = bases.length > 0 ? ` (${bases.join(' | ')})` : '';

            rows.push({
                label: `${descricaoBase}${sufixoBase}`.toUpperCase(),
                value: r.valor,
                type: r.tipo
            });
        });

        const creditRows = rows.filter(row => row.type === 'C');
        const debitRows = rows.filter(row => row.type === 'D');
        return { resultRows: [...creditRows, ...debitRows], dailiesResultRows };
    }, [effectiveState, courtConfig, calculationStatus, agency?.slug]);

    const { resultRows, dailiesResultRows } = resultGroups;
    return { effectiveState, calculatedState, resultRows, dailiesResultRows, calculationStatus, calculationError, calculationPending,
        pensionContexts: isCurrent ? completed.pensionContexts ?? null : null };
};
