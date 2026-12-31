import { Briefcase, Calendar, Coins, FileText, HandCoins, MinusCircle, PlusCircle, ReceiptText, Shield, StickyNote, UserRound } from 'lucide-react';
import type { CalculatorState, CourtConfig } from '../../types';
import { inactiveStatusOf, isBenefitInformed, isKeptRepresentation } from '../../services/agency/engine/modules/militaryInactive';
import { acceptsDesignation } from '../../services/agency/engine/modules/militaryReserveDesignation';
import { acceptsStandaloneBenefits } from '../../services/agency/engine/modules/militaryStandaloneBenefits';
import { resolveMilitaryExtraInputs } from '../../services/agency/engine/modules/militaryExtraInputs';
import { militaryCompetence } from '../../services/agency/adapters/militaryStateToParams';
import { militaryEventDescriptions } from './militaryRuleTexts';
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
    { label: 'Dados básicos', Icon: UserRound, groupId: 'base', description: 'Informe sua situação, o posto ou graduação e eventual função de direção ou comando.' },
    { label: 'Vantagens pessoais', Icon: Coins, groupId: 'career', description: 'Informe o tempo de serviço: quinquênios e sexta-parte.' },
    { label: 'Benefícios', Icon: HandCoins, groupId: 'career', description: 'Preencha a diária de alimentação, se houver, e consulte benefícios à parte.' },
    { label: 'Gratificações e adicionais', Icon: Briefcase, groupId: 'career', description: 'Revise o adicional de insalubridade aplicável na competência.' },
    { label: 'Previdência e assistência médica', Icon: Shield, groupId: 'taxes', description: 'Confira a previdência militar e a contribuição à CBPM.' },
    { label: 'Imposto de Renda', Icon: ReceiptText, groupId: 'taxes', description: 'Informe quantos dependentes são considerados para o Imposto de Renda.' },
    { label: 'Créditos Eventuais', Icon: PlusCircle, groupId: 'closing', hint: '13º, férias e jornadas extras', description: 'Inclua o 13º, o 1/3 de férias, jornadas extras ou créditos avulsos do mês.' },
    { label: 'Descontos', Icon: MinusCircle, groupId: 'closing', description: 'Inclua os descontos que aparecem na sua folha.' },
    { label: 'Observações/Notas', Icon: StickyNote, groupId: 'closing', description: 'Registre observações que deverão acompanhar a impressão da simulação.' },
    { label: 'Resultado', Icon: FileText, groupId: 'closing', description: 'Confira o valor líquido estimado e o detalhamento dos créditos e descontos da simulação.' },
];

export const MILITARY_HASH_STEP_MAP: Record<string, number> = {
    '#competencia': MILITARY_STEP.competence,
    '#situacao-funcional': MILITARY_STEP.basic,
    '#acumulacao-beneficios': MILITARY_STEP.basic,
    '#dados-principais': MILITARY_STEP.basic,
    '#pro-labore': MILITARY_STEP.basic,
    '#tempo-de-servico': MILITARY_STEP.personalAdvantages,
    '#diaria-alimentacao': MILITARY_STEP.benefits,
    '#auxilio-alimentacao': MILITARY_STEP.benefits,
    '#beneficios-avulsos': MILITARY_STEP.benefits,
    '#insalubridade': MILITARY_STEP.specialCompensation,
    '#previdencia-militar': MILITARY_STEP.pension,
    '#assistencia-medica': MILITARY_STEP.pension,
    '#dependentes-ir': MILITARY_STEP.incomeTax,
    '#isencao-ir': MILITARY_STEP.incomeTax,
    '#creditos-eventuais': MILITARY_STEP.credits,
    '#descontos': MILITARY_STEP.discounts,
    '#abate-teto-card': MILITARY_STEP.discounts,
    '#margem-consignavel': MILITARY_STEP.discounts,
    '#promocao': MILITARY_STEP.basic,
    '#observacoes': MILITARY_STEP.notes,
    '#resultado': MILITARY_STEP.result,
    '#detalhamento': MILITARY_STEP.result,
};

