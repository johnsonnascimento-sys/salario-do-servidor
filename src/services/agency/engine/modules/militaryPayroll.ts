import type { CourtConfig } from '../../../../types';
import type { MilitaryManualRubricMemory, MilitaryPayrollMemory, MilitaryPayrollRules } from '../../../../types/militaryPayroll';
import { hasConfirmedMonthlyIncomeTaxTable } from '../../../config/monthlyIncomeTaxTable';
import { resolveMonth } from '../../../config/monthlyRule';
import type { ICalculationResult } from '../../types';
import { buildIncomeTaxCalculationMemory, calculateCareerIncomeTax } from '../payrollIncomeTax';
import type { IAgencyCalculationParams } from '../types';
import { calculateMilitaryCeiling } from './militaryCeiling';
import { calculateMilitaryExtraDuty } from './militaryExtraDuty';
import { calculateMilitaryExtraPay, requireRule } from './militaryExtraPay';
import { getPeriodData, resolveSecondaryGratificationForParams } from './baseCalculations';

const toCents = (value: number) => Math.round((value + Number.EPSILON) * 100);

/** Entradas que esta folha ainda não calcula: recusadas em vez de ignoradas. */
function assertSupported(params: IAgencyCalculationParams) {
    const unsupported = [
        params.rubricasExtras?.some(row => Number(row.valor) > 0) && 'rubricas manuais',
        params.tipoCalculo && params.tipoCalculo !== 'comum' && 'campos federais de 13º',
        (params.manualFerias || params.ferias1_3 > 0) && 'campos federais de férias',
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

function calculateProLabore(params: IAgencyCalculationParams, rules: MilitaryPayrollRules, salary: number) {
    if (!params.militaryFunction) return undefined;
    const config = rules.pro_labore;
    if (!config || !config.cargos.includes(params.cargo)) throw new Error('Esta função não se aplica ao posto ou graduação informado.');
    const rule = requireRule(config.versions, params.competencia ?? '', config.label);
    const selected = rule.functions.find(item => item.code === params.militaryFunction);
    if (!selected) throw new Error(`${config.label}: função não cadastrada.`);
    return { label: config.label, functionLabel: selected.label, rate: selected.rate,
        amount: toCents(salary * selected.rate) / 100, source: rule.source };
}

/** Quinquênios sobre padrão, gratificações e pro labore; sexta-parte sobre essas parcelas e os quinquênios. */
function calculateServiceTime(params: IAgencyCalculationParams, rules: MilitaryPayrollRules, baseCents: number, hazardCents: number) {
    const periods = Math.floor(params.militaryServicePeriods ?? 0);
    if (periods <= 0) return undefined;
    const config = rules.service_time;
    if (!config || periods > config.max_input_periods) throw new Error('Quantidade de quinquênios não disponível.');
    const rule = requireRule(config.versions, params.competencia ?? '', config.label);
    const hazardInBase = hazardCents > 0 && (params.militaryServiceOnHazard ?? config.hazard_in_base_default);
    const quinquenniumBase = baseCents + (hazardInBase ? hazardCents : 0);
    const amountCents = toCents(quinquenniumBase / 100 * rule.period_rate * periods);
    const sixth = periods >= rule.sixth_min_periods;
    const hazardInSixth = sixth && hazardCents > 0 && rule.sixth_includes_hazard;
    const sixthBase = sixth ? baseCents + amountCents + (hazardInSixth ? hazardCents : 0) : 0;
    return {
        label: config.label, periods, rate: rule.period_rate, base: quinquenniumBase / 100, amount: amountCents / 100, hazardInBase,
        sixthLabel: config.sixth_label, sixthBase: sixthBase / 100,
        sixthAmount: Math.round(sixthBase / rule.sixth_divisor) / 100, hazardInSixth, source: rule.source,
    };
}

/** Folha mensal de militar estadual: padrão, gratificação secundária, pro labore, tempo de serviço, insalubridade, previdência, assistência médica e IRRF. */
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
    const proLabore = calculateProLabore(params, rules, salary);
    const proLaboreCents = toCents(proLabore?.amount ?? 0);
    const fixedCents = toCents(salary) + toCents(gratification.amount) + proLaboreCents;
    const serviceTime = calculateServiceTime(params, rules, fixedCents, hazardCents);
    const grossCents = fixedCents + hazardCents + toCents(serviceTime?.amount ?? 0) + toCents(serviceTime?.sixthAmount ?? 0);
    const gross = grossCents / 100;

    const ceiling = calculateMilitaryCeiling(config, competence, {
        vencimento: salary, gaj: gratification.amount, proLabore: proLabore?.amount ?? 0, insalubridade: hazardCents / 100,
        quinquenios: serviceTime?.amount ?? 0, sextaParte: serviceTime?.sixthAmount ?? 0,
    });
    const abateCents = toCents(ceiling?.amount ?? 0);
    // Rubricas avulsas militares: créditos somam ao bruto e entram apenas nas bases marcadas; descontos não deduzem tributos.
    let manualCreditCents = 0;
    let manualDebitCents = 0;
    let manualPensionCents = 0;
    let manualMedicalCents = 0;
    let manualIrCents = 0;
    const manualRubricsMemory: MilitaryManualRubricMemory[] = [];
    for (const entry of params.militaryManualRubrics ?? []) {
        const value = Number(entry.valor);
        if (!Number.isFinite(value) || value <= 0) continue;
        const amountCents = toCents(value);
        const label = entry.descricao.trim() || (entry.tipo === 'C' ? 'Crédito avulso' : 'Desconto avulso');
        const isCredit = entry.tipo === 'C';
        if (isCredit) {
            manualCreditCents += amountCents;
            if (entry.incidePrevidencia) manualPensionCents += amountCents;
            if (entry.incideAssistenciaMedica) manualMedicalCents += amountCents;
            if (entry.incideIR) manualIrCents += amountCents;
        } else {
            manualDebitCents += amountCents;
        }
        manualRubricsMemory.push({
            id: entry.id,
            tipo: entry.tipo,
            label,
            amount: amountCents / 100,
            incideIR: isCredit && Boolean(entry.incideIR),
            incidePrevidencia: isCredit && Boolean(entry.incidePrevidencia),
            incideAssistenciaMedica: isCredit && Boolean(entry.incideAssistenciaMedica),
        });
    }
    // Previdência, assistência médica e IRRF incidem sobre o que sobra depois do abate (STF, Tema 639).
    const taxableCents = grossCents - abateCents;
    const pensionBase = (taxableCents + manualPensionCents) / 100;
    const medicalBase = medicalOn ? (taxableCents + manualMedicalCents) / 100 : 0;
    const irBase = (taxableCents + manualIrCents) / 100;
    const pensionCents = toCents(pensionBase * pensionRule.rate);
    const medicalCents = medicalOn ? toCents(medicalBase * medicalRule.rate) : 0;
    const dependents = Math.max(0, params.dependents || 0) * (config.values?.deducao_dep || 0);
    const tax = calculateCareerIncomeTax(params, irBase, pensionCents / 100 + dependents);
    const taxCents = toCents(tax.amount);
    const otherCents = toCents(Math.max(0, params.discounts || 0)) + toCents(Math.max(0, params.otherDeductions || 0)) + manualDebitCents;
    const extra = calculateMilitaryExtraPay(params, rules, {
        grossCents: taxableCents, fullCents: grossCents, hazardCents, proLaboreCents,
        pensionRate: pensionRule.rate, pensionSource: pensionRule.source, dependents,
    });
    const extraCredit = (extra?.lines ?? []).reduce((total, line) => total + toCents(line.credit ?? 0), 0);
    const extraDebit = (extra?.lines ?? []).reduce((total, line) => total + toCents(line.debit ?? 0), 0);
    const duty = calculateMilitaryExtraDuty(params, rules);
    const debitCents = abateCents + pensionCents + medicalCents + taxCents + otherCents + extraDebit;
    const dutyCents = (duty?.lines ?? []).reduce((total, line) => total + toCents(line.credit), 0);
    const benefitCents = (duty?.lines ?? []).reduce((total, line) => total + (line.benefit ? toCents(line.credit) : 0), 0);
    const creditCents = grossCents + manualCreditCents + extraCredit + dutyCents;

    const memory: MilitaryPayrollMemory = {
        competence,
        hazardPay: { label: rules.hazard_pay.label, amount: hazardCents / 100, source: hazardRule.source },
        pension: { label: rules.pension.label, base: pensionBase, rate: pensionRule.rate, amount: pensionCents / 100, source: pensionRule.source },
        medicalAssistance: { label: rules.medical_assistance.label, base: medicalBase, rate: medicalRule.rate,
            amount: medicalCents / 100, source: medicalRule.source },
        proLabore,
        serviceTime,
        extra,
        duty,
        ceiling,
        ...(manualRubricsMemory.length ? { manualRubrics: manualRubricsMemory } : {}),
    };

    return {
        netSalary: (creditCents - debitCents) / 100,
        totalGross: creditCents / 100,
        totalDeductions: debitCents / 100,
        totalBenefits: benefitCents / 100,
        incomeTaxMemory: {
            mensal: buildIncomeTaxCalculationMemory('mensal', irBase,
                { pss: pensionCents / 100, dependentes: dependents, total: pensionCents / 100 + dependents }, tax),
            ...(extra?.incomeTax && params.militaryPayMode === 'natalina_2' ? { thirteenth: extra.incomeTax } : {}),
            ...(extra?.incomeTax && params.militaryPayMode === 'ferias' ? { vacation: extra.incomeTax } : {}),
        },
        breakdown: {
            vencimento: salary,
            gaj: gratification.amount,
            remunerationModel: { type: gratification.model.type, baseLabel: gratification.model.baseLabel,
                gratificationLabel: gratification.model.gratificationLabel },
            base: gross,
            insalubridade: hazardCents / 100,
            proLabore: proLabore?.amount ?? 0,
            quinquenios: serviceTime?.amount ?? 0,
            sextaParte: serviceTime?.sixthAmount ?? 0,
            abateTeto: abateCents / 100,
            pss: pensionCents / 100,
            cbpm: medicalCents / 100,
            irrf: taxCents / 100,
            militaryPayrollMemory: memory,
        },
    };
}
