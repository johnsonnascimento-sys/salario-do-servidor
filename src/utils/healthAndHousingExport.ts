import type { CalculatorState } from '../types';
import { formatCurrency } from './calculations';

export const healthPlanAuditRows = (state: CalculatorState): string[][] => {
  const memory = state.healthPlanMemory;
  if (!memory || memory.status !== 'ready') return [];
  if (memory.payrollDiscount <= 0 && memory.totalGrossCharges <= 0) return [];
  const roleLabel = (role: string) =>
    role === 'titular'
      ? 'Titular'
      : role === 'dependente'
        ? 'Dependente direto'
        : role === 'indireto'
          ? 'Dependente indireto'
          : 'Beneficiário especial';
  const fundLabel = memory.guarantorFundLabel || 'Fundo Garantidor de Cobertura';
  return [
    ['Programa / Plano', memory.planName],
    ['Competência de referência', memory.competence.split('-').reverse().join('/')],
    ...(memory.holderGroupLabel ? [['Grupo de contribuição', memory.holderGroupLabel]] : []),
    ...memory.items.map((item) => [
      `${roleLabel(item.role)}${item.tierLabel ? ` · ${item.tierLabel}` : ''} (${item.label})`,
      `${item.quantity} × ${formatCurrency(item.unitAmount)} = ${formatCurrency(item.subtotal)}`,
    ]),
    ...(memory.guarantorFundAmount > 0 ? [[fundLabel, formatCurrency(memory.guarantorFundAmount)]] : []),
    ...(memory.coparticipationAmount > 0 ? [['Coparticipação no mês', formatCurrency(memory.coparticipationAmount)]] : []),
    ['Total bruto de encargos do plano', formatCurrency(memory.totalGrossCharges)],
    ...(memory.monthlyPayrollCapLabel ? [
      [
        `Remuneração líquida de referência (${memory.netBaseSource === 'manual' ? 'informada manualmente' : 'apurada pela folha'})`,
        formatCurrency(memory.referenceSalaryAmount),
      ],
      [`Teto mensal da coparticipação (${memory.monthlyPayrollCapLabel})`, formatCurrency(memory.monthlyPayrollCap)],
      ['Teto aplicado na folha', memory.capApplied ? 'Sim' : 'Não'],
    ] : []),
    ...(memory.excessOverCap > 0 ? [['Saldo de coparticipação para os meses seguintes', formatCurrency(memory.excessOverCap)]] : []),
    ['Desconto efetivo em folha', formatCurrency(memory.payrollDiscount)],
    ['Fonte normativa', memory.ruleSource],
    ...memory.warnings.map((warning) => ['Observação', warning]),
  ];
};

export const housingAllowanceAuditRows = (state: CalculatorState): string[][] => {
  const memory = state.housingAllowanceMemory;
  if (!memory || memory.status !== 'ready') return [];
  if (memory.amount <= 0 && memory.confirmedExpense <= 0) return [];
  return [
    ['Competência de referência', memory.competence.split('-').reverse().join('/')],
    ['Modalidade', memory.modalidade === 'hibrido' ? 'Regime híbrido (Anexo I)' : 'Regime presencial integral'],
    ['Cargo em comissão de referência', memory.cargoCode ? memory.cargoCode.toUpperCase() : 'Não informado'],
    ['Valor integral do cargo (100%)', formatCurrency(memory.cargoIntegralAmount)],
    [`Teto mensal integral (${Math.round(memory.rateOnCommissionCargo * 100)}%)`, formatCurrency(memory.fullMonthlyCap)],
    ...(memory.modalidade === 'hibrido'
      ? [
          ['Frequência presencial / Dias úteis', `${memory.presencialDays} / ${memory.businessDays}`],
          ['Teto proporcional híbrido', formatCurrency(memory.effectiveMonthlyCap)],
        ]
      : []),
    ['Despesa comprovada (aluguel / NF hospedagem)', formatCurrency(memory.confirmedExpense)],
    ...(memory.excessExpenseOverCap > 0 ? [['Despesa acima do teto', formatCurrency(memory.excessExpenseOverCap)]] : []),
    ['Valor apurado a receber', formatCurrency(memory.amount)],
    ['Incidências', 'Isento de IR, sem PSS/INSS, sem Funpresp e fora do teto remuneratório'],
    ['Fonte normativa', memory.ruleSource],
    ...memory.warnings.map((warning) => ['Observação', warning]),
  ];
};
