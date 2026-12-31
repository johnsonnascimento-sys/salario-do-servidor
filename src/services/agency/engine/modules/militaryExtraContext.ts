import type { MilitaryPayrollRules } from '../../../../types/militaryPayroll';
import type { IAgencyCalculationParams } from '../types';
import type { MilitaryAlimonyPlan } from './militaryAlimony';
import type { MilitaryMonthComposition } from './militaryMonthComposition';
import { PERMANENCE_KEY } from './militaryPermanence';

/** O que a folha do mês entrega ao 13º e às férias. */
export interface MilitaryExtraPayContext {
    params: IAgencyCalculationParams;
    rules: MilitaryPayrollRules;
    /** Remuneração da própria competência. */
    current: MilitaryMonthComposition;
    /** Composição de outro mês; `undefined` quando não há tabela cadastrada. */
    composeMonth: (competence: string) => MilitaryMonthComposition | undefined;
    /** Valor do padrão que serve de base às aulas na competência. */
    teachingStandardValue: (competence: string) => number;
    classes?: { hours: number; amountCents: number; pensionCents: number };
    /** Diferença de substituição paga na folha do mês. */
    substitution?: { cents: number; pensionCents: number };
    /** Abono de permanência da folha do mês. */
    permanenceCents: number;
    hasExamPay: boolean;
    /** Rubrica avulsa de representação não incorporada, que não entra no 13º nem no terço. */
    hasManualRepresentation: boolean;
    medicalOn: boolean;
    /** Créditos avulsos da folha, que só entram no 13º ou no terço por escolha. */
    manualCredits: { id: string; label: string; cents: number; inPension: boolean; inMedical: boolean }[];
    /** Teto da competência; só limita as bases quando o abate está aplicado. */
    ceiling?: { limitCents: number; applied: boolean };
    pensionRate: number;
    /** Base que contribui: tudo na ativa; na inatividade, só o que passa do teto do RGPS. */
    contributoryOf: (cents: number) => number;
    /** Parte isenta do IRRF em um pagamento de proventos ou pensão. */
    exemptOf: (cents: number) => number;
    /** Reserva, reforma ou pensão: a insalubridade já integra os proventos. */
    inactive: boolean;
    pensionSource: string;
    /** Alíquota da CBPM na competência da folha. */
    medicalRate: number;
    dependentsCents: number;
    /** Pensão por percentual que também incide sobre o 13º e o terço. */
    alimony?: MilitaryAlimonyPlan;
}

export const previousCompetence = (competence: string) => {
    const [year, month] = competence.split('-').map(Number);
    return month === 1 ? `${year - 1}-12` : `${year}-${String(month - 1).padStart(2, '0')}`;
};

export const formatCompetence = (competence: string) => `${competence.slice(5, 7)}/${competence.slice(0, 4)}`;

/** O abono entra no 13º e no terço por decisão do TJSP, e a folha pode não pagar assim. */
export const permanenceWarning = (selected: { key: string }[], target: string): string[] => selected.some(item => item.key === PERMANENCE_KEY)
    ? [`${target}: o abono de permanência desta folha entrou na base (TJSP, PUIL nº 0000132-75.2023.8.26.9015). Se a sua folha não paga assim, retire em Personalizar cálculo.`] : [];

/** Parcelas do mês sem regra confirmada para 13º ou terço, que ficam fora com aviso. */
export const excludedParcelWarnings = (context: MilitaryExtraPayContext, target: string): string[] => [
    ...(context.hasExamPay ? [`${target}: bancas e comissões ficaram fora, porque a inclusão não está confirmada (P-04).`] : []),
    ...(context.current.hasPendingGam ? [`${target}: a GAM da Prefeitura ficou fora, porque a inclusão não está confirmada (P-03).`] : []),
    ...(context.hasManualRepresentation ? [`${target}: a representação lançada como rubrica avulsa ficou fora. Lance em Gratificação de Representação para ela entrar.`] : []),
];

export const hazardReplacedWarning = (month: MilitaryMonthComposition, target: string): string[] => month.hazardReplaced
    ? [`${target}: a base de ${formatCompetence(month.competence)} usa a compensação orgânica no lugar da insalubridade, porque a cessação é posterior. Confira o contracheque desse mês.`] : [];

/** O enquadramento do 13º e do terço no teto não está confirmado: avisa quando ele muda ou mudaria o valor. */
export const separateCeilingWarning = (
    context: MilitaryExtraPayContext, uncappedCents: number, limitCents: number | undefined, target: string,
): string[] => limitCents === undefined || uncappedCents <= limitCents ? [] : [context.ceiling?.applied
    ? `${target}: limitado ao teto à parte da folha, critério ainda não confirmado.`
    : `${target}: a base passa do teto, e o abate não foi aplicado. O valor pode ser menor.`];

/** Base limitada ao teto, quando o abate está aplicado na folha. */
export const capToCeiling = (context: MilitaryExtraPayContext, uncappedCents: number, limitCents = context.ceiling?.limitCents) =>
    context.ceiling?.applied && limitCents !== undefined ? Math.min(limitCents, uncappedCents) : uncappedCents;
