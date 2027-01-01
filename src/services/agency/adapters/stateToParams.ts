import { splitCompensatoryLeaveInputs } from '../../../types/licenca';
import { CalculatorState, CourtConfig } from '../../../types';
import { IAgencyCalculationParams } from '../engine/types';
import { resolveAtsRubrics } from '../engine/modules/atsCalculations';
import { applyCommissionProfile } from '../engine/modules/commissionContext';
import { usesCjfOccupationalRule } from '../engine/modules/occupationalPayCalculations';
import { normalizeAssistedAuthority, resolveOrgCapabilities } from '../../config/orgCapabilities';
import { mapMilitaryStateToParams } from './militaryStateToParams';
import { mapStateCivilStateToParams } from './stateCivilStateToParams';
import { getTablesForPeriod, toCurrencyCents } from '../../../utils/calculations';

/**
 * Adaptador: Converte estado React para parâmetros do motor de cálculo da agência.
 * 
 * @param state - Estado completo da calculadora React
 * @param orgSlug - Slug da agência (pju, jmu, stm)
 * @returns Parâmetros formatados para o motor de cálculo da agência.
 */
/** Separa a pensão com título entre folha mensal, 13º e férias. */
function resolveAlimonyDeduction(state: CalculatorState) {
    if (!state.pensaoAlimenticiaAtiva || state.pensaoTituloJudicial !== true) return undefined;
    const cents = (value: number | undefined) => Math.max(0, toCurrencyCents(Number(value) || 0));
    const total = cents(state.pensao);
    const percentage = state.pensaoTipo !== 'fixo';
    const decimo = percentage ? Math.min(total, cents(state.pensaoParcela13)) : 0;
    const ferias = percentage ? Math.min(total - decimo, cents(state.pensaoParcelaFerias)) : 0;
    return { mensal: (total - decimo - ferias) / 100, decimo: decimo / 100, ferias: ferias / 100 };
}