export type MilitaryEventId =
    | 'decimo'
    | 'ferias'
    | 'jornada'
    | 'delegada'
    | 'representacao'
    | 'aulas_pm'
    | 'bancas_pm'
    | 'comissoes_pm'
    | 'br'
    | 'diaria_viagem'
    | 'substituicao'
    | 'ajuda_custo'
    | 'licenca_premio'
    | 'jeton'
    | 'abono_permanencia'
    | 'viagem_internacional'
    | 'reserva_designada'
    | 'pensao'
    | 'outros';

export interface MilitaryEvent {
    id: MilitaryEventId;
    type: 'C' | 'D';
    label: string;
    description: string;
    aliases: string[];
    added: boolean;
    /** Motivo que impede incluir o lançamento agora. */
    blocked?: string;
}

/** Lançamentos que valem também na reserva, na reforma e na pensão. */
const INACTIVE_EVENTS: MilitaryEventId[] = ['decimo', 'representacao', 'reserva_designada', 'pensao', 'outros'];

export const militaryEventElementId = (id: MilitaryEventId) => `lancamento-${id}`;

/** A competência, quando informada, dá os números das descrições. */
type MilitaryEventsState = Pick<CalculatorState, 'military' | 'padrao'> & Partial<Pick<CalculatorState, 'mesRef' | 'anoRef'>>;

