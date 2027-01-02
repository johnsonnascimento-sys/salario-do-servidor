import { normalizeIncidenceChoices } from './creditIncidenceChoices';
import { splitCompensatoryLeaveInputs } from '../types/licenca';
import { CalculatorState, CalculatedPayrollState, INITIAL_STATE, OvertimeEntry } from '../types';
import type { PayslipResultRow } from '../types/user';
import { resolveBenefitValueMode } from '../services/config/benefitReference';
import { restoreLegacyBenefits } from './calculatorLegacyHydration';
import { normalizeDailiesAbroad } from './dailiesAbroad';
import { hydrateHealthPlanInput, hydrateHousingAllowanceInput } from './healthAndHousingState';
import { hydrateConsignableMarginComposition, normalizeConsignableLoans } from './consignableMarginState';
import { readRegimeConfirmation } from './pensionRegimeStatus';

/** Freeze legacy historical fallbacks before a deliberate change to the monthly selection. */
export const applyCalculatorPatch = (previous: CalculatorState, patch: Partial<CalculatorState>): CalculatorState => {
    const pensionChanged = (patch.regimePrev !== undefined && patch.regimePrev !== previous.regimePrev) ||
        (patch.funprespParticipacao !== undefined && patch.funprespParticipacao !== previous.funprespParticipacao);
    const pensionRetroEntries = pensionChanged && patch.pensionRetroEntries === undefined
        ? (previous.pensionRetroEntries ?? []).map(entry => entry.modo === 'manual' || entry.vinculos !== undefined ? entry : {
            ...entry, regimePrev: entry.regimePrev ?? previous.regimePrev,
            participacao: entry.participacao ?? previous.funprespParticipacao,
        }) : patch.pensionRetroEntries ?? previous.pensionRetroEntries;
    return { ...previous, ...patch, pensionRetroEntries };
};

// These fields are both engine outputs and form inputs (amounts or enabled flags).
// Removing them loses vacation/13th selections when a payslip is reopened.
export const PERSISTED_CALCULATED_INPUT_KEYS = [
    'gratEspecificaValor',
    'ferias1_3', 'feriasDesc',
    'adiant13Venc', 'adiant13FC', 'segunda13Venc', 'segunda13FC',
] as const;

export const CALCULATED_STATE_KEYS: Array<keyof CalculatedPayrollState> = [
    'vencimento',
    'gaj',
    'remunerationModel',
    'funcaoValor',
    'commissionMemory',
    'rgpsMemory',
    'rgpsThirteenthMemory',
    'commissionIncomeTax',
    'originRemuneration',
    'inssMensal',
    'inss13',
    'commissionVacationWithholding',
    'commissionFoodAllowance',
    'diariasValorUnitario',
    'aqTituloValor',
    'aqTreinoValor',
    'gratEspecificaValor',
    'pssMensal',
    'pssEA',
    'valFunpresp',
    'valFunpresp13',
    'valFunprespEA',
    'valFunprespNormal',
    'valFunprespFacultativa',
    'pensionMemory',
    'incomeTaxMemory',
    'abateTetoMemory',
    'thirteenthMemory',
    'irMensal',
    'irEA',
    'irEaMemory',
    'irEaEntryTax',
    'irEaCurrentYearKeys',
    'overtimeCalculatedEntries',
    'nightShiftCalculatedEntries',
    'adicionalNoturnoTotal',
    'adicionalNoturnoIr',
    'adicionalNoturnoIrMensal',
    'adicionalNoturnoIrEA',
    'substitutionCalculatedEntries',
    'aqIr',
    'aqPss',
    'gratIr',
    'gratPss',
    'vantagensIr',
    'vantagensPss',
    'abonoIr',
    'abonoPermanencia',
    'auxAlimentacaoValor',
    'auxAlimentacaoRotulo',
    'cotaPreEscolarAplicada',
    'auxPreEscolarValor',
    'auxTransporteValor',
    'auxTransporteDesc',
    'ferias1_3',
    'feriasDesc',
    'irFerias',
    'gratNatalinaTotal',
    'abonoPerm13',
    'pss13',
    'ir13',
    'debitoPrimeiraParcela13',
    'adiant13Venc',
    'adiant13FC',
    'segunda13Venc',
    'segunda13FC',
    'heVal50',
    'heVal100',
    'heTotal',
    'heIr',
    'heIrMensal',
    'heIrEA',
    'hePss',
    'substTotal',
    'substIr',
    'substIrMensal',
    'substIrEA',
    'substPss',
    'diariasValorTotal',
    'diariasBruto',
    'diariasGlosa',
    'diariasCorteLdo',
    'diariasDescAlim',
    'diariasDescTransp',
    'diariasDescTranspRetorno',
    'diariasDiasDescontoAlimentacaoCalc',
    'diariasDiasDescontoTransporteCalc',
    'diariasVeiculoProprioKmConsiderado',
    'diariasVeiculoProprioValor',
    'diariasExteriorMemory',
    'licencaValor',
    'licencaBageValor',
    'transporteIndenizacaoValor',
    'transporteIndenizacaoMemory',
    'auxilioNatalidade',
    'birthAllowanceMemory',
    'planoSaudeValor',
    'healthPlanMemory',
    'emprestimosConsignadosTotal',
    'consignableMarginMemory',
    'auxilioMoradia',
    'housingAllowanceMemory',
    'geccValor', 'geccMemory', 'occupationalPayMemory', 'occupationalPayMemories',
    'gaactaValor',
    'gaactaBaseCalculo',
    'gaactaCorteTeto',
    'rubricasTax',
    'militaryMemory',
    'stateCivilMemory',
    'tablesUsed',
    'totalBruto',
    'totalDescontos',
    'liquido',
];

