import type { CalculatorState, CourtConfig } from '../../../types';
import type { CareerBlockedRankEntry, CareerRankDenominationEntry } from '../../../types/config';
import type { MilitaryInputs, MilitaryPayrollRules } from '../../../types/militaryPayroll';
import { toReferenceMonthIndex } from '../../../utils/referenceDateUtils';
import { resolveMonth } from '../../config/monthlyRule';
import { getPeriodData } from '../engine/modules/baseCalculations';
import { inactiveStatusOf, withoutActiveOnlyParams } from '../engine/modules/militaryInactive';
import { acceptsDesignation } from '../engine/modules/militaryReserveDesignation';
import { acceptsStandaloneBenefits } from '../engine/modules/militaryStandaloneBenefits';
import { MEAL_SERVICE_PREVIOUS_MONTH, resolveMealServiceCompetence } from '../engine/modules/militaryMealService';
import { resolveMilitaryReferences } from '../engine/modules/militaryPayroll';
import type { IAgencyCalculationParams } from '../engine/types';

export interface MilitaryRankGroup {
    cargo: string;
    label: string;
    padroes: [string, number][];
    padraoMeta?: Record<string, CareerRankDenominationEntry>;
    blockedRanks?: CareerBlockedRankEntry[];
}

/** Competência AAAA-MM a partir do mês por extenso e do ano da folha. */
export const militaryCompetence = (state: Pick<CalculatorState, 'mesRef' | 'anoRef'>) =>
    `${state.anoRef}-${String(toReferenceMonthIndex(state.mesRef)).padStart(2, '0')}`;

/** Resolve denominação, código de padrão e nota normativa pela competência sem alterar a chave interna. */
export function resolveMilitaryRankPresentation(
    config: CourtConfig,
    padraoKey: string,
    competence?: string,
): { key: string; label: string; standardCode?: string; note?: string } {
    if (!competence) return { key: padraoKey, label: padraoKey };
    const version = resolveMonth(config.careerCatalog?.rankVersions, competence);
    const meta = version?.padrao_labels?.[padraoKey];
    if (!meta) return { key: padraoKey, label: padraoKey };
    return {
        key: padraoKey,
        label: meta.label,
        standardCode: meta.standardCode,
        ...(meta.note ? { note: meta.note } : {}),
    };
}

/** Postos/padrões bloqueados como NC na competência (ex.: PM 39 — Subcomandante PM). */
export function resolveMilitaryBlockedRanks(config: CourtConfig, competence?: string): CareerBlockedRankEntry[] {
    if (!competence) return [];
    return resolveMonth(config.careerCatalog?.rankVersions, competence)?.blocked_ranks ?? [];
}

/** Cargos e postos do maior para o menor padrão na vigência informada. */
export function militaryRankGroupsForPeriod(config: CourtConfig, periodo?: number, competence?: string): MilitaryRankGroup[] {
    const salaries = periodo !== undefined ? getPeriodData(periodo, config).salario : (config.bases?.salario ?? {});
    const rankVersion = competence ? resolveMonth(config.careerCatalog?.rankVersions, competence) : undefined;
    return Object.entries(salaries)
        .map(([cargo, table]) => {
            const blockedRanks = (rankVersion?.blocked_ranks ?? []).filter(item => item.cargo === cargo);
            return {
                cargo,
                label: rankVersion?.cargo_labels?.[cargo] ?? config.careerCatalog?.cargoLabels?.[cargo] ?? cargo,
                padroes: Object.entries(table)
                    .map(([name, value]): [string, number] => [name, Number(value)])
                    .sort(([, a], [, b]) => b - a),
                ...(rankVersion?.padrao_labels ? { padraoMeta: rankVersion.padrao_labels } : {}),
                ...(blockedRanks.length ? { blockedRanks } : {}),
            };
        })
        .filter(group => group.padroes.length)
        .sort((a, b) => b.padroes[0][1] - a.padroes[0][1]);
}

/** Cargos e postos do maior para o menor padrão (o banco não preserva a ordem das chaves). */
export function militaryRankGroups(config: CourtConfig): MilitaryRankGroup[] {
    return militaryRankGroupsForPeriod(config);
}

