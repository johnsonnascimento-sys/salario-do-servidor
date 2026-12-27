import type { CalculatorState, CourtConfig } from '../../types';
import type { StateCivilAnswerId } from '../../services/agency/adapters/stateCivilStateToParams';
import { CALCULATOR_SECTIONS, CALCULATOR_STEP, type CalculatorSection } from './calculatorSections';
import { searchElement, type SearchEntry } from './calculatorSearchIndex';
import { formatCompetenceTag, type CalculatorStepBadge } from './calculatorStepBadges';

/** Mesmas 12 etapas, ordem e ícones da folha federal; muda só o texto do que a folha estadual pede. */
export const STATE_CIVIL_STEP = CALCULATOR_STEP;

const TEXTS: Partial<Record<number, Pick<CalculatorSection, 'description'> & Partial<Pick<CalculatorSection, 'label' | 'hint'>>>> = {
    [STATE_CIVIL_STEP.basic]: { description: 'Informe a situação, o cargo, a lotação e o grau. As parcelas da tabela aparecem em seguida.' },
    [STATE_CIVIL_STEP.qualification]: { description: 'Adicional por título acima da escolaridade exigida no cargo.' },
    [STATE_CIVIL_STEP.personalAdvantages]: { description: 'Quinquênios, sexta-parte e décimos incorporados.' },
    [STATE_CIVIL_STEP.benefits]: { description: 'Auxílios pagos por dia trabalhado, saúde e creche.' },
    [STATE_CIVIL_STEP.specialCompensation]: {
        label: 'Gratificações e licenças', description: 'Marque as gratificações e a insalubridade que você recebe. A RETEJ entra sozinha. Licença-prêmio e férias em dinheiro também ficam aqui.',
    },
    [STATE_CIVIL_STEP.pension]: { description: 'Responda sobre a previdência e o IAMSPE. As duas respostas mudam o líquido. O abono de permanência também entra aqui.' },
    [STATE_CIVIL_STEP.incomeTax]: { description: 'Informe quantos dependentes são considerados para o Imposto de Renda. O resumo mostra a dedução e o redutor.' },
    [STATE_CIVIL_STEP.credits]: { description: 'Substituição de cargo em comissão, 13º, terço de férias e, para o Oficial de Justiça, diligências.', hint: 'Substituição, 13º e férias' },
    [STATE_CIVIL_STEP.discounts]: { description: 'Pensão alimentícia e conferência do teto. O abate-teto é só uma estimativa.' },
};

export const STATE_CIVIL_SECTIONS: readonly CalculatorSection[] = CALCULATOR_SECTIONS.map(({ label, Icon, groupId, description }, step) => ({
    label, Icon, groupId, description, ...TEXTS[step],
}));

/** Verbas que esta versão ainda não calcula, por etapa. A tela avisa que elas ficam fora do líquido. */
export const STATE_CIVIL_UPCOMING: Partial<Record<number, readonly string[]>> = {
    [STATE_CIVIL_STEP.credits]: ['créditos avulsos'],
    [STATE_CIVIL_STEP.discounts]: ['consignações', 'faltas', 'descontos avulsos'],
};

export const STATE_CIVIL_HASH_STEP_MAP: Record<string, number> = {
    '#competencia': STATE_CIVIL_STEP.competence,
    '#dados-principais': STATE_CIVIL_STEP.basic,
    '#cargo-em-comissao': STATE_CIVIL_STEP.basic,
    '#adicional-qualificacao': STATE_CIVIL_STEP.qualification,
    '#auxilios': STATE_CIVIL_STEP.benefits,
    '#tempo-servico': STATE_CIVIL_STEP.personalAdvantages,
    '#decimos': STATE_CIVIL_STEP.personalAdvantages,
    '#representacao-incorporada': STATE_CIVIL_STEP.personalAdvantages,
    '#retej': STATE_CIVIL_STEP.specialCompensation,
    '#gratificacoes': STATE_CIVIL_STEP.specialCompensation,
    '#insalubridade': STATE_CIVIL_STEP.specialCompensation,
    '#licenca-premio': STATE_CIVIL_STEP.specialCompensation,
    '#pensao-alimenticia': STATE_CIVIL_STEP.discounts,
    '#abate-teto': STATE_CIVIL_STEP.discounts,
    '#previdencia': STATE_CIVIL_STEP.pension,
    '#iamspe': STATE_CIVIL_STEP.pension,
    '#abono-permanencia': STATE_CIVIL_STEP.pension,
    '#dependentes-ir': STATE_CIVIL_STEP.incomeTax,
    '#substituicao': STATE_CIVIL_STEP.credits,
    '#diligencias': STATE_CIVIL_STEP.credits,
    '#decimo-terceiro': STATE_CIVIL_STEP.credits,
    '#ferias': STATE_CIVIL_STEP.credits,
    '#observacoes': STATE_CIVIL_STEP.notes,
    '#resultado': STATE_CIVIL_STEP.result,
    '#detalhamento': STATE_CIVIL_STEP.result,
};

