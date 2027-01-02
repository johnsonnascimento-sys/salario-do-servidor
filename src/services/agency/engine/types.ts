import type { ThirteenthPayrollInput } from '../../../types/thirteenth';
import type { IrEaContext } from '../../../types/irEa';
import type { LicencaComposicaoBase } from '../../../types/licenca';
import type { ExternalCommissionProfile } from '../../../types/commissionProfile';
import type { OccupationalPayEntry, OccupationalPayInput } from '../../../types/occupationalPay';
import type { GeccEntry } from '../../../types/gecc';
import type { BenefitValueMode } from '../../config/benefitReference';
import type { NightShiftEntry } from '../../../types/nightShift';
import type { HealthPlanInput } from '../../../types/healthPlan';
import type { ConsignableLoanEntry, ConsignableMarginComposition } from '../../../types/consignableMargin';
import type { HousingAllowanceInput } from '../../../types/housingAllowance';
import type { DiariasAutoridadeAssistida } from '../../../types/orgCapabilities';
import type {
    MilitaryAlimonyInput,
    MilitaryDejemLeaveStatus,
    MilitaryDelegatedAgreementInput,
    MilitaryConsignableMarginInput,
    MilitaryExamBoardInput,
    MilitaryExamCommissionInput,
    MilitaryHazardDegree,
    MilitaryInternationalTravelInput,
    MilitaryLeaveCashInput,
    MilitaryManualRubric,
    MilitaryMealShiftCounts,
    MilitaryOrganicCompensationInput,
    MilitaryPayrollEventInput,
    MilitaryPermanenceInput,
    MilitaryRelocationInput,
    MilitaryRepresentationEntryInput,
    MilitaryResultsBonusInput,
    MilitarySessionFeeInput,
    MilitaryShiftRecord,
    MilitarySubstitutionInput,
    MilitaryTeachingClassInput,
    MilitaryThirteenthInput,
    MilitaryTravelDailyInput,
    MilitaryVacationInput,
} from '../../../types/militaryPayroll';
import type { MilitaryInactiveInputs, MilitaryReserveDesignationInput } from '../../../types/militaryInactive';
import type { MilitaryStandaloneBenefitsInput } from '../../../types/militaryStandaloneBenefits';
/**
 * Interface de Parametros de Calculo da Agencia
 *
 * Superset de ICalculationParams com campos da implementacao atual da agencia.
 */

import { ICalculationParams } from '../types';
import { CalendarDaySelection, CourtConfig, OvertimeEntry, Rubrica, SubstitutionEntry, SecondThirteenthMode } from '../../../types';
import type { SpecificGratificationType } from '../../../types/calculatorState';
import type { PensionParticipation, PensionRetroEntry } from '../../../types/pension';

