import { Briefcase, Calendar, Coins, FileText, HandCoins, MinusCircle, PlusCircle, ReceiptText, Shield, StickyNote, UserRound } from 'lucide-react';
import type { CalculatorSection } from './calculatorSections';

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
    { label: 'Observações/Notas', Icon: StickyNote, groupId: 'closing', description: 'Registre observações que aparecem junto do resultado.' },
    { label: 'Resultado', Icon: FileText, groupId: 'closing', description: 'Confira o valor líquido estimado e o detalhamento dos créditos e descontos.' },
];
