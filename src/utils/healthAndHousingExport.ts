import type { CalculatorState } from '../types';
import type { HealthPlanMemory } from '../types/healthPlan';
import { formatCurrency } from './calculations';

const healthPlanRoleLabel = (role: string, hasTier?: boolean) =>
  role === 'titular'
    ? 'Titular'
    : role === 'dependente'
      ? hasTier ? 'Dependente direto' : 'Dependente'
      : role === 'indireto'
        ? 'Dependente indireto'
        : 'Beneficiário especial';

export const buildHealthPlanDetails = (
  memory?: HealthPlanMemory,
): Array<{ label: string; value: number; type: 'D' }> => {
  if (!memory || memory.status !== 'ready' || memory.payrollDiscount <= 0) return [];

  const details: Array<{ label: string; value: number; type: 'D' }> = [];

  for (const item of memory.items ?? []) {
    if (item.subtotal <= 0) continue;
    const roleLabel = healthPlanRoleLabel(item.role, Boolean(item.tierLabel));
    const tierPart = item.tierLabel ? ` · ${item.tierLabel}` : '';
    const qtyPart = item.quantity > 1 ? ` · ${item.quantity}x` : '';
    details.push({
      label: `${roleLabel}${tierPart} (${item.label} anos${qtyPart})`,
      value: item.subtotal,
      type: 'D',
    });
  }

  if (details.length === 0) {
    if (memory.titularAmount > 0) details.push({ label: 'Titular', value: memory.titularAmount, type: 'D' });
    if (memory.dependentsAmount > 0) details.push({ label: 'Dependentes', value: memory.dependentsAmount, type: 'D' });
    if ((memory.indirectDependentsAmount ?? 0) > 0) {
      details.push({ label: 'Dependentes indiretos', value: memory.indirectDependentsAmount!, type: 'D' });
    }
    if (memory.specialAmount > 0) details.push({ label: 'Beneficiários especiais', value: memory.specialAmount, type: 'D' });
  }

  if (memory.guarantorFundAmount > 0) {
    const fundLabel = memory.guarantorFundLabel || 'Fundo Garantidor de Cobertura';
    const countSuffix = (memory.guarantorFundBeneficiariesCount ?? 0) > 1
      ? ` (${memory.guarantorFundBeneficiariesCount} benef.)`
      : '';
    details.push({
      label: `${fundLabel}${countSuffix}`,
      value: memory.guarantorFundAmount,
      type: 'D',
    });
  }

  const coparticipationInPayroll = Math.max(
    0,
    Math.round((memory.coparticipationAmount - memory.excessOverCap) * 100) / 100,
  );
  if (coparticipationInPayroll > 0) {
    const copartLabel = memory.capApplied && memory.excessOverCap > 0
      ? `Coparticipação em folha (teto aplicado; saldo remanescente: ${formatCurrency(memory.excessOverCap)})`
      : 'Coparticipação em folha';
    details.push({
      label: copartLabel,
      value: coparticipationInPayroll,
      type: 'D',
    });
  }

  return details;
};

export const healthPlanAuditRows = (state: CalculatorState): string[][] => {
  const memory = state.healthPlanMemory;
  if (!memory || memory.status !== 'ready') return [];
  if (memory.payrollDiscount <= 0 && memory.totalGrossCharges <= 0) return [];
  const fundLabel = memory.guarantorFundLabel || 'Fundo Garantidor de Cobertura';
  return [
    ['Programa / Plano', memory.planName],
    ['Competência de referência', memory.competence.split('-').reverse().join('/')],
    ...(memory.holderGroupLabel ? [['Grupo de contribuição', memory.holderGroupLabel]] : []),
    ...memory.items.map((item) => [
      `${healthPlanRoleLabel(item.role, true)}${item.tierLabel ? ` · ${item.tierLabel}` : ''} (${item.label})`,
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