/** Onde cada pergunta em aberto é respondida. */
export const STATE_CIVIL_ANSWER_TARGET: Record<StateCivilAnswerId, { step: number; elementId: string }> = {
    cargo: { step: STATE_CIVIL_STEP.basic, elementId: 'dados-principais' },
    comissao: { step: STATE_CIVIL_STEP.basic, elementId: 'cargo-em-comissao' },
    previdencia: { step: STATE_CIVIL_STEP.pension, elementId: 'previdencia' },
    iamspe: { step: STATE_CIVIL_STEP.pension, elementId: 'iamspe' },
    idades: { step: STATE_CIVIL_STEP.pension, elementId: 'iamspe' },
    aq: { step: STATE_CIVIL_STEP.qualification, elementId: 'adicional-qualificacao' },
    tempo: { step: STATE_CIVIL_STEP.personalAdvantages, elementId: 'tempo-servico' },
    decimos: { step: STATE_CIVIL_STEP.personalAdvantages, elementId: 'decimos' },
    insalubridade: { step: STATE_CIVIL_STEP.specialCompensation, elementId: 'insalubridade' },
    substituicao: { step: STATE_CIVIL_STEP.credits, elementId: 'substituicao' },
    decimo_terceiro: { step: STATE_CIVIL_STEP.credits, elementId: 'decimo-terceiro' },
    ferias: { step: STATE_CIVIL_STEP.credits, elementId: 'ferias' },
    abono: { step: STATE_CIVIL_STEP.pension, elementId: 'abono-permanencia' },
    pecunia: { step: STATE_CIVIL_STEP.specialCompensation, elementId: 'licenca-premio' },
    pensao: { step: STATE_CIVIL_STEP.discounts, elementId: 'pensao-alimenticia' },
    diligencias: { step: STATE_CIVIL_STEP.credits, elementId: 'diligencias' },
    auxilios: { step: STATE_CIVIL_STEP.benefits, elementId: 'auxilios' },
};

