/** Teto remuneratório na folha civil estadual: composição, excesso do mês e pagamentos conferidos à parte. */
import type { AbateTetoRubricKind } from './constitutionalCeiling';
import type { StateCivilMonthlyBase } from './stateCivilPayroll';

export interface StateCivilCeilingComponent {
    /** `id` da rubrica em `state_civil_payroll_rules`. */
    code: string;
    label: string;
    amount: number;
    /** `pending`: sem norma que a classifique; fica fora da soma, com aviso. */
    kind: AbateTetoRubricKind | 'pending';
    provision: string;
}

export interface StateCivilCeilingMemory {
    label: string;
    limit: number;
    limitLabel?: string;
    limitSource?: string;
    /** Soma das parcelas mensais sujeitas ao teto. */
    base: number;
    /** Excesso da soma mensal. Só é descontado quando `applied` é verdadeiro. */
    amount: number;
    /** Falso na prévia: o valor é estimativa e o líquido não muda. */
    applied: boolean;
    /** Excesso se as parcelas pendentes entrassem na soma. */
    amountWithPending?: number;
    components: StateCivilCeilingComponent[];
    /** 13º e terço de férias: cada um comparado sozinho com o limite. */
    separate: { code: string; label: string; base: number; amount: number }[];
    /** Bases do mês com e sem o abate; ausente sem excesso. */
    bases?: Record<'before' | 'after', Record<StateCivilMonthlyBase, number>>;
    /** Norma da composição. */
    source: string;
}
