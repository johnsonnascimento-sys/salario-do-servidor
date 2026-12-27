import type {
    StateCivilPayrollInput, StateCivilPayrollRules, StateCivilPendency, StateCivilWarrantInput, StateCivilWarrantMemory,
} from '../../../../types/stateCivilPayroll';
import { centsToCurrency, mulDecimal, roundHalfUpToCents, sumClosedCents } from '../decimalPrecision';
import type { StateCivilPendencySource } from './stateCivilPendencies';
import { resolveUfespForCompetence } from './stateFiscalUnits';
import { requireRule } from './stateRuleVersions';

const DEFAULT_LABEL = 'Ressarcimento de diligências';

export const stateCivilWarrantLabel = (rules: StateCivilPayrollRules) => rules.warrant_reimbursement.label ?? DEFAULT_LABEL;

/** Comunicado do mês de cumprimento, quando cadastrado. */
export const stateCivilWarrantNotice = (rules: StateCivilPayrollRules, month: string | undefined) =>
    rules.warrant_reimbursement.notices?.find(item => item.month === month);

/** Só o titular do cargo, fora de cargo em comissão. */
export const isStateCivilWarrantEligible = (rules: StateCivilPayrollRules, { situation, positionId }: Pick<StateCivilPayrollInput, 'situation' | 'positionId'>) =>
    situation === 'efetivo' && rules.warrant_reimbursement.eligible_position_ids.includes(positionId);

const count = (value: number | undefined, label: string) => {
    if (value === undefined) return 0;
    if (!Number.isInteger(value) || value < 0) throw new Error(`${label}: informe um número inteiro, a partir de zero.`);
    return value;
};
const validDate = (value: string) => /^\d{4}-\d{2}-\d{2}$/.test(value)
    && Number.isFinite(Date.parse(value)) && new Date(value).toISOString().slice(0, 10) === value;
const dateLabel = (value: string) => value.split('-').reverse().join('/');
const money = (value: number) => value.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
const plural = (value: number, one: string, many: string) => `${value} ${value === 1 ? one : many}`;

type Line = StateCivilWarrantMemory['lines'][number];

/** Mandados pagos: parte do Oficial sobre o depósito, pela UFESP da data da guia. */
function depositLines(input: StateCivilWarrantInput, rules: StateCivilPayrollRules, month: string, label: string): Line[] {
    const rule = requireRule(rules.warrant_reimbursement.versions, month, `${label}: mandados pagos`);
    return (input.deposits ?? []).flatMap(deposit => {
        const groups = [
            ['com deslocamento', rule.displacement_units, count(deposit.withDisplacement, 'Mandados com deslocamento')],
            ['sem deslocamento', rule.no_displacement_units, count(deposit.withoutDisplacement, 'Mandados sem deslocamento')],
        ] as const;
        if (groups.every(([, , quantity]) => quantity === 0)) throw new Error(`${label}: informe quantos mandados a guia paga.`);
        if (!validDate(deposit.date)) throw new Error(`${label}: informe a data do depósito de cada guia.`);
        const unit = resolveUfespForCompetence(rules, deposit.date.slice(0, 7));
        return groups.filter(([, , quantity]) => quantity > 0).map(([kind, units, quantity]): Line => ({
            label: `${plural(quantity, 'mandado pago', 'mandados pagos')} ${kind}`,
            detail: `${quantity} × ${units} ${unit.label} de ${money(unit.value)} × ${(rule.officer_share * 100).toLocaleString('pt-BR')}% (depósito em ${dateLabel(deposit.date)})`,
            amount: centsToCurrency(roundHalfUpToCents(mulDecimal(mulDecimal(unit.value, units * quantity), rule.officer_share))),
            source: rule.source,
        }));
    });
}

/**
 * Ressarcimento das diligências do mês: valor informado ou cotas e guias. Sem o comunicado do mês de
 * cumprimento na configuração, só o valor informado é aceito.
 */
export function calculateStateCivilWarrantReimbursement(
    input: Pick<StateCivilPayrollInput, 'situation' | 'positionId' | 'warrants'>, rules: StateCivilPayrollRules, competence: string,
): { memory: StateCivilWarrantMemory; pendencies: StateCivilPendencySource[]; notices: StateCivilPendency[] } | undefined {
    const { warrants } = input;
    if (!warrants) return undefined;
    const label = stateCivilWarrantLabel(rules);
    if (!isStateCivilWarrantEligible(rules, input)) throw new Error(`${label}: só para o Oficial de Justiça fora de cargo em comissão.`);
    const { month, informedAmount, includesAdvance } = warrants;
    if (month && month > competence) throw new Error(`${label}: o mês de cumprimento não pode ser posterior ao da folha.`);
    if (informedAmount !== undefined && (!Number.isFinite(informedAmount) || informedAmount < 0)) throw new Error(`${label}: valor inválido.`);
    const quotas = count(warrants.freeQuotas, 'Cotas');

    let lines: Line[];
    if (informedAmount) {
        lines = [{ label: 'valor informado', detail: 'Valor informado por você', amount: centsToCurrency(roundHalfUpToCents(informedAmount)), source: '' }];
    } else {
        if (!month) throw new Error(`${label}: informe o valor recebido ou o mês em que os mandados foram cumpridos.`);
        const notice = stateCivilWarrantNotice(rules, month);
        if (!notice) throw new Error(`${label}: não há comunicado de ${dateLabel(month)} no cadastro. Informe o valor recebido.`);
        lines = [
            ...(quotas > 0 ? [{
                label: 'cotas da justiça gratuita', detail: `${plural(quotas, 'cota', 'cotas')} × ${money(notice.quota_value)}`,
                amount: centsToCurrency(roundHalfUpToCents(mulDecimal(notice.quota_value, quotas))), source: notice.source,
            }] : []),
            ...(includesAdvance ? [{
                label: 'antecipação', detail: `Comunicado de ${dateLabel(month)}`,
                amount: notice.advance_amount, source: notice.source,
            }] : []),
            ...(warrants.deposits?.length ? depositLines(warrants, rules, month, label) : []),
        ];
        if (lines.length === 0) throw new Error(`${label}: informe o valor recebido ou as quantidades.`);
    }
    const pendingIds = [rules.warrant_reimbursement.pending_id, ...(informedAmount ? [] : [rules.cents_rounding.pending_id])];
    return {
        memory: {
            label, ...(month && { month }), lines,
            total: centsToCurrency(sumClosedCents(lines.map(line => roundHalfUpToCents(line.amount)))),
        },
        // O quadro fica fora do líquido: os avisos não mudam o salário.
        pendencies: pendingIds.map(id => ({ id, subject: label, affectsNet: false })),
        notices: informedAmount ? [] : [{
            id: 'diligencias_nao_calculadas', subjects: [label], affectsNet: false,
            message: 'A conta não inclui mandados gratuitos cumpridos a distância, plantão nem acumulação, e não agrupa os mandados pagos no mesmo endereço. Se algum for o seu caso, informe o valor recebido.',
        }],
    };
}

/** Motivo para recusar as diligências, ou nada. */
export function stateCivilWarrantProblem(
    input: Pick<StateCivilPayrollInput, 'situation' | 'positionId' | 'warrants'>, rules: StateCivilPayrollRules, competence: string,
): string | undefined {
    try {
        calculateStateCivilWarrantReimbursement(input, rules, competence);
        return undefined;
    } catch (error) {
        return error instanceof Error ? error.message : 'Revise as diligências.';
    }
}