/** Índice da busca do cabeçalho: etapas e cartões que já recebem dados. */
export function buildStateCivilSearchIndex(config: CourtConfig): SearchEntry[] {
    const positions = config.stateCivilPayroll?.positions?.versions.flatMap(version => version.positions) ?? [];
    return [
        ...STATE_CIVIL_SECTIONS.map(({ label }, step): SearchEntry => ({
            id: `step-${step}`, label, destination: { kind: 'step', step },
            aliases: step === STATE_CIVIL_STEP.result ? ['holerite', 'contracheque'] : [...(STATE_CIVIL_UPCOMING[step] ?? [])],
        })),
        searchElement(STATE_CIVIL_STEP.competence, 'competencia', 'Mês e ano da folha', ['mês', 'ano', 'referência']),
        searchElement(STATE_CIVIL_STEP.basic, 'dados-principais', 'Cargo, lotação e grau',
            ['situação', 'cargo em comissão', 'opção pelo cargo efetivo', 'gabinete', 'nível', 'padrão', 'Gratificação Judiciária', ...new Set(positions.map(position => position.label))]),
        searchElement(STATE_CIVIL_STEP.qualification, 'adicional-qualificacao', 'Adicional de Qualificação', ['AQ', 'título', 'graduação', 'especialização', 'mestrado', 'doutorado']),
        searchElement(STATE_CIVIL_STEP.benefits, 'auxilios', 'Auxílios',
            ['auxílio-alimentação', 'vale-refeição', 'auxílio-transporte', 'auxílio-saúde', 'auxílio creche-escola', 'filho com deficiência']),
        searchElement(STATE_CIVIL_STEP.personalAdvantages, 'tempo-servico', 'Quinquênios e sexta-parte', ['ATS', 'tempo de serviço', 'data de ingresso']),
        searchElement(STATE_CIVIL_STEP.personalAdvantages, 'decimos', 'Décimos incorporados', ['incorporação']),
        searchElement(STATE_CIVIL_STEP.personalAdvantages, 'representacao-incorporada', 'Representação incorporada', ['incorporação', '005.001']),
        searchElement(STATE_CIVIL_STEP.specialCompensation, 'gratificacoes', 'Gratificações por atividade',
            ['GDAC', 'Pesquisador', 'Estenotipista', 'representação', 'eproc']),
        searchElement(STATE_CIVIL_STEP.specialCompensation, 'insalubridade', 'Insalubridade', ['adicional de insalubridade']),
        searchElement(STATE_CIVIL_STEP.specialCompensation, 'retej', 'RETEJ', ['regime especial', 'trabalho externo']),
        searchElement(STATE_CIVIL_STEP.pension, 'previdencia', 'Previdência', ['SPPREV', 'INSS', 'SP-PREVCOM', 'previdência complementar', 'teto do INSS']),
        searchElement(STATE_CIVIL_STEP.pension, 'iamspe', 'IAMSPE', ['assistência médica', 'plano de saúde', 'beneficiários', 'agregados']),
        searchElement(STATE_CIVIL_STEP.pension, 'abono-permanencia', 'Abono de permanência', ['aposentadoria', 'abono']),
        searchElement(STATE_CIVIL_STEP.incomeTax, 'dependentes-ir', 'Dependentes para IR', ['dependentes', 'dedução por dependente', 'IRRF']),
        searchElement(STATE_CIVIL_STEP.credits, 'substituicao', 'Substituição', ['substituto', 'cargo vago', 'diferença por dia']),
        searchElement(STATE_CIVIL_STEP.credits, 'diligencias', 'Diligências do Oficial de Justiça', ['mandados', 'ressarcimento', 'GRD', 'UFESP', 'cotas']),
        searchElement(STATE_CIVIL_STEP.credits, 'decimo-terceiro', '13º salário', ['gratificação natalina', 'antecipação', 'décimo terceiro', 'avos']),
        searchElement(STATE_CIVIL_STEP.credits, 'ferias', 'Terço de férias', ['1/3 de férias', 'terço constitucional', 'períodos de férias']),
        searchElement(STATE_CIVIL_STEP.specialCompensation, 'licenca-premio', 'Licença-prêmio e férias em dinheiro', ['pecúnia', 'conversão em pecúnia', 'indenização de férias']),
        searchElement(STATE_CIVIL_STEP.discounts, 'pensao-alimenticia', 'Pensão alimentícia', ['alimentos', 'decisão judicial']),
        searchElement(STATE_CIVIL_STEP.discounts, 'abate-teto', 'Abate-teto constitucional', ['teto', 'subteto', 'limite da remuneração', 'corte']),
    ];
}

/** Marcadores do menu: competência escolhida e etapas com pergunta em aberto. */
export function stateCivilStepBadges(
    state: Pick<CalculatorState, 'mesRef' | 'anoRef'>,
    missing: StateCivilAnswerId[],
): Partial<Record<number, CalculatorStepBadge>> {
    const competence = formatCompetenceTag(state.mesRef, state.anoRef);
    const open = new Set(missing.map(id => STATE_CIVIL_ANSWER_TARGET[id].step));
    return {
        ...(competence && { [STATE_CIVIL_STEP.competence]: { label: competence, tone: 'info', ariaLabel: `Competência ${competence}` } }),
        ...Object.fromEntries([...open].map(step => [step, { label: '!', tone: 'warning', ariaLabel: 'Falta responder' }])),
    };
}