/** Lançamentos eventuais que a configuração oferece ao posto informado. */
export function militaryEvents(rules: MilitaryPayrollRules, state: MilitaryEventsState): MilitaryEvent[] {
    const { padrao, military: inputs } = state;
    const extras = resolveMilitaryExtraInputs(inputs ?? {});
    const status = inactiveStatusOf(rules, inputs);
    const informed = isBenefitInformed(status, inputs);
    const competence = state.mesRef && state.anoRef ? militaryCompetence({ mesRef: state.mesRef, anoRef: state.anoRef }) : '';
    const descriptions = militaryEventDescriptions(rules, competence);
    const events: (MilitaryEvent | false | undefined)[] = [
        rules.thirteenth && {
            id: 'decimo', type: 'C', label: rules.thirteenth.label,
            description: '1ª parte ou acerto do 13º salário junto com a folha do mês.',
            aliases: ['13', 'décimo terceiro', 'gratificação natalina'],
            added: Boolean(extras.thirteenth),
        },
        rules.vacation && {
            id: 'ferias', type: 'C', label: rules.vacation.label,
            description: 'Adicional constitucional de 1/3 de férias com IRRF calculado à parte.',
            aliases: ['férias', 'terço de férias'],
            added: Boolean(extras.vacation),
        },
        rules.duty_shift && !rules.duty_shift.excluded_padroes.includes(padrao) && {
            id: 'jornada', type: 'C', label: rules.duty_shift.label,
            description: descriptions.jornada,
            aliases: ['jornada extra', 'hora extra', 'turno extra', 'DEJEM'],
            added: inputs?.dutyShifts !== undefined,
        },
        rules.delegated_activity && !rules.delegated_activity.excluded_padroes.includes(padrao) && {
            id: 'delegada', type: 'C', label: rules.delegated_activity.label,
            description: 'Total recebido no mês por convênio de Atividade Delegada.',
            aliases: ['convênio', 'bico oficial'],
            added: inputs?.delegatedActivity !== undefined,
        },
        rules.representation_gratification && {
            id: 'representacao', type: 'C', label: rules.representation_gratification.label,
            description: status ? 'Só os décimos já incorporados aos proventos.' : 'Executivo, Ministério Público, outros órgãos do Estado e GAM da Prefeitura de São Paulo.',
            aliases: ['representação', 'GRI', 'MPSP', 'Alesp', 'TJSP', 'TJM', 'Casa Militar', 'GAM', 'UBV'],
            added: Boolean(inputs?.representations?.some(entry => !status || isKeptRepresentation(entry))),
        },
        rules.teaching_and_exams && {
            id: 'aulas_pm', type: 'C', label: 'Aulas em cursos da PM',
            description: descriptions.aulas_pm,
            aliases: ['aula', 'docência', 'hora-aula', 'CSP', 'CAO', 'CFO', 'CFS', 'CFSD'],
            added: (inputs?.teachingClasses?.length ?? 0) > 0,
        },
        rules.teaching_and_exams && {
            id: 'bancas_pm', type: 'C', label: 'Bancas examinadoras',
            description: 'Atuação em banca examinadora. Entra no Imposto de Renda; as outras incidências estão a confirmar.',
            aliases: ['banca', 'examinadora', 'P-04'],
            added: (inputs?.examBoards?.length ?? 0) > 0,
        },
        rules.teaching_and_exams && {
            id: 'comissoes_pm', type: 'C', label: 'Comissões examinadoras',
            description: 'Elaboração, aplicação e correção de provas. Entra no Imposto de Renda; as outras incidências estão a confirmar.',
            aliases: ['comissão', 'concurso', 'prova', 'P-04'],
            added: (inputs?.examCommissions?.length ?? 0) > 0,
        },
        rules.results_bonus && {
            id: 'br', type: 'C', label: rules.results_bonus.label,
            description: descriptions.br,
            aliases: ['BR', 'bonificação', 'resultados'],
            added: (inputs?.resultsBonuses?.length ?? 0) > 0,
        },
        rules.travel_dailies && {
            id: 'diaria_viagem', type: 'C', label: rules.travel_dailies.label,
            description: descriptions.diaria_viagem,
            aliases: ['diária', 'viagem', 'diligência'],
            added: (inputs?.travelDailies?.length ?? 0) > 0,
        },
        rules.substitution && {
            id: 'substituicao', type: 'C', label: rules.substitution.label,
            description: 'Diferença por dia ao substituir Capitão ou superior.',
            aliases: ['substituir', 'substituição de função', 'diferença de vencimentos'],
            added: (inputs?.substitutions?.length ?? 0) > 0,
        },
        rules.relocation_allowance && {
            id: 'ajuda_custo', type: 'C', label: rules.relocation_allowance.label,
            description: 'Remoção para outro município ou serviço de praça em estância.',
            aliases: ['mudança', 'remoção', 'transferência', 'estância'],
            added: (inputs?.relocations?.length ?? 0) > 0,
        },
        rules.leave_cash && {
            id: 'licenca_premio', type: 'C', label: rules.leave_cash.label,
            description: descriptions.licenca_premio,
            aliases: ['licença-prêmio', 'pecúnia', 'conversão'],
            added: inputs?.leaveCash !== undefined,
        },
        rules.session_fee && {
            id: 'jeton', type: 'C', label: rules.session_fee.label,
            description: 'Sessões de conselho ou outro órgão colegiado do Estado.',
            aliases: ['jetom', 'conselho', 'colegiado', 'sessão', 'reunião'],
            added: (inputs?.sessionFees?.length ?? 0) > 0,
        },
        rules.permanence_allowance && {
            id: 'abono_permanencia', type: 'C', label: rules.permanence_allowance.label,
            description: 'Só para quem já tem decisão judicial ou ato que concede o abono.',
            aliases: ['abono', 'permanência em serviço', 'devolução da previdência'],
            added: inputs?.permanence !== undefined,
        },
        rules.international_travel && {
            id: 'viagem_internacional', type: 'C', label: rules.international_travel.label,
            description: 'Viagem de serviço ao exterior, pelo valor recebido.',
            aliases: ['exterior', 'diária internacional', 'viagem'],
            added: (inputs?.internationalTravels?.length ?? 0) > 0,
        },
        rules.reserve_designation && acceptsDesignation(rules, inputs) && {
            id: 'reserva_designada', type: 'C', label: rules.reserve_designation.label,
            description: 'Diárias de quem está na reserva e foi designado para voltar ao serviço.',
            aliases: ['designação', 'designado', 'diária da reserva', 'retorno da reserva', 'férias da designação'],
            added: inputs?.reserveDesignation !== undefined,
        },
        rules.alimony && {
            id: 'pensao', type: 'D', label: rules.alimony.label,
            description: 'Valor do contracheque; reduz o IRRF se houver decisão judicial, acordo homologado ou escritura pública.',
            aliases: ['pensão', 'alimentos', 'pensão judicial'],
            added: inputs?.alimony !== undefined,
        },
        inputs?.otherDiscounts !== undefined && {
            id: 'outros', type: 'D', label: 'Outros descontos em folha',
            description: 'Desconto consolidado vindo de contracheque salvo anteriormente.',
            aliases: ['consignado', 'empréstimo', 'associação'],
            added: true,
        },
    ];
    return events.filter((event): event is MilitaryEvent => Boolean(event))
        .filter(({ id }) => !status || (INACTIVE_EVENTS.includes(id) && !(informed && id === 'representacao')));
}