export interface IAgencyCalculationParams extends ICalculationParams {
    /** Folha de servidor civil estadual. */
    stateCivil?: import('../../../types/stateCivilPayroll').StateCivilPayrollInput;
    geccEntries?: GeccEntry[];
    nightShiftEntries?: NightShiftEntry[];
    /** Folha de militar estadual; ausente usa o padrão da regra. */
    militaryInactive?: MilitaryInactiveInputs;
    militaryReserveDesignation?: MilitaryReserveDesignationInput;
    militaryStandaloneBenefits?: MilitaryStandaloneBenefitsInput;
    militaryHazardPay?: boolean;
    militaryHazardDegree?: MilitaryHazardDegree;
    militaryMedicalAssistance?: boolean;
    /** Quinquênios completos, opção de incluir a insalubridade na base e código da função pro labore. */
    militaryServicePeriods?: number;
    militaryServiceOnHazard?: boolean;
    militarySixthOnHazard?: boolean;
    militaryProLaboreInPension?: boolean;
    militaryFunction?: string;
    /** 13º e férias pagos junto com o mês; `militaryPayMode` vem de holerites antigos. */
    militaryPayMode?: 'mensal' | 'natalina_1' | 'natalina_2' | 'ferias';
    militaryThirteenth?: MilitaryThirteenthInput;
    militaryVacation?: MilitaryVacationInput;
    militaryEvents?: MilitaryPayrollEventInput[];
    /** Extras do mês: turnos de jornada extra, Atividade Delegada, diária e auxílio-alimentação. */
    militaryDutyShifts?: number;
    militaryDutyServiceCompetence?: string;
    militaryDutySourcePayer?: string;
    militaryDutyLeaveStatus?: MilitaryDejemLeaveStatus;
    militaryDutyTaxExemptJudicial?: boolean;
    militaryDelegatedActivity?: number;
    militaryDelegatedMunicipality?: string;
    militaryDelegatedSourcePayer?: string;
    militaryDelegatedAgreements?: MilitaryDelegatedAgreementInput[];
    militaryMealShift?: string;
    militaryMealShifts?: number;
    militaryMealShiftCounts?: MilitaryMealShiftCounts;
    militaryMealServiceCompetence?: string;
    militaryMealProvided?: boolean;
    militaryMealTravelAllowanceConflict?: boolean;
    militaryFoodAllowanceDays?: number;
    militaryFoodAllowancePriorMonthGross?: number | null;
    militaryShiftRecords?: MilitaryShiftRecord[];
    militaryManualRubrics?: MilitaryManualRubric[];
    militaryAlimony?: MilitaryAlimonyInput;
    militaryOrganicCompensation?: MilitaryOrganicCompensationInput;
    militaryRepresentations?: MilitaryRepresentationEntryInput[];
    militaryTeachingClasses?: MilitaryTeachingClassInput[];
    militaryExamBoards?: MilitaryExamBoardInput[];
    militaryExamCommissions?: MilitaryExamCommissionInput[];
    militaryResultsBonuses?: MilitaryResultsBonusInput[];
    militaryTravelDailies?: MilitaryTravelDailyInput[];
    militarySubstitutions?: MilitarySubstitutionInput[];
    militaryRelocations?: MilitaryRelocationInput[];
    militaryLeaveCash?: MilitaryLeaveCashInput;
    militarySessionFees?: MilitarySessionFeeInput[];
    militaryPermanence?: MilitaryPermanenceInput;
    militaryInternationalTravels?: MilitaryInternationalTravelInput[];
    militaryConsignableMargin?: MilitaryConsignableMarginInput;
    occupationalPay?: OccupationalPayInput;
    occupationalPayEntries?: OccupationalPayEntry[];
    abateTetoVersion?: 1;
    abateTetoComposicao?: Record<string, boolean>;
    abateTetoSubstitutionEstimate?: boolean;
    commissionProfile?: ExternalCommissionProfile;
    rgpsVacationBase?: number;
    commissionVacationPayInMonthly?: number;
    commissionVacationInss?: number;
    atsCalculationError?: string;
    irEaContext?: IrEaContext;
    heCompetenciasEA?: string[];
    substCompetenciasEA?: string[];
    orgSlug: string; // Agency slug (pju, jmu, stm) for fetching correct config
    agencyConfig?: CourtConfig;
    periodo: number;
    cargo: string;
    padrao: string;
    funcao: string;
    performancePoints?: number;
    aqTituloPerc: number;
    aqTreinoPerc: number;
    aqTituloVR: number;
    aqTreinoVR: number;
    recebeAbono: boolean;
    gratEspecificaTipo: SpecificGratificationType;
    gratEspecificaValor: number;
    gratIncideVencimento?: boolean;
    gratIncideGAJ?: boolean;
    gratIncideFuncao?: boolean;
    gratIncideAQTitulo?: boolean;
    gratIncideAQTreino?: boolean;
    gratIncideATS?: boolean;
    gratIncideVPNI?: boolean;
    gratIncideAbono?: boolean;
    gratOutrasParcelas?: number;
    gratRubricasInclusas?: Record<string, boolean>;
    vpni_lei: number;
    vpni_decisao: number;
    ats: number;
    dependents: number;
    regimePrev: 'antigo' | 'migrado' | 'novo_antigo' | 'rpc';
    tabelaPSS: string;
    pssSobreFC: boolean;
    incidirPSSGrat: boolean;
    funprespParticipacao: PensionParticipation;
    funprespAliq: number;
    funprespFacul: number;
    competencia?: string;
    funprespBaseIntegral?: number;
    funprespVinculadaInicio?: string;
    funprespRevisarOpcoes?: boolean;
    funprespIncluirFC?: boolean;
    funprespIncluirGAS?: boolean;
    funprespIncluirGAE?: boolean;
    funprespIncluirAQTreino?: boolean;
    funprespFaculValor?: number;
    funprespFaculForma?: 'folha' | 'externo';
    pensionRetroEntries?: PensionRetroEntry[];
    auxAlimentacao: number;
    auxAlimentacaoModo?: BenefitValueMode;
    auxAlimentacaoRotuloSalvo?: string;
    auxPreEscolarQtd: number;
    cotaPreEscolar?: number;
    cotaPreEscolarModo?: BenefitValueMode;
    auxPreEscolarTotalSalvo?: number;
    auxTransporteGasto: number;
    auxTransportePresencial?: { gastoDiario: number; dias: number };

