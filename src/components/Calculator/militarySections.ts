import { Briefcase, Calendar, Coins, FileText, HandCoins, MinusCircle, PlusCircle, ReceiptText, Shield, StickyNote, UserRound } from 'lucide-react';
import type { CalculatorState, CourtConfig } from '../../types';
import type { MilitaryPayrollRules } from '../../types/militaryPayroll';
import type { CalculatorSection } from './calculatorSections';
import { searchElement, type SearchEntry } from './calculatorSearchIndex';
import { formatCompetenceTag, type CalculatorStepBadge } from './calculatorStepBadges';

/** Etapas da folha militar, na ordem da folha federal e sem o Adicional de Qualificação. */
export const MILITARY_STEP = {
    competence: 0,
    basic: 1,
    personalAdvantages: 2,
    benefits: 3,
    specialCompensation: 4,
    pension: 5,
    incomeTax: 6,
    credits: 7,
    discounts: 8,
    notes: 9,
    result: 10,
} as const;

export const MILITARY_SECTIONS: readonly CalculatorSection[] = [
    { label: 'Competência', Icon: Calendar, groupId: 'base', description: 'Escolha o mês e o ano da folha que deseja simular.' },
    { label: 'Dados básicos', Icon: UserRound, groupId: 'base', description: 'Informe seu posto ou graduação.' },
    { label: 'Vantagens pessoais', Icon: Coins, groupId: 'career', description: 'Informe o tempo de serviço: quinquênios e sexta-parte.' },
    { label: 'Benefícios', Icon: HandCoins, groupId: 'career', description: 'Preencha a diária de alimentação, se houver.' },
    { label: 'Gratificações e adicionais', Icon: Briefcase, groupId: 'career', description: 'Revise a insalubridade e a função de direção ou comando.' },
    { label: 'Previdência e assistência médica', Icon: Shield, groupId: 'taxes', description: 'Confira a previdência militar e a contribuição à CBPM.' },
    { label: 'Imposto de Renda', Icon: ReceiptText, groupId: 'taxes', description: 'Informe quantos dependentes são considerados para o Imposto de Renda.' },
    { label: 'Créditos Eventuais', Icon: PlusCircle, groupId: 'closing', hint: '13º, férias e jornadas extras', description: 'Inclua o 13º, o 1/3 de férias e as jornadas extras do mês.' },
    { label: 'Descontos', Icon: MinusCircle, groupId: 'closing', description: 'Inclua os descontos que aparecem na sua folha.' },
    { label: 'Observações/Notas', Icon: StickyNote, groupId: 'closing', description: 'Registre observações que deverão acompanhar a impressão da simulação.' },
    { label: 'Resultado', Icon: FileText, groupId: 'closing', description: 'Confira o valor líquido estimado e o detalhamento dos créditos e descontos da simulação.' },
];

export type MilitaryEventId = 'decimo' | 'ferias' | 'jornada' | 'delegada' | 'outros';

export interface MilitaryEvent {
    id: MilitaryEventId;
    type: 'C' | 'D';
    label: string;
    aliases: string[];
    added: boolean;
    /** Motivo que impede incluir o lançamento agora. */
    blocked?: string;
}

export const militaryEventElementId = (id: MilitaryEventId) => `lancamento-${id}`;

/** Lançamentos eventuais que a configuração oferece ao posto informado. */
export function militaryEvents(rules: MilitaryPayrollRules, state: Pick<CalculatorState, 'military' | 'padrao'>): MilitaryEvent[] {
    const { padrao, military: inputs } = state;
    const thirteenth = Boolean(inputs?.payMode.startsWith('natalina'));
    const vacation = inputs?.payMode === 'ferias';
    const exclusive = 'O 13º e o 1/3 de férias são simulados um por vez.';
    const events: (MilitaryEvent | false | undefined)[] = [
        rules.thirteenth && { id: 'decimo', type: 'C', label: rules.thirteenth.label, aliases: ['13', 'décimo terceiro', 'gratificação natalina'], added: thirteenth, blocked: vacation ? exclusive : undefined },
        rules.vacation && { id: 'ferias', type: 'C', label: rules.vacation.label, aliases: ['férias', 'terço de férias'], added: vacation, blocked: thirteenth ? exclusive : undefined },
        rules.duty_shift && !rules.duty_shift.excluded_padroes.includes(padrao) && { id: 'jornada', type: 'C', label: rules.duty_shift.label, aliases: ['jornada extra', 'hora extra', 'turno extra'], added: inputs?.dutyShifts !== undefined },
        rules.delegated_activity && !rules.delegated_activity.excluded_padroes.includes(padrao) && { id: 'delegada', type: 'C', label: rules.delegated_activity.label, aliases: ['convênio', 'bico oficial'], added: inputs?.delegatedActivity !== undefined },
        { id: 'outros', type: 'D', label: 'Outros descontos em folha', aliases: ['consignado', 'empréstimo', 'pensão alimentícia', 'associação'], added: inputs?.otherDiscounts !== undefined },
    ];
    return events.filter((event): event is MilitaryEvent => Boolean(event));
}

