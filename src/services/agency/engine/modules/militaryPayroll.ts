import type { CourtConfig } from '../../../../types';
import type { MilitaryPayrollMemory, MilitaryRuleVersion } from '../../../../types/militaryPayroll';
import { hasConfirmedMonthlyIncomeTaxTable } from '../../../config/monthlyIncomeTaxTable';
import { resolveMonth } from '../../../config/monthlyRule';
import type { ICalculationResult } from '../../types';
import { buildIncomeTaxCalculationMemory, calculateCareerIncomeTax } from '../payrollIncomeTax';
import type { IAgencyCalculationParams } from '../types';
import { getPeriodData, resolveSecondaryGratificationForParams } from './baseCalculations';

const toCents = (value: number) => Math.round((value + Number.EPSILON) * 100);

function requireRule<T extends MilitaryRuleVersion>(versions: T[] | undefined, competence: string, label: string): T {
    const rule = resolveMonth(versions, competence);
    if (!rule) throw new Error(`${label}: não há regra cadastrada para a competência ${competence || 'informada'}.`);
    return rule;
}

/** Entradas que esta folha ainda não calcula: recusadas em vez de ignoradas. */
function assertSupported(params: IAgencyCalculationParams) {
    const unsupported = [
        params.rubricasExtras?.some(row => Number(row.valor) > 0) && 'rubricas manuais',
        params.tipoCalculo && params.tipoCalculo !== 'comum' && '13º salário',
        (params.manualFerias || params.ferias1_3 > 0) && 'férias',
    ].filter(Boolean);
    if (unsupported.length) throw new Error(`Ainda não disponível para esta folha: ${unsupported.join(', ')}.`);
}

/** Tabela de padrões e tabela de IR vigentes na competência (AAAA-MM). */
export function resolveMilitaryReferences(config: CourtConfig, competence: string) {
    const periodo = [...(config.adjustment_schedule ?? [])]
        .filter(entry => entry.date && entry.date.slice(0, 7) <= competence)
        .sort((a, b) => String(a.date).localeCompare(String(b.date))).pop()?.period;
    const tabelaIR = Object.entries(config.historico_ir_metadata ?? {})
        .filter(([key]) => hasConfirmedMonthlyIncomeTaxTable(config, key, competence))
        .sort(([, a], [, b]) => a.validFrom.localeCompare(b.validFrom)).pop()?.[0];
    return { periodo, tabelaIR };
}

/** Folha mensal de militar estadual: padrão, gratificação secundária, insalubridade, previdência, assistência médica e IRRF. */
export function calculateMilitaryPayroll(params: IAgencyCalculationParams): ICalculationResult {
    const config = params.agencyConfig;
    const rules = config?.militaryPayroll;
    if (!config || !rules) throw new Error('military_payroll_rules é obrigatório para esta folha.');
    assertSupported(params);

    const competence = params.competencia ?? '';
    const hazardRule = requireRule(rules.hazard_pay.versions, competence, rules.hazard_pay.label);
    const pensionRule = requireRule(rules.pension.versions, competence, rules.pension.label);
    const medicalRule = requireRule(rules.medical_assistance.versions, competence, rules.medical_assistance.label);
    if (!hasConfirmedMonthlyIncomeTaxTable(config, params.tabelaIR, competence)) {
        throw new Error('Não foi possível confirmar a vigência da tabela de IR mensal. Confira o mês e o ano.');
    }

    const salary = getPeriodData(params.periodo, config).salario[params.cargo]?.[params.padrao];
    if (!salary || !Number.isFinite(salary)) throw new Error('Padrão não cadastrado para o posto ou graduação.');
    const gratification = resolveSecondaryGratificationForParams(params, salary, config);

    const hazardOn = params.militaryHazardPay ?? rules.hazard_pay.default_enabled;
    const medicalOn = params.militaryMedicalAssistance ?? rules.medical_assistance.default_enabled;
    const hazardCents = hazardOn ? toCents(hazardRule.amount) : 0;
    const grossCents = toCents(salary) + toCents(gratification.amount) + hazardCents;
    const gross = grossCents / 100;

    const pensionCents = toCents(gross * pensionRule.rate);
    const medicalCents = medicalOn ? toCents(gross * medicalRule.rate) : 0;
    const dependents = Math.max(0, params.dependents || 0) * (config.values?.deducao_dep || 0);
    const tax = calculateCareerIncomeTax(params, gross, pensionCents / 100 + dependents);
    const taxCents = toCents(tax.amount);
    const otherCents = toCents(Math.max(0, params.discounts || 0)) + toCents(Math.max(0, params.otherDeductions || 0));
    const debitCents = pensionCents + medicalCents + taxCents + otherCents;

    const memory: MilitaryPayrollMemory = {
        competence,
        hazardPay: { label: rules.hazard_pay.label, amount: hazardCents / 100, source: hazardRule.source },
        pension: { label: rules.pension.label, base: gross, rate: pensionRule.rate, amount: pensionCents / 100, source: pensionRule.source },
        medicalAssistance: { label: rules.medical_assistance.label, base: medicalOn ? gross : 0, rate: medicalRule.rate,
            amount: medicalCents / 100, source: medicalRule.source },
    };

    return {
        netSalary: (grossCents - debitCents) / 100,
        totalGross: gross,
        totalDeductions: debitCents / 100,
        totalBenefits: 0,
        incomeTaxMemory: {
            mensal: buildIncomeTaxCalculationMemory('mensal', gross,
                { pss: pensionCents / 100, dependentes: dependents, total: pensionCents / 100 + dependents }, tax),
        },
        breakdown: {
            vencimento: salary,
            gaj: gratification.amount,
            remunerationModel: { type: gratification.model.type, baseLabel: gratification.model.baseLabel,
                gratificationLabel: gratification.model.gratificationLabel },
            base: gross,
            insalubridade: hazardCents / 100,
            pss: pensionCents / 100,
            cbpm: medicalCents / 100,
            irrf: taxCents / 100,
            militaryPayrollMemory: memory,
        },
    };
}