/** Meses com tabela de padrões, IR e regras obrigatórias cadastradas, do início da carreira até o ano seguinte. */
export function availableMilitaryCompetences(config: CourtConfig, currentYear = new Date().getFullYear()): string[] {
    const rules = config.militaryPayroll;
    const dates = (config.adjustment_schedule ?? []).flatMap(entry => entry.date ? [entry.date] : []).sort();
    if (!rules || !dates.length) return [];
    const months: string[] = [];
    for (let year = Number(dates[0].slice(0, 4)); year <= currentYear + 1; year += 1) {
        for (let month = 1; month <= 12; month += 1) {
            const competence = `${year}-${String(month).padStart(2, '0')}`;
            const { periodo, tabelaIR } = resolveMilitaryReferences(config, competence);
            const covered = [rules.hazard_pay, rules.pension, rules.medical_assistance]
                .every(rule => resolveMonth<{ valid_from: string; valid_to: string | null; source: string }>(rule.versions, competence));
            if (periodo !== undefined && tabelaIR && covered) months.push(competence);
        }
    }
    return months;
}

const defaultInputs = (rules: MilitaryPayrollRules): MilitaryInputs => ({
    hazardPay: rules.hazard_pay.default_enabled,
    medicalAssistance: rules.medical_assistance.default_enabled,
    servicePeriods: 0,
    serviceOnHazard: rules.service_time?.hazard_in_base_default ?? false,
    functionCode: '',
    payMode: 'mensal',
    mealShift: '',
    mealShifts: 0,
});

/** Completa o estado da folha militar com os padrões da configuração; nas demais folhas, não altera nada. */
export function withMilitaryDefaults(state: CalculatorState, config: CourtConfig | null): CalculatorState {
    const rules = config?.militaryPayroll;
    if (!config || !rules) return state;
    const groups = militaryRankGroups(config);
    const known = groups.some(group => group.cargo === state.cargo && group.padroes.some(([name]) => name === state.padrao));
    const lowest = groups[groups.length - 1];
    return {
        ...state,
        ...(!known && lowest ? { cargo: lowest.cargo, padrao: lowest.padroes[lowest.padroes.length - 1][0] } : {}),
        // Só a simulação nova supõe serviço no mês anterior; holerite salvo sem o campo mantém o mês da folha.
        military: { ...defaultInputs(rules), ...(state.military ?? { mealServiceCompetence: MEAL_SERVICE_PREVIOUS_MONTH }) },
    };
}

/** Funções de pro labore disponíveis para o cargo na competência. */
export function militaryFunctions(rules: MilitaryPayrollRules, cargo: string, competence: string) {
    if (!rules.pro_labore?.cargos.includes(cargo)) return [];
    return resolveMonth(rules.pro_labore.versions, competence)?.functions ?? [];
}