/** Índice da busca do cabeçalho: etapas, cartões e lançamentos eventuais. */
export function buildMilitarySearchIndex(config: CourtConfig, state: Pick<CalculatorState, 'military' | 'padrao'>): SearchEntry[] {
    const rules = config.militaryPayroll!;
    const status = inactiveStatusOf(rules, state.military);
    const informed = isBenefitInformed(status, state.military);
    return [
        ...MILITARY_SECTIONS.map(({ label }, step): SearchEntry => ({
            id: `step-${step}`, label, destination: { kind: 'step', step },
            aliases: step === MILITARY_STEP.result ? ['contracheque', 'holerite'] : step === MILITARY_STEP.incomeTax ? ['IR', 'IRRF'] : [],
        })),
        searchElement(MILITARY_STEP.competence, 'competencia', 'Mês e ano da folha', ['mês', 'ano', 'referência']),
        ...(rules.inactive ? [searchElement(MILITARY_STEP.basic, 'situacao-funcional', rules.inactive.label, ['ativa', 'reserva', 'reforma', 'aposentado', 'inativo', 'pensionista', 'pensão militar', 'proventos'])] : []),
        ...(rules.benefit_accumulation && status ? [searchElement(MILITARY_STEP.basic, 'acumulacao-beneficios', rules.benefit_accumulation.label, ['duas aposentadorias', 'outra pensão', 'redutor', 'EC 103', 'limite único'])] : []),
        ...(informed ? [] : [searchElement(MILITARY_STEP.basic, 'dados-principais', 'Posto ou graduação', ['patente', 'cargo', 'quadro', 'padrão', 'dados principais'])]),
        ...(rules.pro_labore && !status ? [searchElement(MILITARY_STEP.basic, 'pro-labore', rules.pro_labore.label, ['função', 'comando', 'direção'])] : []),
        ...(rules.service_time && !informed ? [searchElement(MILITARY_STEP.personalAdvantages, 'tempo-de-servico', 'Tempo de serviço', [rules.service_time.label, rules.service_time.sixth_label, 'quinquênio', 'adicional por tempo de serviço'])] : []),
        ...(rules.meal_allowance && !status ? [searchElement(MILITARY_STEP.benefits, 'diaria-alimentacao', rules.meal_allowance.label, ['alimentação', 'refeição'])] : []),
        ...(rules.food_allowance && !status ? [searchElement(MILITARY_STEP.benefits, 'auxilio-alimentacao', rules.food_allowance.label, ['auxílio alimentação', 'vale alimentação', 'alimentação'])] : []),
        ...(rules.standalone_benefits && acceptsStandaloneBenefits(rules, state.military) ? [searchElement(MILITARY_STEP.benefits, 'beneficios-avulsos', rules.standalone_benefits.label, ['auxílio-funeral', 'indenização', 'morte', 'invalidez', 'salário-família', 'filhos'])] : []),
        ...(informed ? [] : [searchElement(MILITARY_STEP.specialCompensation, 'insalubridade', rules.hazard_pay.label, ['insalubridade'])]),
        ...(rules.organic_compensation && !status ? [searchElement(MILITARY_STEP.specialCompensation, 'compensacao-organica', rules.organic_compensation.label, ['aviação', 'CAvPM', 'compensação orgânica', 'piloto'])] : []),
        searchElement(MILITARY_STEP.pension, 'previdencia-militar', rules.pension.label, ['previdência', 'contribuição previdenciária']),
        searchElement(MILITARY_STEP.pension, 'assistencia-medica', rules.medical_assistance.label, ['CBPM', 'plano de saúde', 'assistência médica']),
        searchElement(MILITARY_STEP.incomeTax, 'dependentes-ir', 'Dependentes para IR', ['dependentes', 'dedução por dependente']),
        ...(status ? [searchElement(MILITARY_STEP.incomeTax, 'isencao-ir', 'Isenção de proventos e pensão', ['65 anos', 'moléstia grave', 'doença grave', 'isento'])] : []),
        searchElement(MILITARY_STEP.credits, 'creditos-eventuais', 'Crédito avulso', ['rubrica manual', 'acerto retroativo', 'diferença salarial']),
        searchElement(MILITARY_STEP.discounts, 'descontos', 'Desconto avulso', ['consignado', 'empréstimo', 'associação', 'outros descontos']),
        searchElement(MILITARY_STEP.discounts, 'abate-teto-card', 'Abate-teto constitucional', ['abate teto', 'teto remuneratório', 'subteto']),
        ...(rules.consignable_margin ? [searchElement(MILITARY_STEP.discounts, 'margem-consignavel', rules.consignable_margin.label, ['consignado', 'empréstimo', 'cartão consignado', 'margem'])] : []),
        ...militaryEvents(rules, state).map(event => searchElement(
            event.type === 'C' ? MILITARY_STEP.credits : MILITARY_STEP.discounts, militaryEventElementId(event.id), event.label, event.aliases)),
    ];
}

