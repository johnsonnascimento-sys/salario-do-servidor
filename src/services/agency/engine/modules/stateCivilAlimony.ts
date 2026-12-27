import type { StateAlimonyComposition, StateAlimonyRow } from '../../../../types/stateAlimony';
import type { StateCivilAlimonyMemory, StateCivilParcel, StateCivilPayrollInput, StateCivilPayrollRules, StateCivilPendency } from '../../../../types/stateCivilPayroll';
import { centsToCurrency, roundHalfUpToCents } from '../decimalPrecision';
import { isAlimonyIncluded, type StateAlimonyParcel, type StateAlimonyPlan } from './stateAlimony';
import type { StateCivilPendencySource } from './stateCivilPendencies';
import { informedExtraCents } from './stateExtraComposition';
import { requireRule } from './stateRuleVersions';

export const ALIMONY_ID = 'pensao_alimenticia';
const TARGET = 'Pensão alimentícia';

/** Pensão de um pagamento: a regra e os créditos que podem entrar na base dela. */
export interface StateCivilAlimonyShare {
    plan: StateAlimonyPlan;
    credits: StateAlimonyParcel[];
    /** Parte já descontada na antecipação do 13º. */
    paidCents?: number;
}

/** Resposta validada, com a regra do mês. Valor ou percentual em branco é recusado, nunca tratado como zero. */
export function resolveStateCivilAlimony(input: StateCivilPayrollInput['alimony'], rules: StateCivilPayrollRules, competence: string): StateAlimonyPlan | undefined {
    if (!input) return undefined;
    if (!rules.alimony) throw new Error(`${TARGET}: regra ainda não cadastrada na configuração.`);
    const { label } = rules.alimony;
    const rule = requireRule(rules.alimony.versions, competence, label);
    const mode = input.mode ?? 'fixo';
    const percent = mode === 'percentual' ? input.percent ?? 0 : 0;
    const fixedCents = mode === 'fixo' ? informedExtraCents(input.amount, `${label}: valor`) ?? 0 : 0;
    if (mode === 'percentual' && (!Number.isFinite(percent) || percent <= 0 || percent > 100)) throw new Error(`${label}: informe um percentual maior que 0 e até 100.`);
    if (mode === 'fixo' && fixedCents === 0) throw new Error(`${label}: informe o valor mensal.`);
    return {
        label, source: rule.source, mode, percent, fixedCents, hasTitle: input.hasLegalTitle,
        included: input.included ?? {}, defaults: rule.included_default,
        vacationReducesMonthlyTax: false,
        truncate: rules.cents_rounding.default === 'truncate' || rules.cents_rounding.truncate.includes(ALIMONY_ID),
        otherBaseCents: informedExtraCents(input.otherBase, `${label}: outras parcelas`) ?? 0,
        otherDeductionsCents: informedExtraCents(input.otherDeductions, `${label}: outros abatimentos`) ?? 0,
    };
}

/** Motivo para recusar a pensão, ou nada. */
export function stateCivilAlimonyProblem(input: StateCivilPayrollInput['alimony'], rules: StateCivilPayrollRules, competence: string): string | undefined {
    try {
        resolveStateCivilAlimony(input, rules, competence);
        return undefined;
    } catch (error) {
        return error instanceof Error ? error.message : `${TARGET}: revise os dados.`;
    }
}

/** Pensão do mês. Verba indenizatória só entra na base por escolha. */
export const monthlyStateCivilAlimony = (plan: StateAlimonyPlan | undefined, parcels: StateCivilParcel[]): StateCivilAlimonyShare | undefined => plan && {
    plan, credits: parcels.map(({ id, label, amount, nature }) => ({ key: id, label, cents: roundHalfUpToCents(amount), byDefault: nature !== 'indenizatoria' })),
};

/** O percentual alcança o evento pela escolha da pessoa ou, sem ela, pelo padrão da rubrica. O valor fixo é só do mês. */
export const isStateCivilEventInAlimony = (plan: StateAlimonyPlan, eventId: string, rubricId: string) =>
    isAlimonyIncluded(plan, eventId, plan.defaults[rubricId] ?? false);

/** Pensão de um evento: o percentual sobre o bruto dele, com os mesmos abatimentos escolhidos para o mês. */
export function eventStateCivilAlimony(plan: StateAlimonyPlan | undefined, eventId: string, rubricId: string, label: string, grossCents: number): StateCivilAlimonyShare | undefined {
    if (plan?.mode !== 'percentual' || grossCents === 0 || !isStateCivilEventInAlimony(plan, eventId, rubricId)) return undefined;
    return { plan: { ...plan, otherBaseCents: 0, otherDeductionsCents: 0 }, credits: [{ key: eventId, label, cents: grossCents, byDefault: true }] };
}

/** Memória, avisos e pendências da pensão na folha. */
export function describeStateCivilAlimony(
    plan: StateAlimonyPlan, input: NonNullable<StateCivilPayrollInput['alimony']>, rules: StateCivilPayrollRules,
    composition: Omit<StateAlimonyComposition, 'extraPays'> | undefined, extraPays: StateAlimonyRow[],
): { memory: StateCivilAlimonyMemory; notices: StateCivilPendency[]; pendencies: StateCivilPendencySource[] } {
    const { label, mode } = plan;
    const fixed = mode === 'fixo';
    const notice = (key: string, message: string): StateCivilPendency => ({ id: `${ALIMONY_ID}_${key}`, message, subjects: [label], affectsNet: true });
    const pendingId = rules.alimony?.pending_id;
    return {
        memory: {
            mode, deductible: plan.hasTitle === true,
            ...(fixed ? { fixedAmount: centsToCurrency(plan.fixedCents) } : { percent: plan.percent }),
            ...(composition && { composition: { ...composition, extraPays } }),
        },
        notices: [
            ...(plan.hasTitle === undefined ? [notice('titulo',
                'Diga se a pensão reduz o Imposto de Renda. Sem a resposta, ela é só desconto.')] : []),
            ...(fixed && extraPays.length > 0 ? [notice('eventos',
                'O valor fixo sai só na folha do mês. Confira se a decisão alcança também o 13º, as férias ou as verbas em dinheiro.')] : []),
        ],
        pendencies: fixed ? [] : [
            { id: rules.cents_rounding.pending_id, subject: label, affectsNet: true },
            // Quem revisou a composição da base já trocou, ou confirmou, o padrão.
            ...(pendingId && input.included === undefined ? [{ id: pendingId, subject: label, affectsNet: true }] : []),
        ],
    };
}