/** Converte o estado da folha militar em parâmetros do motor. */
export function mapMilitaryStateToParams(state: CalculatorState, orgSlug: string, config: CourtConfig): IAgencyCalculationParams {
    const rules = config.militaryPayroll!;
    const inputs: MilitaryInputs = { ...defaultInputs(rules), ...state.military };
    const competencia = militaryCompetence(state);
    const { periodo, tabelaIR } = resolveMilitaryReferences(config, competencia);
    if (periodo === undefined || !tabelaIR) throw new Error('Não há tabela cadastrada para esta competência.');
    const functionAvailable = militaryFunctions(rules, state.cargo, competencia).some(item => item.code === inputs.functionCode);
    const params = {
        agencyConfig: config, orgSlug, competencia, periodo, tabelaIR,
        cargo: state.cargo, padrao: state.padrao,
        dependents: Math.max(0, Math.floor(Number(state.dependentes) || 0)),
        discounts: Math.max(0, inputs.otherDiscounts ?? 0), otherDeductions: 0,
        rubricasExtras: [], tipoCalculo: 'comum', manualFerias: false, ferias1_3: 0,
        militaryInactive: inactiveStatusOf(rules, inputs) && {
            functionalStatus: inputs.functionalStatus, benefitMode: inputs.benefitMode, benefitAmount: inputs.benefitAmount,
            hazardMonths: inputs.hazardMonths, taxExemptSenior: inputs.taxExemptSenior, taxExemptIllness: inputs.taxExemptIllness,
            accumulation: inputs.accumulation,
        },
        militaryReserveDesignation: acceptsDesignation(rules, inputs) ? inputs.reserveDesignation : undefined,
        militaryStandaloneBenefits: acceptsStandaloneBenefits(rules, inputs) ? inputs.standaloneBenefits : undefined,
        militaryHazardPay: inputs.hazardPay,
        militaryHazardDegree: inputs.hazardDegree,
        militaryMedicalAssistance: inputs.medicalAssistance,
        militaryServicePeriods: inputs.servicePeriods,
        militaryServiceOnHazard: inputs.serviceOnHazard,
        militarySixthOnHazard: inputs.serviceSixthOnHazard,
        militaryProLaboreInPension: inputs.proLaboreInPension,
        militaryFunction: functionAvailable ? inputs.functionCode : undefined,
        militaryPayMode: inputs.payMode,
        militaryThirteenth: inputs.thirteenth,
        militaryVacation: inputs.vacation,
        militaryEvents: inputs.events,
        // Quem não tem direito ao extra não o leva ao motor, mesmo que o campo tenha ficado preenchido.
        militaryDutyShifts: rules.duty_shift?.excluded_padroes.includes(state.padrao) ? 0 : inputs.dutyShifts ?? 0,
        militaryDutyServiceCompetence: inputs.dutyServiceCompetence,
        militaryDutySourcePayer: inputs.dutySourcePayer,
        militaryDutyLeaveStatus: inputs.dutyLeaveStatus,
        militaryDutyTaxExemptJudicial: inputs.dutyTaxExemptJudicial,
        militaryDelegatedActivity: rules.delegated_activity?.excluded_padroes.includes(state.padrao) ? 0 : inputs.delegatedActivity ?? 0,
        militaryDelegatedMunicipality: inputs.delegatedMunicipality,
        militaryDelegatedSourcePayer: inputs.delegatedSourcePayer,
        militaryDelegatedAgreements: rules.delegated_activity?.excluded_padroes.includes(state.padrao) ? undefined : inputs.delegatedAgreements,
        militaryMealShift: inputs.mealShift, militaryMealShifts: inputs.mealShifts,
        militaryMealShiftCounts: inputs.mealShiftCounts,
        militaryMealServiceCompetence: resolveMealServiceCompetence(inputs, competencia),
        militaryMealProvided: inputs.mealProvided,
        militaryMealTravelAllowanceConflict: inputs.mealTravelAllowanceConflict,
        militaryFoodAllowanceDays: inputs.foodAllowanceDays,
        militaryFoodAllowancePriorMonthGross: inputs.foodAllowancePriorMonthGross,
        militaryShiftRecords: inputs.shiftRecords,
        militaryManualRubrics: inputs.manualRubrics ?? [],
        militaryAlimony: inputs.alimony,
        militaryOrganicCompensation: inputs.organicCompensation,
        militaryRepresentations: inputs.representations,
        militaryTeachingClasses: inputs.teachingClasses,
        militaryExamBoards: inputs.examBoards,
        militaryExamCommissions: inputs.examCommissions,
        militaryResultsBonuses: inputs.resultsBonuses,
        militaryTravelDailies: inputs.travelDailies,
        militarySubstitutions: inputs.substitutions,
        militaryRelocations: inputs.relocations,
        militaryLeaveCash: inputs.leaveCash,
        militarySessionFees: inputs.sessionFees,
        militaryPermanence: inputs.permanence,
        militaryInternationalTravels: inputs.internationalTravels,
        militaryConsignableMargin: inputs.consignableMargin,
    } as unknown as IAgencyCalculationParams;
    return params.militaryInactive ? withoutActiveOnlyParams(params) : params;
}
