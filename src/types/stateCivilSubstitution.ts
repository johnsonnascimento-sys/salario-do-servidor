import type { CalendarDaySelection } from './rubrics';
import type { StateCivilWorkplaceId } from './stateCivilPayroll';

/** Substituição de um cargo em comissão, com os seus dias. */
export interface StateCivilSubstitutionInput {
    id: number;
    /** `id` do cargo substituído em `state_civil_positions`; vazio até a pessoa escolher. */
    positionId: string;
    workplace: StateCivilWorkplaceId;
    /** Nível (1 ou 2) em que a diferença é paga. */
    step: string;
    /** Em `dias`, vale `quantity`, no mês da folha. As datas podem atravessar meses. */
    period: CalendarDaySelection;
    quantity?: number | null;
    /** Designação em substituição ou em cargo vago (`true`) ou substituição eventual (`false`). Sem resposta, vale a regra da eventual, com aviso. */
    designated?: boolean;
}

/** Totais das duas tabelas, em reais. A diferença é total − próprio − décimos + excesso do salário base. */
export interface StateCivilDifferenceTotals {
    total: number;
    own: number;
    /** Décimos do salário base abatidos da diferença. */
    incorporated?: number;
    /** Quanto o salário base da pessoa, com os décimos, passa do salário base do cargo. Não é descontado. */
    salaryExcess?: number;
}

/** Substituição em um mês, com a tabela dele. */
export interface StateCivilSubstitutionSegment extends StateCivilDifferenceTotals {
    position: string;
    workplace: StateCivilWorkplaceId;
    step: string;
    competence: string;
    /** Vazio quando a pessoa informou a quantidade. */
    ranges: { start: string; end: string }[];
    days: number;
    /** Dias pagos: o mês inteiro vale o divisor, e nenhum mês passa dele. */
    paidDays: number;
    divisor: number;
    difference: number;
}
