import type { CourtConfig } from '../../../../types';
import type {
    MilitaryInactiveInputs, MilitaryInactiveMemory, MilitaryInactiveStatusConfig,
} from '../../../../types/militaryInactive';
import type { MilitaryPayrollRules, MilitaryRepresentationEntryInput } from '../../../../types/militaryPayroll';
import { resolveMonth } from '../../../config/monthlyRule';
import { centsToCurrency, divDecimal, mulDecimal, roundHalfUpToCents } from '../decimalPrecision';
import type { IAgencyCalculationParams } from '../types';
import { describeAccumulation, resolveBenefitAccumulation, type BenefitAccumulationPlan } from './militaryAccumulation';
import { requireRule } from './militaryRules';
import { resolveRgpsVersion } from './stateRuleVersions';

type StatusInputs = Pick<MilitaryInactiveInputs, 'functionalStatus' | 'benefitMode'>;

/** Verbas da ativa, que a inatividade e a pensão não recebem nesta folha. */
const ACTIVE_ONLY: [keyof IAgencyCalculationParams, string][] = [
    ['militaryFunction', 'pro labore'],
    ['militaryVacation', 'férias'],
    ['militaryDutyShifts', 'jornada extra'],
    ['militaryDelegatedActivity', 'Atividade Delegada'],
    ['militaryDelegatedAgreements', 'Atividade Delegada'],
    ['militaryMealShifts', 'diária de alimentação'],
    ['militaryMealShiftCounts', 'diária de alimentação'],
    ['militaryFoodAllowanceDays', 'auxílio-alimentação'],
    ['militaryShiftRecords', 'registro de turnos'],
    ['militaryOrganicCompensation', 'compensação orgânica'],
    ['militaryTeachingClasses', 'aulas'],
    ['militaryExamBoards', 'bancas'],
    ['militaryExamCommissions', 'comissões'],
    ['militaryResultsBonuses', 'bonificação por resultados'],
    ['militaryTravelDailies', 'diárias de viagem'],
    ['militarySubstitutions', 'substituição'],
    ['militaryRelocations', 'ajuda de custo'],
    ['militaryLeaveCash', 'licença-prêmio em dinheiro'],
    ['militarySessionFees', 'jeton'],
    ['militaryPermanence', 'abono de permanência'],
    ['militaryInternationalTravels', 'viagem internacional'],
];

/** Situação escolhida, quando a configuração a oferece; `undefined` é a ativa. */
export const inactiveStatusOf = (rules: MilitaryPayrollRules, inputs?: StatusInputs): MilitaryInactiveStatusConfig | undefined =>
    rules.inactive?.statuses.find(item => item.code === inputs?.functionalStatus);

export const isBenefitInformed = (status: MilitaryInactiveStatusConfig | undefined, inputs?: StatusInputs) =>
    Boolean(status && (status.informed_only || inputs?.benefitMode === 'informado'));

/** Só a representação já incorporada acompanha os proventos; na quota ou no valor informado, ela já está somada. */
export const isKeptRepresentation = (entry: MilitaryRepresentationEntryInput) => entry.kind === 'decimos_incorporados' && entry.organ !== 'gam_pmsp';

/** Quem deixou a ativa não leva ao motor o que ficou preenchido nos campos que a tela esconde. */
export function withoutActiveOnlyParams(params: IAgencyCalculationParams): IAgencyCalculationParams {
    const rules = params.agencyConfig?.militaryPayroll;
    const informed = rules && isBenefitInformed(inactiveStatusOf(rules, params.militaryInactive), params.militaryInactive);
    const thirteenth = params.militaryThirteenth;
    return {
        ...params,
        ...Object.fromEntries(ACTIVE_ONLY.map(([key]) => [key, undefined])),
        militaryRepresentations: informed ? undefined : params.militaryRepresentations?.filter(isKeptRepresentation),
        // O ano incompleto e as variáveis do 13º são da ativa.
        militaryThirteenth: thirteenth && { ...thirteenth, variables: undefined, startDate: undefined, endDate: undefined, unpaidPeriods: undefined },
        // Férias antigas vinham só por este campo.
        ...(params.militaryPayMode === 'ferias' ? { militaryPayMode: 'mensal' as const } : {}),
    };
}

const isFilled = (value: unknown) => Array.isArray(value) ? value.length > 0
    : typeof value === 'object' && value !== null ? Object.values(value).some(Boolean) || Object.keys(value).length === 0 : Boolean(value);

export interface MilitaryInactivePlan {
    memory: Omit<MilitaryInactiveMemory, 'contributionTotal'>;
    pensionRate: number;
    pensionSource: string;
    /** Vigência da regra de contribuição e do teto do INSS usados. */
    valid_from: string;
    valid_to: string | null;
    ceilingValidity: { valid_from: string; valid_to: string | null };
    medicalRate?: number;
    medicalSource?: string;
    accumulation?: BenefitAccumulationPlan;
    /** Base da contribuição: só o que passa do teto do RGPS. */
    excessOf: (cents: number) => number;
    /** Parte isenta de um pagamento de proventos ou pensão. */
    exemptOf: (cents: number) => number;
    pending: string[];
}