/** Índice da busca do cabeçalho: etapas, cartões e lançamentos eventuais. */
export function buildMilitarySearchIndex(config: CourtConfig, state: Pick<CalculatorState, 'military' | 'padrao'>): SearchEntry[] {
    const rules = config.militaryPayroll!;
    return [
        ...MILITARY_SECTIONS.map(({ label }, step): SearchEntry => ({
            id: `step-${step}`, label, destination: { kind: 'step', step },
            aliases: step === MILITARY_STEP.result ? ['holerite', 'contracheque'] : step === MILITARY_STEP.incomeTax ? ['IR', 'IRRF'] : [],
        })),
        searchElement(MILITARY_STEP.competence, 'competencia', 'Mês e ano da folha', ['mês', 'ano', 'referência']),
        searchElement(MILITARY_STEP.basic, 'dados-principais', 'Posto ou graduação', ['patente', 'cargo', 'padrão', 'dados principais']),
        ...(rules.service_time ? [searchElement(MILITARY_STEP.personalAdvantages, 'tempo-de-servico', 'Tempo de serviço', [rules.service_time.label, rules.service_time.sixth_label, 'quinquênio', 'adicional por tempo de serviço'])] : []),
        ...(rules.meal_allowance ? [searchElement(MILITARY_STEP.benefits, 'diaria-alimentacao', rules.meal_allowance.label, ['alimentação', 'refeição'])] : []),
        searchElement(MILITARY_STEP.specialCompensation, 'insalubridade', rules.hazard_pay.label, ['insalubridade']),
        ...(rules.pro_labore ? [searchElement(MILITARY_STEP.specialCompensation, 'pro-labore', rules.pro_labore.label, ['função', 'comando', 'direção'])] : []),
        searchElement(MILITARY_STEP.pension, 'previdencia-militar', rules.pension.label, ['previdência', 'contribuição previdenciária']),
        searchElement(MILITARY_STEP.pension, 'assistencia-medica', rules.medical_assistance.label, ['CBPM', 'plano de saúde', 'assistência médica']),
        searchElement(MILITARY_STEP.incomeTax, 'dependentes-ir', 'Dependentes para IR', ['dependentes', 'dedução por dependente']),
        ...militaryEvents(rules, state).map(event => searchElement(
            event.type === 'C' ? MILITARY_STEP.credits : MILITARY_STEP.discounts, militaryEventElementId(event.id), event.label, event.aliases)),
    ];
}

/** Marcadores do menu de etapas: competência e lançamentos adicionados. */
export function militaryStepBadges(rules: MilitaryPayrollRules, state: CalculatorState): Partial<Record<number, CalculatorStepBadge>> {
    const added = militaryEvents(rules, state).filter(event => event.added);
    const credits = added.filter(event => event.type === 'C').length;
    const discounts = added.length - credits;
    const competence = formatCompetenceTag(state.mesRef, state.anoRef);
    return {
        ...(competence && { [MILITARY_STEP.competence]: { label: competence, tone: 'info', ariaLabel: `Competência ${competence}` } }),
        ...(credits > 0 && { [MILITARY_STEP.credits]: { label: String(credits), tone: 'success', ariaLabel: `${credits} ${credits === 1 ? 'crédito eventual ativo' : 'créditos eventuais ativos'}` } }),
        ...(discounts > 0 && { [MILITARY_STEP.discounts]: { label: String(discounts), tone: 'neutral', ariaLabel: `${discounts} ${discounts === 1 ? 'desconto ativo' : 'descontos ativos'}` } }),
    };
}
