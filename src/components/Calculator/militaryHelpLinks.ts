import type { ContentLinkSelection, GuideSlug } from './HelpContentLinks';
import type { MilitaryEventId } from './militarySections';

export type MilitaryCardTopic =
    | 'competencia' | 'dados' | 'situacao' | 'acumulacao' | 'tempoServico' | 'insalubridade' | 'compensacao'
    | 'previdencia' | 'assistenciaMedica' | 'dependentes' | 'isencao' | 'diariaAlimentacao' | 'auxilioAlimentacao'
    | 'beneficiosAParte' | 'margem';
export type MilitaryHelpTopic = MilitaryCardTopic | MilitaryEventId;

const PM_GUIDE: GuideSlug = 'remuneracao-policia-militar-sp-pmesp';
const IRRF: GuideSlug = 'imposto-de-renda-servidor-publico';
const EXTRAS: GuideSlug = 'ferias-e-decimo-terceiro-servidor-publico';
const CEILING: GuideSlug = 'teto-constitucional-abate-teto';

/** Seções do guia da PMESP: âncora e nome curto no link. */
const SECTIONS = {
    vencimentos: 'vencimentos',
    'tempo-de-servico': 'quinquênios e sexta-parte',
    insalubridade: 'insalubridade',
    'comando-representacao': 'comando e representação',
    'atividades-especiais': 'atividades especiais',
    'jornadas-extras': 'jornadas extras',
    indenizacoes: 'diárias e alimentação',
    'decimo-terceiro-ferias': '13º, férias e licença-prêmio',
    descontos: 'descontos',
    inatividade: 'reserva e pensão',
} as const;

const TOPICS: Record<MilitaryHelpTopic, [keyof typeof SECTIONS | null, ...GuideSlug[]]> = {
    competencia: [null, IRRF],
    dados: ['vencimentos', CEILING],
    situacao: ['inatividade'],
    acumulacao: ['inatividade'],
    tempoServico: ['tempo-de-servico'],
    insalubridade: ['insalubridade'],
    compensacao: ['atividades-especiais'],
    previdencia: ['descontos'],
    assistenciaMedica: ['descontos'],
    dependentes: ['descontos', IRRF],
    isencao: ['inatividade', IRRF],
    diariaAlimentacao: ['indenizacoes'],
    auxilioAlimentacao: ['indenizacoes'],
    beneficiosAParte: ['inatividade'],
    margem: ['descontos'],
    decimo: ['decimo-terceiro-ferias', EXTRAS],
    ferias: ['decimo-terceiro-ferias', EXTRAS],
    jornada: ['jornadas-extras', IRRF],
    delegada: ['jornadas-extras', IRRF],
    representacao: ['comando-representacao'],
    aulas_pm: ['atividades-especiais', CEILING],
    bancas_pm: ['atividades-especiais'],
    comissoes_pm: ['atividades-especiais'],
    br: ['atividades-especiais', IRRF],
    diaria_viagem: ['indenizacoes'],
    substituicao: ['comando-representacao'],
    ajuda_custo: ['indenizacoes'],
    licenca_premio: ['decimo-terceiro-ferias'],
    jeton: ['atividades-especiais'],
    abono_permanencia: ['inatividade'],
    viagem_internacional: ['indenizacoes'],
    reserva_designada: ['inatividade'],
    pensao: ['descontos', IRRF],
    outros: ['descontos'],
};

export function militaryHelpLinks(topic: MilitaryHelpTopic): ContentLinkSelection {
    const [anchor, ...guides] = TOPICS[topic];
    return anchor
        ? { section: { guide: PM_GUIDE, anchor, label: SECTIONS[anchor] }, guides }
        : { guides: [PM_GUIDE, ...guides] };
}