export function mapStateToAgencyParams(
    state: CalculatorState,
    orgSlug: string = 'jmu',
    agencyConfig?: CourtConfig
): IAgencyCalculationParams {
    if (agencyConfig?.militaryPayroll && state.military) return mapMilitaryStateToParams(state, orgSlug, agencyConfig);
    if (agencyConfig?.stateCivilPayroll) return mapStateCivilStateToParams(state, orgSlug, agencyConfig);
    state = splitCompensatoryLeaveInputs(state);
    const ats = resolveAtsRubrics(state.rubricasExtras, { ...state, agencyConfig });
    const dailiesCap = resolveOrgCapabilities(agencyConfig).dailies;
    const competencia = `${state.anoRef}-${String(['JANEIRO', 'FEVEREIRO', 'MARÇO', 'ABRIL', 'MAIO', 'JUNHO', 'JULHO', 'AGOSTO', 'SETEMBRO', 'OUTUBRO', 'NOVEMBRO', 'DEZEMBRO'].indexOf(state.mesRef.toUpperCase()) + 1).padStart(2, '0')}`;
    const occupationalEntries = Array.isArray(state.occupationalPayEntries)
        ? state.occupationalPayEntries
        : state.occupationalPay ? [{ ...state.occupationalPay, id: 'occupational-legacy' }] : [];
    const occupationalPayEntries = occupationalEntries.map(entry => {
        const careerSalary = !state.commissionProfile
            ? getTablesForPeriod(state.periodo, agencyConfig).salario[state.cargo]?.[state.padrao]
            : undefined;
        if (!state.commissionProfile && careerSalary !== undefined && careerSalary > 0) return { ...entry, basicSalary: careerSalary };
        if (entry.modality === 'danger') return { ...entry, basicSalary: undefined };
        if (state.commissionProfile?.kind === 'external' && usesCjfOccupationalRule(agencyConfig)) {
            return { ...entry, basicSalary: state.commissionProfile.originBasicSalary };
        }
        return entry;
    });
    return applyCommissionProfile({
        // Base (ICalculationParams)
        grossSalary: 0, // Ignorado pelo JMU (calcula de cargo/padrao)
        dependents: state.dependentes,
        // The header is the receipt month for this single-payroll simulation.
        irEaContext: {
            ...state.irEaContext,
            mesPagamento: competencia,
            deduzirDependentes: state.irEaContext?.deduzirDependentes ?? (state.dependentes > 0 ? true : false)
        },
        discounts: (
            (state.emprestimosConsignadosAtivo || (state.emprestimosConsignadosLista?.length ?? 0) > 0
                ? 0
                : toCurrencyCents(state.emprestimos)) +
            toCurrencyCents(state.planoSaude) +
            toCurrencyCents(state.pensao)
        ) / 100,
        otherDeductions: 0,
        rubricasExtras: ats.rubricas,
        geccEntries: state.geccEntries,
        occupationalPay: state.occupationalPay,
        occupationalPayEntries,
        atsCalculationError: ats.error,

        // Agency Slug
        orgSlug: orgSlug,
        agencyConfig,

        // Core Params
        periodo: state.periodo,
        abateTetoVersion: state.abateTetoVersion,
        abateTetoComposicao: state.abateTetoComposicao,
        abateTetoSubstitutionEstimate: state.abateTetoSubstitutionEstimate,
        commissionProfile: state.commissionProfile,
        cargo: state.cargo,
        padrao: state.padrao,
        performancePoints: state.performancePoints,
        funcao: state.funcao,

        // AQ
        aqTituloPerc: state.aqTituloPerc,
        aqTreinoPerc: state.aqTreinoPerc,
        aqTituloVR: state.aqTituloVR,
        aqTreinoVR: state.aqTreinoVR,

        // Renda Fixa
        recebeAbono: state.recebeAbono,
        gratEspecificaTipo: state.gratEspecificaTipo,
        gratEspecificaValor: state.gratEspecificaValor || 0,
        gratIncideVencimento: state.gratIncideVencimento !== false,
        gratIncideGAJ: Boolean(state.gratIncideGAJ),
        gratIncideFuncao: Boolean(state.gratIncideFuncao),
        gratIncideAQTitulo: Boolean(state.gratIncideAQTitulo),
        gratIncideAQTreino: Boolean(state.gratIncideAQTreino),
        gratIncideATS: Boolean(state.gratIncideATS),
        gratIncideVPNI: Boolean(state.gratIncideVPNI),
        gratIncideAbono: Boolean(state.gratIncideAbono),
        gratOutrasParcelas: state.gratOutrasParcelas || 0,
        gratRubricasInclusas: state.gratRubricasInclusas || {},
        vpni_lei: state.vpni_lei,
        vpni_decisao: state.vpni_decisao,
        ats: state.ats,

        // Deduções e Regime
        regimePrev: state.regimePrev,
        tabelaPSS: state.tabelaPSS,
        tabelaIR: state.tabelaIR,
        pssSobreFC: state.pssSobreFC,
        incidirPSSGrat: state.incidirPSSGrat,
        funprespParticipacao: state.funprespParticipacao,
        funprespAliq: state.funprespAliq,
        funprespFacul: state.funprespFacul,
        funprespRevisarOpcoes: state.funprespRevisarOpcoes,
        funprespBaseIntegral: state.funprespBaseIntegral,
        funprespVinculadaInicio: state.funprespVinculadaInicio,
        funprespIncluirFC: state.funprespIncluirFC,
        funprespIncluirGAS: state.funprespIncluirGAS,
        funprespIncluirGAE: state.funprespIncluirGAE,
        funprespIncluirAQTreino: state.funprespIncluirAQTreino,
        funprespFaculValor: state.funprespFaculValor,
        funprespFaculForma: state.funprespFaculForma,
        pensionRetroEntries: state.pensionRetroEntries,
        competencia,

        // Benefícios
        auxAlimentacao: state.auxAlimentacao,
        auxAlimentacaoModo: state.auxAlimentacaoModo,
        auxAlimentacaoRotuloSalvo: state.auxAlimentacaoProporcional ? state.auxAlimentacaoDetalhe : undefined,
        auxPreEscolarQtd: state.auxPreEscolarQtd,
        auxTransporteGasto: state.auxTransporteGasto,
        auxTransportePresencial: state.auxTransportePresencial,
        cotaPreEscolar: state.cotaPreEscolar,
        cotaPreEscolarModo: state.cotaPreEscolarModo,
        auxPreEscolarTotalSalvo: state.auxPreEscolarTotalSalvo,

        // Férias e 13º (Fase 7)
        tipoCalculo: state.tipoCalculo,
        manualFerias: state.manualFerias,
        ferias1_3: state.ferias1_3,
        feriasAntecipadas: state.feriasAntecipadas,
        feriasDesc: state.feriasDesc,
        feriasDescManual: state.feriasDescManual,
        feriasIncideVencimento: state.feriasIncideVencimento !== false,
        feriasIncideGAJ: state.feriasIncideGAJ !== false,
        feriasIncideFuncao: state.feriasIncideFuncao !== false,
        feriasIncideAQTitulo: state.feriasIncideAQTitulo !== false,
        feriasIncideAQTreino: state.feriasIncideAQTreino !== false,
        feriasIncideATS: state.feriasIncideATS !== false,
        feriasIncideVPNI: state.feriasIncideVPNI !== false,
        feriasIncideAbono: state.feriasIncideAbono !== false,
        feriasIncideGrat: state.feriasIncideGrat !== false,
        feriasOutrasParcelas: state.feriasOutrasParcelas || 0,
        feriasRubricasInclusas: state.feriasRubricasInclusas || {},
        feriasIncidencias: state.feriasIncidencias || {},
        thirteenthPayroll: state.thirteenthPayroll,
        manualAdiant13: state.manualAdiant13,
        adiant13Venc: state.adiant13Venc,
        adiant13FC: state.adiant13FC,
        segunda13Venc: state.segunda13Venc,
        segunda13FC: state.segunda13FC,
        segunda13ModoVenc: state.segunda13ModoVenc,
        segunda13ModoFC: state.segunda13ModoFC,
        decimoIncideVencimento: state.decimoIncideVencimento !== false,
        decimoIncideGAJ: state.decimoIncideGAJ !== false,
        decimoIncideFuncao: state.decimoIncideFuncao !== false,
        decimoIncideAQTitulo: state.decimoIncideAQTitulo !== false,
        decimoIncideAQTreino: state.decimoIncideAQTreino !== false,
        decimoIncideATS: state.decimoIncideATS !== false,
        decimoIncideVPNI: state.decimoIncideVPNI !== false,
        decimoIncideAbono: state.decimoIncideAbono !== false,
        decimoIncideGrat: state.decimoIncideGrat !== false,
        decimoOutrasParcelas: state.decimoOutrasParcelas || 0,
        decimoRubricasInclusas: state.decimoRubricasInclusas || {},
        decimoIncidencias: state.decimoIncidencias || {},

        // Hora Extra e Substituição (Fase 8)
        heQtd50: state.heQtd50 || 0,
        heQtd100: state.heQtd100 || 0,
        heIsEA: state.heIsEA,
        hePssIsEA: false,
        heExcluirIR: state.heExcluirIR,
        overtimeEntries: state.overtimeEntries,
    nightShiftEntries: state.nightShiftEntries,
        substitutionEntries: state.substitutionEntries,
        substDias: state.substDias,
        substIsEA: state.substIsEA,
        substPssIsEA: state.substPssIsEA,

        // Diárias e Licença (Fase 9)
        diariasQtd: state.diariasQtd || 0,
        diariasEmbarque: mapDiariasEmbarque(state.diariasEmbarque),
        diariasEmbarqueSentido: state.diariasEmbarqueSentido,
        // Órgãos com seletor completo/metade ignoram lista residual de trechos.
        diariasTrechosTransporte: dailiesCap.embarkationMode === 'selector'
            ? undefined : state.diariasTrechosTransporte,
        // Só multiplica o adicional nos órgãos que pagam por cidade.
        diariasCidadesDestino: agencyConfig?.dailies?.embarkationPerCity
            ? Math.max(1, Math.floor(Number(state.diariasCidadesDestino) || 1)) : undefined,
        diariasModoDesconto: state.diariasModoDesconto,
        diariasDataInicio: state.diariasDataInicio,
        diariasDataFim: state.diariasDataFim,
        diariasFeriados: state.diariasFeriados || [],
        diariasDiasDescontoAlimentacao: state.diariasDiasDescontoAlimentacao,
        diariasDiasDescontoTransporte: state.diariasDiasDescontoTransporte,
        diariasExtHospedagem: state.diariasExtHospedagem,
        diariasExtAlimentacao: state.diariasExtAlimentacao,
        diariasExtTransporte: state.diariasExtTransporte,
        diariasDescontarAlimentacao: state.diariasDescontarAlimentacao,
        diariasDescontarTransporte: state.diariasDescontarTransporte,
        diariasAssessoramentoMagistrado: Boolean(state.diariasAssessoramentoMagistrado),
        diariasAcompanhamentoIntegral: Boolean(state.diariasAcompanhamentoIntegral),
        diariasAutoridadeAssistida: normalizeAssistedAuthority(state.diariasAutoridadeAssistida, dailiesCap),
        diariasReducoes: state.diariasReducoes,
        diariasEquipeTrabalho: Boolean(state.diariasEquipeTrabalho),
        diariasEquipeTrabalhoMaiorCargo: state.diariasEquipeTrabalhoMaiorCargo,
        diariasVeiculoProprioKm: Math.max(0, Number(state.diariasVeiculoProprioKm) || 0),
        diariasComparacaoAerea: state.diariasComparacaoAerea,
        diariasExterior: state.diariasExterior,
        licencaDias: Math.max(0, state.licencaModalidade && state.licencaModalidade !== 'historica' ? Number(state.licencaDias) || 0 : Math.floor(Number(state.licencaDias) || 0)),
        transporteIndenizacaoAtivo: state.transporteIndenizacaoAtivo === true,
        transporteIndenizacaoDias: state.transporteIndenizacaoDias ?? 0,
        transporteIndenizacaoSelecao: state.transporteIndenizacaoSelecao,
        auxilioNatalidadeAtivo: state.auxilioNatalidadeAtivo === true,
        auxilioNatalidadeQtd: state.auxilioNatalidadeQtd ?? 1,
        planoSaudeAtivo: state.planoSaudeAtivo === true,
        planoSaudeInput: state.planoSaudeInput,
        emprestimosConsignadosAtivo: state.emprestimosConsignadosAtivo === true ||
            (Array.isArray(state.emprestimosConsignadosLista) && state.emprestimosConsignadosLista.length > 0),
        emprestimosConsignadosLista: state.emprestimosConsignadosLista,
        margemConsignavelPercentual: state.margemConsignavelPercentual,
        margemConsignavelComposicao: state.margemConsignavelComposicao,
        pensaoAlimenticiaValor: state.pensaoAlimenticiaAtiva ? Math.max(0, Number(state.pensao) || 0) : 0,
        pensaoDedutivelIr: resolveAlimonyDeduction(state),
        auxilioMoradiaAtivo: state.auxilioMoradiaAtivo === true,
        auxilioMoradiaInput: state.auxilioMoradiaInput,
        baseLicenca: state.baseLicenca,
        incluirAbonoLicenca: state.incluirAbonoLicenca,
        licencaComposicaoBase: state.licencaComposicaoBase,
        licencaBage: state.licencaBage,
        licencaModalidade: state.licencaModalidade,
        licencaDiasElegiveis: state.licencaDiasElegiveis,
        licencaResidenciaConfirmada: state.licencaResidenciaConfirmada,
        licencaComplementoBase: state.licencaComplementoBase,
        // GAACTA (Resolução STM nº 397/2026)
        gaactaAtivo: Boolean(state.gaactaAtivo),
        gaactaValor: state.gaactaValor || 0,
        gaactaPercentual: state.gaactaPercentual || 0,
        gaactaRecesso: Boolean(state.gaactaRecesso),
        gaactaLotacao: state.gaactaLotacao,
        gaactaPercentualInformado: state.gaactaPercentualInformado,
        gaactaIncideVencimento: state.gaactaIncideVencimento !== false,
        gaactaIncideGAJ: state.gaactaIncideGAJ !== false,
        gaactaIncideFuncao: state.gaactaIncideFuncao !== false,
        gaactaIncideAQTitulo: state.gaactaIncideAQTitulo !== false,
        gaactaIncideAQTreino: state.gaactaIncideAQTreino !== false,
        gaactaIncideATS: state.gaactaIncideATS !== false,
        gaactaIncideVPNI: state.gaactaIncideVPNI !== false,
        gaactaIncideAbono: state.gaactaIncideAbono !== false,
        gaactaIncideGrat: Boolean(state.gaactaIncideGrat),
        gaactaOutrasParcelas: state.gaactaOutrasParcelas || 0,
        gaactaManualBase: Boolean(state.gaactaManualBase),
        gaactaBaseManualValor: state.gaactaBaseManualValor || 0,
        gaactaRubricasInclusas: state.gaactaRubricasInclusas || {},
        abonoPermanencia: state.abonoPermanencia || 0,
    });
}

/**
 * Helper: Mapeia valores de diariasEmbarque do state para o formato do Service
 */
function mapDiariasEmbarque(value: string): 'nenhum' | 'metade' | 'completo' {
    if (value === 'metade') return 'metade';
    if (value === 'completo') return 'completo';
    return 'nenhum'; // Default safe
}
