import { Award, Calendar, Coins, FileText, HandCoins, MinusCircle, PlusCircle, ReceiptText, Shield, StickyNote, UserRound, Briefcase } from 'lucide-react';
import type { LucideIcon } from 'lucide-react';

export type CalculatorSectionGroupId = 'base' | 'career' | 'taxes' | 'closing';

export interface CalculatorSectionGroup {
    id: CalculatorSectionGroupId;
    label: string;
    steps: readonly number[];
}

export interface CalculatorSection {
    label: string;
    Icon: LucideIcon;
    groupId: CalculatorSectionGroupId;
    description: string;
    descriptionMpu?: string;
    hint?: string;
    optional?: boolean;
    descriptionWithTransportIndemnity?: string;
}

const eventCreditsDescription = 'Em Adicionar crédito, você encontra horas extras, substituição de função, férias, 13º salário';

export const CALCULATOR_STEP = {
    competence: 0,
    basic: 1,
    qualification: 2,
    personalAdvantages: 3,
    benefits: 4,
    specialCompensation: 5,
    pension: 6,
    incomeTax: 7,
    credits: 8,
    discounts: 9,
    notes: 10,
    result: 11
} as const;

export const CALCULATOR_SECTION_GROUPS: readonly CalculatorSectionGroup[] = [
    {
        id: 'base',
        label: 'Base da folha',
        steps: [CALCULATOR_STEP.competence, CALCULATOR_STEP.basic],
    },
    {
        id: 'career',
        label: 'Parcelas e carreira',
        steps: [
            CALCULATOR_STEP.qualification,
            CALCULATOR_STEP.personalAdvantages,
            CALCULATOR_STEP.benefits,
            CALCULATOR_STEP.specialCompensation,
        ],
    },
    {
        id: 'taxes',
        label: 'Previdência e tributos',
        steps: [CALCULATOR_STEP.pension, CALCULATOR_STEP.incomeTax],
    },
    {
        id: 'closing',
        label: 'Lançamentos e fechamento',
        steps: [
            CALCULATOR_STEP.credits,
            CALCULATOR_STEP.discounts,
            CALCULATOR_STEP.notes,
            CALCULATOR_STEP.result,
        ],
    },
] as const;

export const CALCULATOR_SECTIONS: CalculatorSection[] = [
    {
        label: 'Competência',
        Icon: Calendar,
        groupId: 'base',
        description: 'Escolha o mês e o ano da folha que deseja simular.',
    },
    {
        label: 'Dados básicos',
        Icon: UserRound,
        groupId: 'base',
        description: 'Informe seu cargo, classe, padrão, função e regime previdenciário.',
    },
    {
        label: 'Adicional de Qualificação (AQ)',
        optional: true,
        Icon: Award,
        groupId: 'career',
        description: 'Informe títulos e horas de cursos que seu órgão reconheceu para este mês.',
    },
    {
        label: 'Vantagens pessoais',
        optional: true,
        Icon: Coins,
        groupId: 'career',
        description: 'Confira as vantagens da sua folha, como quintos e adicional por tempo de serviço.',
    },
    {
        label: 'Benefícios',
        optional: true,
        Icon: HandCoins,
        groupId: 'career',
        description: 'Preencha os auxílios que se aplicam a esta competência.',
    },
    {
        label: 'Gratificações e licenças específicas',
        optional: true,
        Icon: Briefcase,
        groupId: 'career',
        description: 'Inclua as gratificações e licenças que aparecem na sua folha.',
        descriptionMpu: 'Inclua a gratificação de segurança, perícia ou projeto se você a recebe.',
    },
    {
        label: 'Previdência e abono',
        Icon: Shield,
        groupId: 'taxes',
        description: 'Confira o regime de previdência. Se for o seu caso, informe o abono de permanência e a previdência complementar (Funpresp).',
    },
    {
        label: 'Imposto de Renda',
        Icon: ReceiptText,
        groupId: 'taxes',
        description: 'Informe quantos dependentes são considerados para o Imposto de Renda. O resumo abaixo mostra a dedução e o cálculo mensal.',
    },
    {
        label: 'Créditos Eventuais',
        optional: true,
        Icon: PlusCircle,
        groupId: 'closing',
        hint: 'Horas extras, férias, 13º e mais',
        description: `${eventCreditsDescription} e diárias.`,
        descriptionWithTransportIndemnity: `${eventCreditsDescription}, diárias e indenização de transporte.`,
    },
    {
        label: 'Descontos',
        optional: true,
        Icon: MinusCircle,
        groupId: 'closing',
        description: 'Inclua os descontos que aparecem na sua folha.',
    },
    {
        label: 'Observações/Notas',
        optional: true,
        Icon: StickyNote,
        groupId: 'closing',
        description: 'Registre observações que deverão acompanhar a impressão da simulação.',
    },
    {
        label: 'Resultado',
        Icon: FileText,
        groupId: 'closing',
        description: 'Confira o valor líquido estimado e o detalhamento dos créditos e descontos da simulação.',
    },
];

export const CALCULATOR_SHORTCUT_HASHES = {
    overtime: '#horas-extras',
    vacation: '#ferias',
    thirteenth: '#decimo-terceiro',
    commissionFunction: '#funcao',
    qualification: '#qualificacao',
    substitution: '#substituicao',
    dailies: '#diarias',
    funpresp: '#funpresp',
} as const;

export const CALCULATOR_HASH_STEP_MAP: Record<string, number> = {
    '#resultado': CALCULATOR_STEP.result,
    '#detalhamento': CALCULATOR_STEP.result,
    '#apuracao-ir-ea': CALCULATOR_STEP.result,
    '#memoria-ir-ea': CALCULATOR_STEP.result,
    '#funpresp-settings': CALCULATOR_STEP.pension,
    '#pension-retro-form': CALCULATOR_STEP.pension,
    '#dependentes-ir': CALCULATOR_STEP.incomeTax,
    '#verbas': CALCULATOR_STEP.credits,
    '#manual-rubricas-section': CALCULATOR_STEP.credits,
    '#descontos': CALCULATOR_STEP.discounts,
    '#observacoes': CALCULATOR_STEP.notes,
    '#remuneracao': CALCULATOR_STEP.basic,
    '#competencia': CALCULATOR_STEP.competence,
    [CALCULATOR_SHORTCUT_HASHES.overtime]: CALCULATOR_STEP.credits,
    [CALCULATOR_SHORTCUT_HASHES.vacation]: CALCULATOR_STEP.credits,
    [CALCULATOR_SHORTCUT_HASHES.thirteenth]: CALCULATOR_STEP.credits,
    [CALCULATOR_SHORTCUT_HASHES.commissionFunction]: CALCULATOR_STEP.basic,
    [CALCULATOR_SHORTCUT_HASHES.qualification]: CALCULATOR_STEP.qualification,
    [CALCULATOR_SHORTCUT_HASHES.substitution]: CALCULATOR_STEP.credits,
    [CALCULATOR_SHORTCUT_HASHES.dailies]: CALCULATOR_STEP.credits,
    [CALCULATOR_SHORTCUT_HASHES.funpresp]: CALCULATOR_STEP.pension,
};

export const getCalculatorSectionGroup = (step: number): CalculatorSectionGroup => {
    const section = CALCULATOR_SECTIONS[step];
    return (
        CALCULATOR_SECTION_GROUPS.find((group) => group.id === section?.groupId) ??
        CALCULATOR_SECTION_GROUPS[0]
    );
};