export const getEmptyCalculatedPayrollState = (): CalculatedPayrollState =>
    Object.fromEntries(
        CALCULATED_STATE_KEYS.map((key) => [key, INITIAL_STATE[key]])
    ) as CalculatedPayrollState;

export const stripCalculatedFieldsFromCalculatorState = (state: CalculatorState): Partial<CalculatorState> => {
    const snapshot: Partial<CalculatorState> = { ...state };
    CALCULATED_STATE_KEYS.forEach((key) => {
        if (!PERSISTED_CALCULATED_INPUT_KEYS.some((inputKey) => inputKey === key)) {
            delete snapshot[key];
        }
    });
    return snapshot;
};

const createEntryId = (prefix: string) => {
    if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
        return `${prefix}-${crypto.randomUUID()}`;
    }
    return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2)}`;
};

/** Captures the resolved audit fields alongside the editable inputs. */
export const buildCalculatorSnapshot = (state: CalculatorState, calculatedState: CalculatedPayrollState) => ({
    ...stripCalculatedFieldsFromCalculatorState(state),
    auxAlimentacaoModo: resolveBenefitValueMode(state.auxAlimentacaoModo, state.auxAlimentacao),
    cotaPreEscolarModo: resolveBenefitValueMode(state.cotaPreEscolarModo, state.cotaPreEscolar),
    remunerationModel: calculatedState.remunerationModel,
    pensionMemory: calculatedState.pensionMemory,
    incomeTaxMemory: calculatedState.incomeTaxMemory,
    abateTetoMemory: calculatedState.abateTetoMemory,
    commissionMemory: calculatedState.commissionMemory,
    rgpsMemory: calculatedState.rgpsMemory,
    rgpsThirteenthMemory: calculatedState.rgpsThirteenthMemory,
    commissionIncomeTax: calculatedState.commissionIncomeTax,
    diariasValorTotal: calculatedState.diariasValorTotal,
    healthPlanMemory: calculatedState.healthPlanMemory,
    housingAllowanceMemory: calculatedState.housingAllowanceMemory,
    consignableMarginMemory: calculatedState.consignableMarginMemory,
    ...(calculatedState.militaryMemory && { militaryMemory: calculatedState.militaryMemory }),
    ...(calculatedState.stateCivilMemory && { stateCivilMemory: calculatedState.stateCivilMemory }),
    ...(calculatedState.tablesUsed && { tablesUsed: calculatedState.tablesUsed }),
});

const cloneCalculatorSnapshot = (snapshot: unknown): Partial<CalculatorState> => {
    if (!snapshot || typeof snapshot !== 'object') {
        return {};
    }

    try {
        if (typeof structuredClone === 'function') {
            return structuredClone(snapshot) as Partial<CalculatorState>;
        }
    } catch (_error) {
        // fallback abaixo
    }

    try {
        return JSON.parse(JSON.stringify(snapshot)) as Partial<CalculatorState>;
    } catch (_error) {
        return snapshot as Partial<CalculatorState>;
    }
};

export const hydrateCalculatorState = (snapshot: unknown, savedRows: PayslipResultRow[] = []): CalculatorState => {
    if (!snapshot || typeof snapshot !== 'object') {
        return INITIAL_STATE;
    }

    const clonedSnapshot = cloneCalculatorSnapshot(snapshot);
    const safeSnapshot = splitCompensatoryLeaveInputs(clonedSnapshot);
    restoreLegacyBenefits(safeSnapshot, savedRows);
    if (clonedSnapshot.licencaModalidade === 'lotacao_bage') {
        safeSnapshot.licencaBageValor = clonedSnapshot.licencaBageValor ?? clonedSnapshot.licencaValor ?? 0;
        safeSnapshot.licencaValor = 0;
    }
    // O antigo padrão true não registrava se houve escolha do usuário.
    // Solicita confirmação explícita uma vez, preservando escolhas posteriores.
    if (safeSnapshot.pensaoGAACTAEscolhaExplicita !== true) {
        safeSnapshot.pensaoIncideGAACTA = false;
    }
    // Older snapshots omitted these inputs. Recover only missing fields from
    // their saved breakdown; explicit values (including zero) remain authoritative.
    const legacyInputs: Array<{
        key: typeof PERSISTED_CALCULATED_INPUT_KEYS[number];
        label: string;
        type: 'C' | 'D';
        manual: boolean;
    }> = [
        { key: 'ferias1_3', label: 'ADICIONAL 1/3 FÉRIAS', type: 'C', manual: Boolean(safeSnapshot.manualFerias) },
        { key: 'feriasDesc', label: 'ADICIONAL 1/3 DE FÉRIAS (ANTECIPADO)', type: 'D', manual: true },
        { key: 'adiant13Venc', label: 'GRATIFICACAO NATALINA-ADIANT. 1a PARCELA ATIVO EC', type: 'C', manual: Boolean(safeSnapshot.manualAdiant13) },
        { key: 'adiant13FC', label: 'GRATIFICACAO NATALINA-ADIANT. 1a PARCELA FC/CJ ATIVO EC', type: 'C', manual: Boolean(safeSnapshot.manualAdiant13) },
        { key: 'segunda13Venc', label: 'GRATIFICACAO NATALINA-2a PARCELA ATIVO EC', type: 'C', manual: safeSnapshot.segunda13ModoVenc ? safeSnapshot.segunda13ModoVenc === 'manual' : Boolean(safeSnapshot.manualAdiant13) },
        { key: 'segunda13FC', label: 'GRATIFICACAO NATALINA-2a PARCELA FC/CJ ATIVO EC', type: 'C', manual: safeSnapshot.segunda13ModoFC ? safeSnapshot.segunda13ModoFC === 'manual' : Boolean(safeSnapshot.manualAdiant13) },
    ];
    legacyInputs.forEach(({ key, label, type, manual }) => {
        if (safeSnapshot[key] !== undefined && safeSnapshot[key] !== null) return;
        const row = savedRows.find((item) => item.label === label && item.type === type);
        const value = Number(row?.value);
        if (Number.isFinite(value) && value > 0) {
            safeSnapshot[key] = manual ? value : 1;
        }
    });
    const merged = {
        ...INITIAL_STATE,
        ...safeSnapshot,
        abateTetoVersion: safeSnapshot.abateTetoVersion === 1 ? 1 as const : undefined,
        abateTetoSubstitutionEstimate: typeof safeSnapshot.abateTetoSubstitutionEstimate === 'boolean'
            ? safeSnapshot.abateTetoSubstitutionEstimate
            : undefined,
        abateTetoComposicao: safeSnapshot.abateTetoComposicao && typeof safeSnapshot.abateTetoComposicao === 'object' && !Array.isArray(safeSnapshot.abateTetoComposicao)
            ? Object.fromEntries(
                Object.entries(safeSnapshot.abateTetoComposicao)
                    .filter((entry): entry is [string, boolean] => typeof entry[0] === 'string' && typeof entry[1] === 'boolean')
            )
            : undefined,
        // Legacy manual deduction fields are reset to 0; custom discounts belong in Rubricas Manuais.
        emprestimos: 0,
        planoSaude: 0,
        pensao: safeSnapshot.pensaoAlimenticiaAtiva ? Number(safeSnapshot.pensao || 0) : 0,
    };
    const inferredFunctionFromSubstDias = Object.entries(merged.substDias || {}).find(([, days]) => Number(days || 0) > 0)?.[0] || '';
    const inferredFunctionFromEntries = Array.isArray(merged.substitutionEntries)
        ? merged.substitutionEntries
            .flatMap((entry) => Object.entries(entry?.dias || {}))
            .find(([, days]) => Number(days || 0) > 0)?.[0] || ''
        : '';
    const resolvedFuncao = String(merged.funcao || inferredFunctionFromSubstDias || inferredFunctionFromEntries || '').trim();

    return {
        ...merged,
        regimePrevConfirmacao: readRegimeConfirmation(merged.regimePrevConfirmacao),
        funcao: resolvedFuncao,
        funprespRevisarOpcoes: safeSnapshot.funprespRevisarOpcoes ?? (
            safeSnapshot.funprespParticipacao === 'patrocinado' &&
            safeSnapshot.funprespIncluirFC === undefined
        ),
        pensionRetroEntries: Array.isArray(merged.pensionRetroEntries) ? merged.pensionRetroEntries : [],
        rubricasExtras: Array.isArray(merged.rubricasExtras) ? merged.rubricasExtras : [],
        overtimeEntries: Array.isArray(merged.overtimeEntries)
            ? merged.overtimeEntries.map((entry) => {
                const nextEntry: OvertimeEntry = {
                    ...entry,
                    id: entry?.id || createEntryId('he-entry'),
                    qtd50: Math.max(0, Number(entry?.qtd50 || 0)),
                    qtd100: Math.max(0, Number(entry?.qtd100 || 0)),
                    isEA: Boolean(entry?.isEA),
                    excluirIR: Boolean(entry?.excluirIR),
                };
                if (entry?.divisor !== undefined) {
                    nextEntry.divisor = Math.max(1, Number(entry.divisor) || 0);
                }
                if (entry?.jornadaSemanal !== undefined) {
                    nextEntry.jornadaSemanal = Math.max(1, Number(entry.jornadaSemanal) || 0);
                }
                if (entry?.jornadaPersonalizada !== undefined) {
                    nextEntry.jornadaPersonalizada = Boolean(entry.jornadaPersonalizada);
                }
                if (entry?.emRecesso !== undefined) {
                    nextEntry.emRecesso = Boolean(entry.emRecesso);
                }
                if (entry?.incluirNoturno !== undefined) {
                    nextEntry.incluirNoturno = Boolean(entry.incluirNoturno);
                }
                if (entry?.qtd50Noturna !== undefined) {
                    nextEntry.qtd50Noturna = Math.max(0, Number(entry.qtd50Noturna) || 0);
                }
                if (entry?.qtd100Noturna !== undefined) {
                    nextEntry.qtd100Noturna = Math.max(0, Number(entry.qtd100Noturna) || 0);
                }
                if (entry?.horasNoturnasJaConvertidas !== undefined) {
                    nextEntry.horasNoturnasJaConvertidas = Boolean(entry.horasNoturnasJaConvertidas);
                }
                return nextEntry;
            })
            : [],
        nightShiftEntries: Array.isArray(merged.nightShiftEntries)
            ? merged.nightShiftEntries.map((entry) => ({
                ...entry,
                id: entry?.id || createEntryId('noturno-entry'),
                horasRelogio: Math.max(0, Number(entry?.horasRelogio || 0)),
                horasJaConvertidas: Boolean(entry?.horasJaConvertidas),
                isEA: Boolean(entry?.isEA),
                excluirIR: Boolean(entry?.excluirIR),
                ...(entry?.divisor !== undefined ? { divisor: Math.max(1, Number(entry.divisor) || 0) } : {}),
                ...(entry?.jornadaSemanal !== undefined ? { jornadaSemanal: Math.max(1, Number(entry.jornadaSemanal) || 0) } : {}),
                ...(entry?.jornadaPersonalizada !== undefined ? { jornadaPersonalizada: Boolean(entry.jornadaPersonalizada) } : {}),
            }))
            : [],
            substitutionEntries: Array.isArray(merged.substitutionEntries)
            ? merged.substitutionEntries.map((entry) => ({
                ...entry,
                id: entry?.id || createEntryId('subst-entry'),
                dias: entry?.dias && typeof entry.dias === 'object' ? entry.dias : {},
                isEA: Boolean(entry?.isEA),
                pssIsEA: Boolean(entry?.pssIsEA),
            }))
            : [],
        diariasFeriados: Array.isArray(merged.diariasFeriados)
            ? merged.diariasFeriados.filter((d): d is string => typeof d === 'string')
            : [],
        // Legacy snapshots used only completo/metade; do not turn absence into an explicit zero-leg selection.
        diariasTrechosTransporte: Array.isArray(safeSnapshot.diariasTrechosTransporte)
            ? safeSnapshot.diariasTrechosTransporte.filter((leg): leg is string => typeof leg === 'string')
            : undefined,
        licencaDias: Math.max(0, merged.licencaModalidade && merged.licencaModalidade !== 'historica' ? Number(merged.licencaDias) || 0 : Math.floor(Number(merged.licencaDias) || 0)),
        geccEntries: Array.isArray(merged.geccEntries) ? merged.geccEntries.map(entry => ({ ...entry, id: entry.id || createEntryId('gecc') })) : [],
        occupationalPayEntries: Array.isArray(safeSnapshot.occupationalPayEntries)
            ? safeSnapshot.occupationalPayEntries.map(entry => ({ ...entry, id: entry?.id || createEntryId('occupational') }))
            : safeSnapshot.occupationalPay ? [{ ...safeSnapshot.occupationalPay, id: createEntryId('occupational') }] : [],
        transporteIndenizacaoAtivo: merged.transporteIndenizacaoAtivo === true,
        // Keep invalid days visible for validation; never silently truncate a decimal into a payable day.
        transporteIndenizacaoDias: Number.isFinite(Number(merged.transporteIndenizacaoDias))
            ? Number(merged.transporteIndenizacaoDias) : 0,
        auxilioNatalidadeAtivo: merged.auxilioNatalidadeAtivo === true,
        auxilioNatalidadeQtd: Number.isInteger(Number(merged.auxilioNatalidadeQtd)) && Number(merged.auxilioNatalidadeQtd) >= 1
            ? Number(merged.auxilioNatalidadeQtd) : 1,
        planoSaudeAtivo: merged.planoSaudeAtivo === true,
        planoSaudeInput: merged.planoSaudeAtivo ? hydrateHealthPlanInput(merged.planoSaudeInput) : undefined,
        emprestimosConsignadosAtivo: merged.emprestimosConsignadosAtivo === true ||
            (Array.isArray(merged.emprestimosConsignadosLista) && merged.emprestimosConsignadosLista.length > 0),
        emprestimosConsignadosLista: normalizeConsignableLoans(
            merged.emprestimosConsignadosLista,
            merged.emprestimosConsignadosAtivo ? merged.emprestimos : undefined,
        ),
        margemConsignavelPercentual: typeof merged.margemConsignavelPercentual === 'number' &&
            Number.isFinite(merged.margemConsignavelPercentual) &&
            merged.margemConsignavelPercentual > 0 &&
            merged.margemConsignavelPercentual <= 100
            ? merged.margemConsignavelPercentual
            : undefined,
        margemConsignavelComposicao: hydrateConsignableMarginComposition(merged.margemConsignavelComposicao),
        auxilioMoradiaAtivo: merged.auxilioMoradiaAtivo === true,
        auxilioMoradiaInput: merged.auxilioMoradiaAtivo ? hydrateHousingAllowanceInput(merged.auxilioMoradiaInput) : undefined,
        gaactaAtivo: Boolean(merged.gaactaAtivo),
        gaactaRecesso: Boolean(merged.gaactaRecesso),
        gaactaLotacao: typeof merged.gaactaLotacao === 'string' ? merged.gaactaLotacao : undefined,
        gaactaPercentualInformado: typeof merged.gaactaPercentualInformado === 'number' && Number.isFinite(merged.gaactaPercentualInformado)
            ? Math.max(0, merged.gaactaPercentualInformado) : undefined,
        gaactaPercentual: Math.max(0, Number(merged.gaactaPercentual) || 0),
        gaactaIncideVencimento: merged.gaactaIncideVencimento !== false,
        gaactaIncideGAJ: merged.gaactaIncideGAJ !== false,
        gaactaIncideFuncao: merged.gaactaIncideFuncao !== false,
        gaactaIncideAQTitulo: merged.gaactaIncideAQTitulo !== false,
        gaactaIncideAQTreino: merged.gaactaIncideAQTreino !== false,
        gaactaIncideATS: merged.gaactaIncideATS !== false,
        gaactaIncideVPNI: merged.gaactaIncideVPNI !== false,
        gaactaIncideAbono: merged.gaactaIncideAbono !== false,
        gaactaIncideGrat: Boolean(merged.gaactaIncideGrat),
        gaactaOutrasParcelas: Math.max(0, Number(merged.gaactaOutrasParcelas) || 0),
        gaactaManualBase: Boolean(merged.gaactaManualBase),
        gaactaBaseManualValor: Math.max(0, Number(merged.gaactaBaseManualValor) || 0),
        gaactaRubricasInclusas: typeof merged.gaactaRubricasInclusas === 'object' && merged.gaactaRubricasInclusas !== null ? { ...merged.gaactaRubricasInclusas } : {},
        gratIncideVencimento: merged.gratIncideVencimento !== false,
        gratIncideGAJ: Boolean(merged.gratIncideGAJ),
        gratIncideFuncao: Boolean(merged.gratIncideFuncao),
        gratIncideAQTitulo: Boolean(merged.gratIncideAQTitulo),
        gratIncideAQTreino: Boolean(merged.gratIncideAQTreino),
        gratIncideATS: Boolean(merged.gratIncideATS),
        gratIncideVPNI: Boolean(merged.gratIncideVPNI),
        gratIncideAbono: Boolean(merged.gratIncideAbono),
        gratOutrasParcelas: Math.max(0, Number(merged.gratOutrasParcelas) || 0),
        gratRubricasInclusas: typeof merged.gratRubricasInclusas === 'object' && merged.gratRubricasInclusas !== null ? { ...merged.gratRubricasInclusas } : {},
        feriasIncideVencimento: merged.feriasIncideVencimento !== false,
        feriasIncideGAJ: merged.feriasIncideGAJ !== false,
        feriasIncideFuncao: merged.feriasIncideFuncao !== false,
        feriasIncideAQTitulo: merged.feriasIncideAQTitulo !== false,
        feriasIncideAQTreino: merged.feriasIncideAQTreino !== false,
        feriasIncideATS: merged.feriasIncideATS !== false,
        feriasIncideVPNI: merged.feriasIncideVPNI !== false,
        feriasIncideAbono: merged.feriasIncideAbono !== false,
        feriasIncideGrat: merged.feriasIncideGrat !== false,
        feriasOutrasParcelas: Math.max(0, Number(merged.feriasOutrasParcelas) || 0),
        feriasRubricasInclusas: typeof merged.feriasRubricasInclusas === 'object' && merged.feriasRubricasInclusas !== null ? { ...merged.feriasRubricasInclusas } : {},
        decimoIncideVencimento: merged.decimoIncideVencimento !== false,
        decimoIncideGAJ: merged.decimoIncideGAJ !== false,
        decimoIncideFuncao: merged.decimoIncideFuncao !== false,
        decimoIncideAQTitulo: merged.decimoIncideAQTitulo !== false,
        decimoIncideAQTreino: merged.decimoIncideAQTreino !== false,
        decimoIncideATS: merged.decimoIncideATS !== false,
        decimoIncideVPNI: merged.decimoIncideVPNI !== false,
        decimoIncideAbono: merged.decimoIncideAbono !== false,
        decimoIncideGrat: merged.decimoIncideGrat !== false,
        decimoOutrasParcelas: Math.max(0, Number(merged.decimoOutrasParcelas) || 0),
        decimoRubricasInclusas: typeof merged.decimoRubricasInclusas === 'object' && merged.decimoRubricasInclusas !== null ? { ...merged.decimoRubricasInclusas } : {},
        feriasIncidencias: normalizeIncidenceChoices(merged.feriasIncidencias),
        decimoIncidencias: normalizeIncidenceChoices(merged.decimoIncidencias),
        diariasAssessoramentoMagistrado: Boolean(merged.diariasAssessoramentoMagistrado),
        diariasAcompanhamentoIntegral: Boolean(merged.diariasAcompanhamentoIntegral),
        diariasAutoridadeAssistida: (
            merged.diariasAutoridadeAssistida === 'ministro_cjf' ||
            merged.diariasAutoridadeAssistida === 'ministro_stm' ||
            merged.diariasAutoridadeAssistida === 'juiz_federal' ||
            merged.diariasAutoridadeAssistida === 'juiz_militar' ||
            merged.diariasAutoridadeAssistida === 'desembargador_trt' ||
            merged.diariasAutoridadeAssistida === 'juiz_trabalho' ||
            merged.diariasAutoridadeAssistida === 'ministro_tse' ||
            merged.diariasAutoridadeAssistida === 'desembargador_tjdft' ||
            merged.diariasAutoridadeAssistida === 'juiz_tjdft' ||
            merged.diariasAutoridadeAssistida === 'ministro_stf' ||
            merged.diariasAutoridadeAssistida === 'ministro_stj' ||
            merged.diariasAutoridadeAssistida === 'juiz_stj' ||
            merged.diariasAutoridadeAssistida === 'pgr_subprocurador' ||
            merged.diariasAutoridadeAssistida === 'procurador_regional' ||
            merged.diariasAutoridadeAssistida === 'procurador_republica'
        )
            ? merged.diariasAutoridadeAssistida
            : 'desembargador_trf',
        diariasReducoes: Array.isArray(merged.diariasReducoes) ? merged.diariasReducoes.filter(id => typeof id === 'string') : [],
        diariasEquipeTrabalho: Boolean(merged.diariasEquipeTrabalho),
        diariasEquipeTrabalhoMaiorCargo: String(merged.diariasEquipeTrabalhoMaiorCargo || '').trim(),
        diariasVeiculoProprioKm: Math.max(0, Number(merged.diariasVeiculoProprioKm) || 0),
        ...(Number(merged.diariasCidadesDestino) >= 1 ? { diariasCidadesDestino: Math.floor(Number(merged.diariasCidadesDestino)) } : { diariasCidadesDestino: undefined }),
        diariasExterior: normalizeDailiesAbroad(merged.diariasExterior),
    };
};

export const loadCalculatorDraftState = (): CalculatorState => INITIAL_STATE;