/** Regras de contribuição e de imposto da reserva, da reforma e da pensão na competência. */
export function resolveMilitaryInactive(
    params: IAgencyCalculationParams, rules: MilitaryPayrollRules, config: CourtConfig, competence: string,
): MilitaryInactivePlan | undefined {
    const inputs = params.militaryInactive;
    if (!inputs?.functionalStatus || inputs.functionalStatus === 'ativa') return undefined;
    const status = inactiveStatusOf(rules, inputs);
    if (!status || !rules.inactive) throw new Error('Situação funcional não disponível para esta folha.');
    const blocked = [...new Set([
        ...ACTIVE_ONLY.filter(([key]) => isFilled(params[key])).map(([, label]) => label),
        ...(params.militaryPayMode === 'ferias' ? ['férias'] : []),
        ...((params.militaryRepresentations ?? []).some(entry => isBenefitInformed(status, inputs) || !isKeptRepresentation(entry)) ? ['gratificação de representação'] : []),
        ...(params.militaryThirteenth?.variables?.length ? ['parcela variável no 13º'] : []),
    ])];
    if (blocked.length) throw new Error(`${status.label}: não recebe ${blocked.join(', ')} nesta folha.`);

    const rule = requireRule(rules.inactive.versions, competence, rules.inactive.label);
    // Mês futuro sem teto publicado usa o último; o resultado informa a vigência.
    const ceiling = resolveRgpsVersion(config, competence)?.version;
    if (!ceiling || !(ceiling.teto > 0)) {
        throw new Error(`${status.label}: o teto do INSS de ${competence.slice(0, 4)} ainda não está cadastrado, e a previdência depende dele.`);
    }
    const limitCents = roundHalfUpToCents(ceiling.teto);

    const informed = isBenefitInformed(status, inputs);
    const amount = Number(inputs.benefitAmount);
    if (informed && !(Number.isFinite(amount) && amount > 0)) throw new Error(`Informe o valor de ${status.benefit_label.toLowerCase()} em Dados básicos.`);

    const months = inputs.hazardMonths;
    const usesHazard = !informed && (params.militaryHazardDegree ? params.militaryHazardDegree !== 'none'
        : params.militaryHazardPay ?? rules.hazard_pay.default_enabled);
    if (usesHazard && months !== undefined && !(Number.isInteger(months) && months >= 0 && months <= rule.hazard_full_months)) {
        throw new Error(`${rules.hazard_pay.label}: informe de 0 a ${rule.hazard_full_months} meses.`);
    }

    const accumulation = resolveBenefitAccumulation(params, rules, config, competence, limitCents, informed);
    const limitHereCents = accumulation?.limitHereCents ?? limitCents;

    const senior = inputs.taxExemptSenior ? resolveMonth(config.retirementTaxExemption?.versions, competence) : undefined;
    if (inputs.taxExemptSenior && !senior) throw new Error('Imposto de Renda: a parcela isenta por idade não está cadastrada para esta competência.');
    const seniorCents = senior ? roundHalfUpToCents(senior.monthly_amount) : 0;
    const illnessSource = config.retirementTaxExemption?.versions.find(item => item.valid_to === null)?.source ?? '';

    return {
        memory: {
            status: status.code, label: status.label, informed, benefitLabel: status.benefit_label,
            exemptLimit: ceiling.teto, exemptLimitSource: ceiling.source,
            ...(usesHazard ? { hazardMonths: months ?? rule.hazard_full_months, hazardFullMonths: rule.hazard_full_months, hazardSource: rule.hazard_source } : {}),
            // A doença grave isenta tudo; a idade, só a parcela mensal.
            ...(inputs.taxExemptIllness ? { taxExemption: { kind: 'doenca' as const, amount: 0, source: illnessSource } }
                : senior ? { taxExemption: { kind: 'idade' as const, amount: 0, source: senior.source } } : {}),
        },
        ...(accumulation ? { accumulation } : {}),
        pensionRate: rule.pension_rate,
        pensionSource: rule.source,
        valid_from: rule.valid_from,
        valid_to: rule.valid_to,
        ceilingValidity: { valid_from: ceiling.valid_from, valid_to: ceiling.valid_to },
        ...(status.medical_rate !== undefined ? { medicalRate: status.medical_rate, medicalSource: status.medical_source } : {}),
        excessOf: cents => Math.max(0, cents - limitHereCents),
        exemptOf: cents => inputs.taxExemptIllness ? Math.max(0, cents) : Math.min(Math.max(0, cents), seniorCents),
        pending: [
            ...(rule.pending ? [rule.pending] : []),
            ...(usesHazard && months === undefined ? [`${rules.hazard_pay.label}: informe quantos dos ${rule.hazard_full_months} meses anteriores tiveram o adicional. Sem isso, ele entrou inteiro.`] : []),
            ...(inputs.taxExemptIllness && status.illness_note ? [status.illness_note] : []),
            ...(accumulation?.pending ?? []),
        ],
    };
}

/** Insalubridade nos proventos: 1/60 por mês com o adicional (LC nº 432/1985, art. 6º). */
export function hazardShareCents(cents: number, params: IAgencyCalculationParams, rules: MilitaryPayrollRules, competence: string): number {
    const months = params.militaryInactive?.hazardMonths;
    if (!inactiveStatusOf(rules, params.militaryInactive) || months === undefined) return cents;
    const { hazard_full_months: full } = requireRule(rules.inactive?.versions, competence, rules.inactive?.label ?? '');
    return roundHalfUpToCents(divDecimal(mulDecimal(divDecimal(cents, 100), months), full));
}

export const describeInactive = (plan: MilitaryInactivePlan, contributionCents: number, exemptCents: number): MilitaryInactiveMemory => ({
    ...plan.memory,
    contributionTotal: centsToCurrency(contributionCents),
    ...(plan.accumulation ? { accumulation: describeAccumulation(plan.accumulation, contributionCents) } : {}),
    ...(plan.memory.taxExemption ? { taxExemption: { ...plan.memory.taxExemption, amount: centsToCurrency(exemptCents) } } : {}),
});
