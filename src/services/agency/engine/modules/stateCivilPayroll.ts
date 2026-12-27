import type {
    StateCivilDiscountId, StateCivilMonthlyBase, StateCivilPayrollInput, StateCivilPayrollMemory, StateCivilPayrollRules,
} from '../../../../types/stateCivilPayroll';
import { validCompetence } from '../../../config/monthlyRule';
import type { ICalculationResult } from '../../types';
import { centsToCurrency } from '../decimalPrecision';
import type { IAgencyCalculationParams } from '../types';
import { calculateStateCivilDiscounts } from './stateCivilDiscounts';
import { calculateStateCivilFixedRemuneration } from './stateCivilFixedRemuneration';
import { collectStateCivilPendencies } from './stateCivilPendencies';

/** Entradas que esta folha ainda não calcula: recusadas em vez de ignoradas. */
function assertSupported(params: IAgencyCalculationParams, input: StateCivilPayrollInput) {
    const unsupported = [
        input.situation === 'efetivo_em_comissao' && 'cargo efetivo com cargo em comissão',
        (params.aqTituloPerc > 0 || params.aqTreinoPerc > 0) && 'adicional de qualificação',
        params.rubricasExtras?.some(row => Number(row.valor) > 0) && 'rubricas manuais',
        (params.discounts > 0 || Number(params.otherDeductions) > 0) && 'outros descontos',
        params.tipoCalculo && params.tipoCalculo !== 'comum' && '13º salário',
        (params.manualFerias || params.ferias1_3 > 0) && 'férias',
    ].filter(Boolean);
    if (unsupported.length) throw new Error(`Ainda não disponível para esta folha: ${unsupported.join(', ')}.`);
}

function requireCompetence(rules: StateCivilPayrollRules, competence: string) {
    if (!validCompetence(competence)) throw new Error('Informe a competência no formato AAAA-MM.');
    if (competence < rules.first_competence) {
        throw new Error(`Competência ${competence} não disponível: esta folha começa em ${rules.first_competence}.`);
    }
}

/** Folha mensal de servidor civil estadual: parcelas fixas, previdência, IAMSPE, IRRF e pendências. */
export function calculateStateCivilPayroll(params: IAgencyCalculationParams): ICalculationResult {
    const config = params.agencyConfig;
    const { rules, positions } = config?.stateCivilPayroll ?? {};
    if (!config || !rules) throw new Error('state_civil_payroll_rules é obrigatório para esta folha.');
    if (!positions) throw new Error('state_civil_positions é obrigatório para esta folha.');
    const input = params.stateCivil;
    if (!input) throw new Error('Informe a situação, o cargo, a lotação e o grau.');
    const competence = params.competencia ?? '';
    requireCompetence(rules, competence);
    assertSupported(params, input);

    const { position, parcels, grossCents } = calculateStateCivilFixedRemuneration(input, rules, positions, config, competence);
    const { totalCents, incomeTaxMemory, pendencies: discountPendencies, ...detail } =
        calculateStateCivilDiscounts(params, config, rules, input, competence, parcels);
    const gross = centsToCurrency(grossCents);
    const netBases: StateCivilMonthlyBase[] = [
        ...(input.situation === 'so_comissao' ? [] : ['spprev' as const]),
        ...(input.health?.contributes ? ['iamspe' as const] : []),
        'irrf',
    ];
    const pendencies = collectStateCivilPendencies(rules, parcels, netBases, discountPendencies);
    const amountOf = (id: StateCivilDiscountId) => detail.discounts.find(item => item.id === id)?.amount ?? 0;

    const memory: StateCivilPayrollMemory = {
        competence,
        situation: input.situation,
        position: { id: position.id, label: position.label, reference: position.reference, step: input.step, workplace: input.workplace },
        parcels,
        gross,
        ...detail,
        pendencies,
        definitive: !pendencies.some(item => item.affectsNet),
    };
    return {
        netSalary: centsToCurrency(grossCents - totalCents),
        totalGross: gross,
        totalDeductions: centsToCurrency(totalCents),
        totalBenefits: 0,
        incomeTaxMemory: { mensal: incomeTaxMemory },
        breakdown: {
            vencimento: parcels.find(parcel => parcel.id === 'padrao')?.amount ?? 0,
            base: gross,
            pss: amountOf('spprev'),
            inss: amountOf('inss'),
            irrf: amountOf('irrf'),
            stateCivilPayrollMemory: memory,
        },
    };
}