    // Ferias e 13o
    tipoCalculo: 'comum' | 'jan' | 'jun' | 'nov';
    manualFerias: boolean;
    ferias1_3: number;
    feriasAntecipadas: boolean;
    feriasDesc: number;
    feriasDescManual: boolean;
    feriasIncideVencimento?: boolean;
    feriasIncideGAJ?: boolean;
    feriasIncideFuncao?: boolean;
    feriasIncideAQTitulo?: boolean;
    feriasIncideAQTreino?: boolean;
    feriasIncideATS?: boolean;
    feriasIncideVPNI?: boolean;
    feriasIncideAbono?: boolean;
    feriasIncideGrat?: boolean;
    feriasOutrasParcelas?: number;
    feriasRubricasInclusas?: Record<string, boolean>;
    feriasIncidencias?: import('../../../types/creditIncidence').CreditIncidenceChoices;
    thirteenthPayroll?: ThirteenthPayrollInput;
    manualAdiant13: boolean;
    adiant13Venc: number;
    adiant13FC: number;
    segunda13Venc: number;
    segunda13FC: number;
    segunda13ModoVenc?: SecondThirteenthMode;
    segunda13ModoFC?: SecondThirteenthMode;
    decimoIncideVencimento?: boolean;
    decimoIncideGAJ?: boolean;
    decimoIncideFuncao?: boolean;
    decimoIncideAQTitulo?: boolean;
    decimoIncideAQTreino?: boolean;
    decimoIncideATS?: boolean;
    decimoIncideVPNI?: boolean;
    decimoIncideAbono?: boolean;
    decimoIncideGrat?: boolean;
    decimoOutrasParcelas?: number;
    decimoRubricasInclusas?: Record<string, boolean>;
    decimoIncidencias?: import('../../../types/creditIncidence').CreditIncidenceChoices;
    tabelaIR: string;

    // Hora Extra e Substituicao
    heQtd50: number;
    heQtd100: number;
    heIsEA: boolean;
    hePssIsEA: boolean;
    heExcluirIR: boolean;
    overtimeEntries?: OvertimeEntry[];
    substitutionEntries?: SubstitutionEntry[];
    substDias: Record<string, number>; // Mapa de funcao -> dias
    substIsEA: boolean;
    substPssIsEA: boolean;