/** Marcadores do menu de etapas: competência, alertas e lançamentos adicionados. */
export function militaryStepBadges(
    rules: MilitaryPayrollRules,
    state: CalculatorState,
    options?: { aboveCeiling?: boolean },
): Partial<Record<number, CalculatorStepBadge>> {
    const added = militaryEvents(rules, state).filter(event => event.added);
    const manual = state.military?.manualRubrics ?? [];
    const credits = added.filter(event => event.type === 'C').length + manual.filter(item => item.tipo === 'C').length;
    const discounts = added.filter(event => event.type === 'D').length + manual.filter(item => item.tipo === 'D').length;
    const competence = formatCompetenceTag(state.mesRef, state.anoRef);
    const discountBadge: CalculatorStepBadge | undefined = options?.aboveCeiling
        ? { label: '!', tone: 'warning', ariaLabel: 'Atenção: remuneração acima do subteto' }
        : discounts > 0
            ? { label: String(discounts), tone: 'neutral', ariaLabel: `${discounts} ${discounts === 1 ? 'desconto ativo' : 'descontos ativos'}` }
            : undefined;
    return {
        ...(competence && { [MILITARY_STEP.competence]: { label: competence, tone: 'info', ariaLabel: `Competência ${competence}` } }),
        ...(credits > 0 && { [MILITARY_STEP.credits]: { label: String(credits), tone: 'success', ariaLabel: `${credits} ${credits === 1 ? 'crédito eventual ativo' : 'créditos eventuais ativos'}` } }),
        ...(discountBadge && { [MILITARY_STEP.discounts]: discountBadge }),
    };
}
