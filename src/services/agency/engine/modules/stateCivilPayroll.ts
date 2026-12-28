import type {
    StateCivilDiscountId, StateCivilMonthlyBase, StateCivilPayrollInput, StateCivilPayrollMemory, StateCivilPayrollRules,
} from '../../../../types/stateCivilPayroll';
import { validCompetence } from '../../../config/monthlyRule';
import type { ICalculationResult } from '../../types';
import { centsToCurrency, roundHalfUpToCents, sumClosedCents } from '../decimalPrecision';
import type { IAgencyCalculationParams } from '../types';
import { describeStateCivilAlimony, resolveStateCivilAlimony } from './stateCivilAlimony';
import { calculateStateCivilBenefits } from './stateCivilBenefits';
import { cutStateCivilMonth, describeStateCivilCeiling } from './stateCivilCeilingParcels';
import { calculateStateCivilDiscounts, stateCivilMonthBases, stateCivilTablesUsed } from './stateCivilDiscounts';
import { calculateStateCivilEarnings } from './stateCivilEarnings';
import { calculateStateCivilLeaveCash } from './stateCivilLeaveCash';
import { collectStateCivilPendencies } from './stateCivilPendencies';
import { calculateStateCivilThirteenth } from './stateCivilThirteenth';
import { calculateStateCivilVacation } from './stateCivilVacation';
import { calculateStateCivilWarrantReimbursement } from './stateCivilWarrantReimbursement';

/** Entradas que esta folha ainda não calcula: recusadas em vez de ignoradas. */
function assertSupported(params: IAgencyCalculationParams, input: StateCivilPayrollInput) {
    const unsupported = [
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

/** Folha mensal de servidor civil estadual, com pendências, e os eventos pagos junto com ela. */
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

    // Os auxílios são créditos isentos: entram no fim e não passam por adicionais nem por bases.
    const benefits = calculateStateCivilBenefits(input.benefits, rules, competence);
    const earn = (pensionCutCents?: number) => calculateStateCivilEarnings(input, rules, positions, config, competence, pensionCutCents);
    const uncut = earn();
    // Desligado, o abate-teto não existe para a conta: só a conferência do fim o mostra.
    const ceilingCut = cutStateCivilMonth(config, competence, [...uncut.parcels, ...benefits], input);
    // O abono acompanha a SPPREV depois do abate.
    const earnings = ceilingCut && ceilingCut.bases.spprev > 0 ? earn(ceilingCut.bases.spprev) : uncut;
    const { position, commissionPosition } = earnings;
    const parcels = [...earnings.parcels, ...benefits];
    const grossCents = sumClosedCents(parcels.map(parcel => roundHalfUpToCents(parcel.amount)));
    const alimony = resolveStateCivilAlimony(input.alimony, rules, competence);
    const { totalCents, incomeTaxMemory, alimonyComposition, pendencies: discountPendencies, ...detail } =
        calculateStateCivilDiscounts(params, config, rules, input, competence, parcels, alimony, ceilingCut);
    const gross = centsToCurrency(grossCents);
    const netBases: StateCivilMonthlyBase[] = [
        ...(input.situation === 'so_comissao' ? [] : ['spprev' as const]),
        ...(input.health?.contributes ? ['iamspe' as const] : []),
        'irrf',
    ];
    // Os eventos leem as parcelas do mês, mas não entram no bruto, nas bases nem nos descontos dele.
    const context = { params, config, rules, positions, input, competence, parcels, alimony, ceilingCut };
    const thirteenth = calculateStateCivilThirteenth(context);
    const vacation = calculateStateCivilVacation(context);
    const events = [thirteenth, vacation, ...calculateStateCivilLeaveCash(context)].filter(item => item !== undefined);
    const pension = alimony && input.alimony && describeStateCivilAlimony(
        alimony, input.alimony, rules, alimonyComposition, events.flatMap(item => item.alimonyRow ?? []));
    // As diligências são ressarcimento: ficam em quadro próprio, fora do bruto, das bases e do líquido.
    const warrants = calculateStateCivilWarrantReimbursement(input, rules, competence);
    const ceiling = describeStateCivilCeiling({
        config, competence, input, parcels, baseCents: stateCivilMonthBases(parcels, input), events, warrants: warrants?.memory, cut: ceilingCut,
    });
    const pendencies = [
        ...earnings.notices,
        ...events.flatMap(item => item.notices),
        ...(pension?.notices ?? []),
        ...(warrants?.notices ?? []),
        ...ceiling.notices,
        ...collectStateCivilPendencies(rules, parcels, netBases,
            [...earnings.pendencies, ...discountPendencies, ...events.flatMap(item => item.pendencies), ...(pension?.pendencies ?? []), ...(warrants?.pendencies ?? []), ...ceiling.pendencies], earnings.addonBases),
    ];
    const allGrossCents = sumClosedCents([grossCents, ...events.map(item => item.grossCents)]);
    const allDiscountCents = sumClosedCents([totalCents, ...events.map(item => item.discountCents)]);
    const amountOf = (id: StateCivilDiscountId) => detail.discounts.find(item => item.id === id)?.amount ?? 0;

    const memory: StateCivilPayrollMemory = {
        competence,
        situation: input.situation,
        position: { id: position.id, label: position.label, reference: position.reference, step: input.step, workplace: input.workplace },
        ...(commissionPosition && input.commission && { commission: {
            id: commissionPosition.id, label: commissionPosition.label, reference: commissionPosition.reference,
            step: input.commission.step, workplace: input.commission.workplace, keepsOwnPay: input.commission.keepsOwnPay === true,
        } }),
        parcels,
        ...(earnings.qualification && { qualification: earnings.qualification }),
        ...(earnings.serviceTime && { serviceTime: earnings.serviceTime }),
        gross,
        ...detail,
        ...(events.length > 0 && { events: events.map(item => item.event) }),
        ...(pension && { alimony: pension.memory }),
        ...(warrants && { warrants: warrants.memory }),
        ...(ceiling.memory && { ceiling: ceiling.memory }),
        pendencies,
        definitive: !pendencies.some(item => item.affectsNet),
    };
    return {
        netSalary: centsToCurrency(allGrossCents - allDiscountCents),
        totalGross: centsToCurrency(allGrossCents),
        totalDeductions: centsToCurrency(allDiscountCents),
        totalBenefits: 0,
        incomeTaxMemory: {
            mensal: incomeTaxMemory,
            ...(thirteenth?.incomeTaxMemory && { thirteenth: thirteenth.incomeTaxMemory }),
            ...(vacation?.incomeTaxMemory && { vacation: vacation.incomeTaxMemory }),
        },
        breakdown: {
            vencimento: parcels.find(parcel => parcel.id === 'padrao')?.amount ?? 0,
            base: gross,
            pss: amountOf('spprev'),
            inss: amountOf('inss'),
            irrf: amountOf('irrf'),
            stateCivilPayrollMemory: memory,
            tablesUsed: stateCivilTablesUsed(config, rules, input, competence),
        },
    };
}
