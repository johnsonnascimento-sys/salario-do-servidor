import type {
    StateCivilNature, StateCivilParcel, StateCivilPayrollInput, StateCivilPayrollMemory, StateCivilPayrollRules, StateCivilPendency, StateCivilPosition, StateCivilTitle,
} from '../../../../types/stateCivilPayroll';
import { centsToCurrency } from '../decimalPrecision';
import { closeStateCivilCents, makeStateCivilParcel, percentOfCents, stateCivilBaseCents } from './stateCivilParcels';
import type { StateCivilPendencySource } from './stateCivilPendencies';
import { requireRule } from './stateRuleVersions';

type Requirement = Pick<StateCivilPosition, 'required_education' | 'prior_requirement'>;

/** Graduação de quem ingressou antes de o cargo exigir curso superior (LC 1.273/2015, disposição transitória). */
const usesPriorRequirement = (title: StateCivilTitle, position: Requirement, joinedBefore?: boolean) =>
    title === 'graduacao' && position.required_education === 'superior'
    && joinedBefore === true && position.prior_requirement !== undefined && position.prior_requirement.education !== 'superior';

/** O curso não pode ser requisito nem estar no nível de escolaridade do cargo (LC 1.111/2010, art. 37-A, § 1º). */
export const isTitleAboveRequirement = (title: StateCivilTitle, position: Requirement, joinedBefore?: boolean) =>
    title !== 'graduacao' || position.required_education !== 'superior' || usesPriorRequirement(title, position, joinedBefore);

const RUBRIC_BY_NATURE: [StateCivilNature, string][] = [
    ['permanente', 'aq_permanente'], ['incorporada', 'aq_incorporado'], ['nao_incorporada', 'aq_nao_incorporado'],
];

/** Aplica à parcela as opções da pessoa e os padrões da configuração sobre a base do AQ. */
function withQualificationBase(parcel: StateCivilParcel, includesRetej: boolean, answers: Record<string, boolean>): StateCivilParcel {
    const { qualification } = parcel.bases;
    if (parcel.id === 'retej' && !includesRetej) return { ...parcel, bases: { ...parcel.bases, qualification: 'no' } };
    if (qualification !== 'undecided') return parcel;
    if (typeof answers[parcel.id] !== 'boolean') throw new Error(`Diga se o AQ incide sobre: ${parcel.label}.`);
    return { ...parcel, bases: { ...parcel.bases, qualification: answers[parcel.id] ? 'yes' : 'no' } };
}

export interface StateCivilQualificationContext {
    /** Cargo efetivo e, para o nomeado, também o cargo em comissão: o título tem de superar os dois. */
    positions: StateCivilPosition[];
    /** Parcelas pagas no mês, sem os adicionais. */
    parcels: StateCivilParcel[];
    initialStep: string;
    initialCommissionStep?: string;
    /** Algum cargo substituído acima do nível inicial. */
    substitutionsAboveInitial?: boolean;
    /** Parcelas da tabela e da substituição no grau inicial, para a base do AQ. */
    parcelsAtInitialStep: () => StateCivilParcel[];
}

export interface StateCivilQualificationResult {
    /** Parcelas de entrada com a base do AQ resolvida. */
    parcels: StateCivilParcel[];
    additions: StateCivilParcel[];
    memory: NonNullable<StateCivilPayrollMemory['qualification']>;
    pendencies: StateCivilPendencySource[];
    notices: StateCivilPendency[];
}

/** Adicional de Qualificação, em uma rubrica por natureza da parcela sobre a qual incide. */
export function calculateStateCivilQualification(
    input: StateCivilPayrollInput, rules: StateCivilPayrollRules, competence: string, context: StateCivilQualificationContext,
): StateCivilQualificationResult | undefined {
    const choice = input.qualification;
    if (!choice) return undefined;
    const { initialStep, initialCommissionStep } = context;
    const rule = requireRule(rules.qualification.versions, competence, 'Adicional de Qualificação');
    const percent: number | undefined = Object.hasOwn(rule.rates, choice.title) ? rule.rates[choice.title] : undefined;
    if (percent === undefined) throw new Error(`Adicional de Qualificação: título "${choice.title}" não cadastrado.`);
    const required = context.positions.find(position => !isTitleAboveRequirement(choice.title, position, input.joinedBeforeRequirement));
    if (required) {
        throw new Error(`${required.label}: o cargo já exige curso superior. Só vale título acima da graduação.`);
    }

    const { grade_reference: gradeRule, includes_retej: retejRule } = rules.qualification;
    const gradeReference = choice.gradeReference ?? gradeRule.default;
    const includesRetej = choice.includesRetej ?? retejRule.default;
    const resolve = (items: StateCivilParcel[]) => items.map(item => withQualificationBase(item, includesRetej, choice.parcels ?? {}));
    const parcels = resolve(context.parcels);
    // Com a opção pelo cargo efetivo, o nível da comissão não entra na conta.
    const usesCommission = input.commission !== undefined && !input.commission.keepsOwnPay;
    const aboveInitial = input.step !== initialStep || (usesCommission && input.commission!.step !== initialCommissionStep)
        || context.substitutionsAboveInitial === true;
    const usesInitial = gradeReference === 'initial' && aboveInitial;
    // Só a tabela e a substituição dependem do grau; gratificações e décimos são os mesmos.
    const baseParcels = usesInitial
        ? resolve([...context.parcelsAtInitialStep(), ...context.parcels.filter(parcel => parcel.origin !== undefined && parcel.origin !== 'substituicao')]) : parcels;

    const additions = RUBRIC_BY_NATURE.flatMap(([nature, id]) => {
        const baseCents = stateCivilBaseCents(baseParcels.filter(parcel => parcel.nature === nature), 'qualification');
        const amountCents = closeStateCivilCents(rules, id, percentOfCents(baseCents, percent));
        if (amountCents <= 0) return [];
        const parcel = makeStateCivilParcel(rules, id, amountCents, {
            percent, percentBase: centsToCurrency(baseCents), source: rule.source, origin: 'qualificacao',
        });
        return [choice.outOfPension ? { ...parcel, bases: { ...parcel.bases, spprev: 'no' as const } } : parcel];
    });
    const labels = additions.map(item => item.label);
    const pending = (id: string) => labels.map(subject => ({ id, subject, affectsNet: true }));
    return {
        parcels,
        additions,
        memory: { title: choice.title, percent, step: usesInitial ? initialStep : input.step,
            ...(usesCommission && { commissionStep: usesInitial ? initialCommissionStep : input.commission!.step }),
            ...(usesInitial && context.parcels.some(parcel => parcel.origin === 'substituicao') && { substitutionAtInitialStep: true }) },
        pendencies: [
            // No grau inicial, os dois critérios dão o mesmo valor.
            ...(aboveInitial && gradeReference === gradeRule.default ? pending(gradeRule.pending_id) : []),
            ...(parcels.some(item => item.id === 'retej') && includesRetej === retejRule.default ? pending(retejRule.pending_id) : []),
            ...pending(rules.cents_rounding.pending_id),
        ],
        notices: context.positions.some(position => usesPriorRequirement(choice.title, position, input.joinedBeforeRequirement)) ? [{
            id: 'aq_graduacao_anterior', subjects: labels, affectsNet: true,
            message: 'A graduação conta porque você entrou no cargo antes da exigência de curso superior. A lei não diz se ela gera AQ nesse caso. Confira o contracheque.',
        }] : [],
    };
}