    // Diarias e Licencas
    diariasQtd: number;
    diariasEmbarque: 'nenhum' | 'metade' | 'completo';
    diariasEmbarqueSentido?: 'ida' | 'volta';
    diariasTrechosTransporte?: string[];
    diariasCidadesDestino?: number;
    diariasModoDesconto: 'periodo' | 'manual';
    diariasDataInicio: string;
    diariasDataFim: string;
    diariasFeriados?: string[];
    diariasDiasDescontoAlimentacao: number;
    diariasDiasDescontoTransporte: number;
    diariasExtHospedagem: boolean;
    diariasExtAlimentacao: boolean;
    diariasExtTransporte: boolean;
    diariasDescontarAlimentacao: boolean;
    diariasDescontarTransporte: boolean;
    diariasAssessoramentoMagistrado?: boolean;
    diariasAcompanhamentoIntegral?: boolean;
    diariasAutoridadeAssistida?: DiariasAutoridadeAssistida;
    diariasReducoes?: string[];
    diariasEquipeTrabalho?: boolean;
    diariasEquipeTrabalhoMaiorCargo?: string;
    diariasVeiculoProprioKm?: number;
    diariasExterior?: import('../../../types/dailiesAbroad').DailiesAbroadInput;
    diariasComparacaoAerea?: { vooRegular?: boolean; custoVeiculo?: number; custoAereo?: number };
    licencaModalidade?: string;
    licencaDiasElegiveis?: number;
    licencaResidenciaConfirmada?: boolean;
    licencaComplementoBase?: number;
    licencaBage?: import('../../../types/licenca').LicencaBageState;
    licencaBaseManual?: boolean;
    licencaBaseManualValor?: number;
    licencaOutrasParcelasBase?: number;
    licencaDias: number;
    transporteIndenizacaoAtivo?: boolean;
    transporteIndenizacaoDias?: number;
    transporteIndenizacaoSelecao?: CalendarDaySelection;
    auxilioNatalidadeAtivo?: boolean;
    auxilioNatalidadeQtd?: number;
    planoSaudeAtivo?: boolean;
    planoSaudeInput?: HealthPlanInput;
    emprestimosConsignadosAtivo?: boolean;
    emprestimosConsignadosLista?: ConsignableLoanEntry[];
    margemConsignavelPercentual?: number;
    margemConsignavelComposicao?: ConsignableMarginComposition;
    pensaoAlimenticiaValor?: number;
    /** Parte mensal da pensão na margem consignável, separada entre judicial e voluntária. */
    pensaoMargemConsignavel?: { pensao: number; pensaoVoluntaria: number };
    /** Pensão alimentícia dedutível em cada apuração do IRRF. */
    pensaoDedutivelIr?: { mensal: number; decimo: number; ferias: number };
    auxilioMoradiaAtivo?: boolean;
    auxilioMoradiaInput?: HousingAllowanceInput;
    baseLicenca: 'auto' | string;
    incluirAbonoLicenca: boolean;
    licencaComposicaoBase?: LicencaComposicaoBase;
    rubricasExtras?: Rubrica[];
    // GAACTA (Resolução STM nº 397/2026)
    gaactaAtivo?: boolean;
    specificCreditAmounts?: import('../../../utils/specificCredits').SpecificCreditAmounts;
    gaactaValor?: number;
    gaactaPercentual?: number;
    gaactaRecesso?: boolean;
    gaactaLotacao?: string;
    gaactaPercentualInformado?: number;
    gaactaIncideVencimento?: boolean;
    gaactaIncideGAJ?: boolean;
    gaactaIncideFuncao?: boolean;
    gaactaIncideAQTitulo?: boolean;
    gaactaIncideAQTreino?: boolean;
    gaactaIncideATS?: boolean;
    gaactaIncideVPNI?: boolean;
    gaactaIncideAbono?: boolean;
    gaactaIncideGrat?: boolean;
    gaactaOutrasParcelas?: number;
    gaactaManualBase?: boolean;
    gaactaBaseManualValor?: number;
    gaactaRubricasInclusas?: Record<string, boolean>;
    abonoPermanencia?: number;
    calculatedPss?: number;
}
