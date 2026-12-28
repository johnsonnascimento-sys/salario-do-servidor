import { isDateWithinValidity } from '../../../config/validity';
/**
 * Calculos de Deducoes - JMU
 * 
 * Responsavel por calcular:
 * - PSS (Previdencia Social do Servidor)
 * - IRRF (Imposto de Renda Retido na Fonte)
 * - Funpresp (Fundacao de Previdencia Complementar)
 */

import type { AbateTetoMemory } from '../../../../types/constitutionalCeiling';
import { hasConfirmedMonthlyIncomeTaxTable } from '../../../config/monthlyIncomeTaxTable';
import { calculateOccupationalPayEntries, occupationalRraKey } from './occupationalPayCalculations';
import type { OccupationalPayMemory } from '../../../../types/occupationalPay';
import { calculateGecc } from './geccCalculations';
import { taxableAmount } from '../../../../utils/baseIncomeTax';
import type { GeccMemory } from '../../../../types/gecc';
import type { RubricaTaxDetail } from '../../../../types';
import { calculatePss } from '../../../../core/calculations/taxUtils';
import { allocateItemizedMonthlyIncomeTax, buildIncomeTaxCalculationMemory, calculateCareerIncomeTax } from '../payrollIncomeTax';
import { allocateIrEaCents, calculateIrEa, classifyIrEaSources } from './irEaCalculations';
import { IAgencyCalculationParams } from '../types';
import { getPayrollRules } from './configRules';
import { calculateMonthlyPensionContext } from './pensionContext';
import { calculateCommissionGas, type BaseComponents } from './baseCalculations';
import { calculateOvertime } from './overtimeCalculations';
import { calculateNightShift } from './nightShiftCalculations';
import { calculateSubstitution } from './substitutionCalculations';
import { calculateComplementaryPension, calculatePensionRetroactives, hasPensionCeiling, roundPension } from './pensionCalculations';
import { assertPensionRubricsReady, PensionCalculationPendingError } from './pensionPending';
import { validateMonthlyPensionRubrics } from './pensionCatalog';
import { calculateCommissionIncomeTax, calculateCommissionInss, emptyCommissionPensionMemory, resolveCommissionPay,
    resolveCommissionWithholding, type CommissionInssMemory } from './commissionCalculations';
import { requireAgencyConfig, calculateRubricasBaseAdjustments, getMarginalPssRate, buildDeductionEaSources, type DeductionsResult, type ResolvedDeductionCredits } from './deductionsSupport';
export type { DeductionsResult } from './deductionsSupport';

/**
 * Calcula Deducoes (PSS, IRRF, Funpresp)
 */
export async function calculateDeductions(
    grossValue: number, params: IAgencyCalculationParams, abateTeto?: AbateTetoMemory,
    inputOccupationalMemories = calculateOccupationalPayEntries(params),
    base?: BaseComponents, resolved?: ResolvedDeductionCredits,
): Promise<DeductionsResult> {
    const occupationalPending = inputOccupationalMemories.find(memory => memory.status === 'pending');
    if (occupationalPending?.status === 'pending') throw new Error(occupationalPending.reason);
    const occupationalPays = inputOccupationalMemories.filter((memory): memory is Extract<OccupationalPayMemory, { status: 'ready' }> => memory.status === 'ready');
    if (!params.commissionProfile) assertPensionRubricsReady(params);
    const config = requireAgencyConfig(params);
    const commission = params.commissionProfile ? resolveCommissionPay(params) : undefined;
    const payrollRules = getPayrollRules(config);
    const rubricasAdjustments = calculateRubricasBaseAdjustments(params.rubricasExtras);
    const pensionContext = commission ? undefined : await calculateMonthlyPensionContext(params, inputOccupationalMemories, base);
    const { vencimento: baseVencimento, gaj, aqTitulo: aqTituloVal, aqTreino: aqTreinoVal,
        fc: funcaoValor, gratificacao: gratVal } = pensionContext?.salaryComponents || {
            vencimento: 0, gaj: 0, aqTitulo: 0, aqTreino: 0,
            fc: commission!.funcaoValor, gratificacao: base?.gratEspecifica ?? calculateCommissionGas(params),
        };

    const overtime = resolved?.overtime ?? await calculateOvertime(params, base);
    const nightShift = resolved?.nightShift ?? await calculateNightShift(params, base);
    const substitution = resolved?.substitution ?? await calculateSubstitution(params);
    const gecc = resolved?.gecc ?? calculateGecc(params);
    if (gecc.status === 'pending') throw new Error(`GECC: ${gecc.reason}`);
    const eaSources = buildDeductionEaSources(params, occupationalPays, gecc, overtime, nightShift, substitution);
    const classifiedEa = classifyIrEaSources(eaSources, params.irEaContext);
    if (classifiedEa.mesPagamento && classifiedEa.mesPagamento !== params.competencia) {
        throw new Error('IR-EA: alinhe o mês e ano do cabeçalho ao mês de pagamento informado.');
    }
    if (classifiedEa.current.length) {
        const metadata = config.historico_ir_metadata?.[params.tabelaIR];
        const paymentDate = `${classifiedEa.mesPagamento}-01`;
        if (!metadata?.reference?.trim() || !isDateWithinValidity(paymentDate, metadata.validFrom, metadata.validTo) ||
            !Number.isFinite(config.historico_ir?.[params.tabelaIR])) {
            throw new Error('IR-EA: selecione a tabela mensal vigente no mês do pagamento para os rendimentos do próprio ano.');
        }
    }
    const currentEaKeys = new Set(classifiedEa.current.map(source => source.key));
    const occupationalTaxes = occupationalPays.map(pay => ({
        pay,
        tax: currentEaKeys.has(occupationalRraKey(pay.entryId)) ? 'mensal' as const : pay.tax,
    }));
    const occupationalMonthlyPays = occupationalTaxes.filter(item => item.tax === 'mensal').map(item => item.pay);
    // O ajuste por verba só reduz a base do IR; a contribuição ao INSS segue o valor inteiro.
    const occupationalMensalGross = occupationalMonthlyPays.reduce((sum, pay) => sum + pay.amount, 0);
    const occupationalMensalBase = occupationalMonthlyPays.reduce((sum, pay) => sum + taxableAmount(pay.amount, pay.valorSemIR), 0);
    if (occupationalMensalBase > 0 && !hasConfirmedMonthlyIncomeTaxTable(config, params.tabelaIR, params.competencia ?? '')) {
        throw new Error('Insalubridade e raios X: não foi possível confirmar a vigência da tabela de IR mensal. Confira o mês e o ano na etapa Competência.');
    }
    // Classification affects IR only. Preserve all pension flags and values.
    overtime.entries.forEach(entry => { if (currentEaKeys.has(`he:${entry.id}`)) entry.isEA = false; });
    nightShift.entries.forEach(entry => { if (currentEaKeys.has(`noturno:${entry.id}`)) entry.isEA = false; });
    substitution.entries.forEach(entry => { if (currentEaKeys.has(`subst:${entry.id}`)) entry.isEA = false; });
    gecc.entries.forEach(entry => { entry.isEA = Boolean(entry.isEA && !currentEaKeys.has(`gecc:${entry.id}`)); });
    const geccMensalEntries = gecc.entries.filter(entry => !entry.isEA);
    const geccMensalBase = roundPension(geccMensalEntries.reduce((sum, entry) => sum + entry.amount, 0));
    const hasOvertimeEntries = (params.overtimeEntries?.length || 0) > 0;
    const overtimeMensalBase = overtime.entries
        .filter((entry) => !entry.isEA && !entry.excluirIR)
        .reduce((acc, entry) => acc + taxableAmount(entry.heTotal, entry.valorSemIR), 0);
    const nightShiftMensalBase = nightShift.entries
        .filter((entry) => !entry.isEA && !entry.excluirIR)
        .reduce((acc, entry) => acc + taxableAmount(entry.valorBruto, entry.valorSemIR), 0);
    const hasSubstitutionEntries = (params.substitutionEntries?.length || 0) > 0;
    const substitutionMensalBase = substitution.entries
        .filter((entry) => !entry.isEA && !entry.excluirIR)
        .reduce((acc, entry) => acc + entry.total, 0);
    const substitutionPssEABase = substitution.entries
        .filter((entry) => entry.pssIsEA)
        .reduce((acc, entry) => acc + entry.total, 0);

    const linkedEntries = (commission ? [] : params.pensionRetroEntries ?? []).filter(entry => entry.vinculos !== undefined);
    const linkedRubricIds = new Set(linkedEntries.flatMap(entry => entry.vinculos!.map(link => link.rubricaId)));
    if (linkedEntries.length > 0) {
        const unlinkedPss = (params.rubricasExtras ?? []).some(rubrica => rubrica.pssCompetenciaSeparada && Number(rubrica.valor) > 0 && !linkedRubricIds.has(rubrica.id));
        const overtimePending = params.hePssIsEA && !hasOvertimeEntries && overtime.heTotal > 0;
        const substitutionPending = hasSubstitutionEntries ? substitution.entries.some(entry => entry.pssIsEA && entry.total > 0)
            : params.substPssIsEA && substitution.total > 0;
        if (unlinkedPss || overtimePending || substitutionPending) throw new PensionCalculationPendingError([...linkedRubricIds],
            'Apuração pendente: há parcelas de PSS por competência sem vínculo com a apuração histórica; confira todos os passivos antes de concluir.');
    }

    const reduction = abateTeto?.status === 'ready' ? abateTeto.amount : 0;
    const substitutionReduction = abateTeto?.substitutionEstimate ? reduction : 0;
    const basePssBefore = pensionContext?.baseRppsIntegral || 0;
    const basePSS = Math.max(0, basePssBefore - (reduction - substitutionReduction));
    if (abateTeto?.status === 'ready') {
        abateTeto.rppsBefore = basePssBefore;
        abateTeto.rppsAfter = basePSS;
    }

    const pssTable = config.historico_pss?.[params.tabelaPSS];
    const teto = pssTable?.teto_rgps || 0;
    const usaTeto = hasPensionCeiling(params.regimePrev);

    let pssMensal = 0;
    let pssEA = 0;
    let overtimePss = 0;
    let substitutionPss = 0;
    let inss = 0;
    let vacationInss = 0;
    let occupationalInss = 0;
    let monthlyOccupationalInss = 0;
    let rgpsMemory: CommissionInssMemory | undefined;

    if (!commission && pssTable) {
        if (usaTeto) {
            const baseLimitada = Math.min(basePSS, teto);
            pssMensal = roundPension(calculatePss(baseLimitada, pssTable));
        } else {
            pssMensal = calculatePss(basePSS, pssTable);
        }

        const basePssEA =
            (params.hePssIsEA && !hasOvertimeEntries ? overtime.heTotal : 0) +
            (hasSubstitutionEntries ? substitutionPssEABase : (params.substPssIsEA ? substitution.total : 0)) +
            rubricasAdjustments.pssEA;

        if (basePssEA !== 0) {
            if (usaTeto && !params.pensionRetroEntries?.length) throw new Error('Previdência: informe a apuração do retroativo por competência, sem alíquota marginal atual.');
            if (!params.pensionRetroEntries?.length) {
            const baseReferenciaAliquota = usaTeto ? Math.min(basePSS, teto) : basePSS;
            const aliquotaMarginal = getMarginalPssRate(baseReferenciaAliquota, pssTable);
            pssEA = basePssEA * aliquotaMarginal;
            overtimePss = (params.hePssIsEA && !hasOvertimeEntries ? overtime.heTotal : 0) * aliquotaMarginal;
            substitutionPss = (hasSubstitutionEntries ? substitutionPssEABase : (params.substPssIsEA ? substitution.total : 0)) * aliquotaMarginal;
            }
        }
    }

    if (commission && params.commissionProfile?.kind === 'exclusive_cj') {
        const historicalContribution = (params.rubricasExtras || []).some(rubrica =>
            rubrica.incideINSS && rubrica.isEA && Number(rubrica.valor) > 0) ||
            overtime.entries.some(entry => entry.heTotal > 0 &&
                (params.overtimeEntries?.find(input => input.id === entry.id)?.isEA ?? params.heIsEA)) ||
            substitution.entries.some(entry => entry.total > 0 &&
                (params.substitutionEntries?.find(input => input.id === entry.id)?.isEA ?? params.substIsEA));
        if (historicalContribution) throw new Error('INSS: apuração por competência original necessária para créditos retroativos deste vínculo.');
        const manualBase = (params.rubricasExtras || []).filter(rubrica => rubrica.incideINSS)
            .reduce((sum, rubrica) => {
                const value = Number(rubrica.valor);
                if (!Number.isFinite(value) || value < 0) throw new Error('INSS: valor de rubrica inválido.');
                return sum + (rubrica.tipo === 'D' ? -1 : 1) * value;
            }, 0);
        const monthlyBase = Math.max(0, commission.funcaoValor + commission.originRemuneration + gratVal + manualBase +
            overtime.entries.reduce((sum, entry) => sum + entry.heTotal, 0) +
            substitution.entries.reduce((sum, entry) => sum + entry.total, 0));
        const vacationBase = params.rgpsVacationBase ?? 0;
        const vacationPrincipal = params.commissionVacationPayInMonthly ?? 0;
        if (!Number.isFinite(vacationBase) || vacationBase < 0) throw new Error('INSS: base de férias inválida.');
        if (!Number.isFinite(vacationPrincipal) || vacationPrincipal < 0) throw new Error('INSS: remuneração de férias inválida.');
        const occupationalInssBase = occupationalPays.reduce((sum, pay) => sum + pay.amount, 0);
        rgpsMemory = calculateCommissionInss(params, monthlyBase + vacationBase + occupationalInssBase);
        if (occupationalInssBase > 0) {
            occupationalInss = roundPension(rgpsMemory.amount - calculateCommissionInss(params, monthlyBase + vacationBase).amount);
        }
        inss = rgpsMemory.amount;
        const remainingBase = monthlyBase + occupationalInssBase - vacationPrincipal;
        const monthlyInss = calculateCommissionInss(params, Math.max(0, remainingBase)).amount;
        vacationInss = roundPension(inss - monthlyInss);
        if (occupationalMensalGross > 0) {
            monthlyOccupationalInss = roundPension(monthlyInss -
                calculateCommissionInss(params, Math.max(0, remainingBase - occupationalMensalGross)).amount);
        }
    } else if (commission) {
        const documented = resolveCommissionWithholding(params);
        if (commission.regime === 'rgps') inss = documented;
        else pssMensal = documented;
    }

    // IRRF Base
    const abonoPerm = !commission && params.recebeAbono ? pssMensal : 0;

    const pensionMemory = commission ? emptyCommissionPensionMemory(params)
        : calculateComplementaryPension(params, basePSS, pensionContext!.base, 'mensal', pensionContext!.componentes);
    if (!commission) pensionMemory.enquadramentos = validateMonthlyPensionRubrics(params);
    if (!usaTeto && pssEA !== 0 && !params.pensionRetroEntries?.length) {
        pensionMemory.avisos = ['PSS de exercício anterior legado usa alíquota marginal atual; confira e informe apuração por competência antes de utilizá-lo como conferência oficial.'];
    }
    const valFunpresp = pensionMemory.descontoFolha;
    const pensionRetroMemory = commission ? [] : calculatePensionRetroactives(params);
    pssEA += pensionRetroMemory.reduce((sum, entry) => sum + entry.rpps, 0);
    const funprespEA = roundPension(pensionRetroMemory.reduce((sum, entry) => sum + entry.complementar, 0));
    if (classifiedEa.prior.length && pensionRetroMemory.some(entry => entry.destinoIR === 'ea' &&
        (entry.rpps !== 0 || entry.complementar !== 0) && !classifiedEa.competencias.includes(entry.competencia))) {
        throw new Error('IR-EA: contribuição retroativa sem vínculo com as competências do grupo de RRA.');
    }
    const eaResult = calculateIrEa(classifiedEa, config, params.irEaContext, {
        rpps: pensionRetroMemory.filter(entry => entry.destinoIR === 'ea').reduce((sum, entry) => sum + entry.rpps, 0),
        complementary: pensionRetroMemory.filter(entry => entry.destinoIR === 'ea').reduce((sum, entry) => sum + entry.complementar, 0),
        dependents: params.dependents
    });
    const irEA = eaResult.tax;

    // Total Tributavel Construction
    let totalTrib = baseVencimento + gaj + aqTituloVal + aqTreinoVal + funcaoValor + gratVal +
        (commission ? commission.originRemuneration : (params.vpni_lei || 0) + (params.vpni_decisao || 0) + (params.ats || 0)) + abonoPerm;

    // Hora extra / substituicao: entram no mensal apenas quando NAO marcadas como EA.
    // Regra HE: se heExcluirIR estiver ativo, nao entra em nenhuma base de IR.
    totalTrib += overtimeMensalBase;
    totalTrib += nightShiftMensalBase;
    totalTrib += substitutionMensalBase;
    totalTrib += geccMensalBase + occupationalMensalBase;

    const currentManualEa = classifiedEa.current.filter(source => source.key.startsWith('rubrica:'))
        .reduce((sum, source) => sum + source.value, 0);
    totalTrib = Math.max(0, totalTrib + rubricasAdjustments.irMensal + currentManualEa);
    if (commission) {
        const vacationPrincipal = params.commissionVacationPayInMonthly ?? 0;
        if (!Number.isFinite(vacationPrincipal) || vacationPrincipal < 0 || vacationPrincipal > totalTrib) {
            throw new Error('IR de férias: confira a remuneração de férias já incluída nos créditos mensais.');
        }
        totalTrib -= vacationPrincipal;
    }

    if (abateTeto?.status === 'ready') {
        abateTeto.irBefore = totalTrib;
        totalTrib = Math.max(0, totalTrib - reduction);
        abateTeto.irAfter = totalTrib;
    }
    const deducaoDep = config.values?.deducao_dep || 0;
    const retroMensalDedutivel = pensionRetroMemory.filter(entry => entry.destinoIR === 'mensal')
        .reduce((sum, entry) => sum + entry.rpps + entry.complementar, 0);
    const legalDeductions = pssMensal + (inss - vacationInss) + valFunpresp + retroMensalDedutivel + (params.dependents * deducaoDep)
        + (params.pensaoDedutivelIr?.mensal ?? 0);
    const pensaoAlimenticia = params.pensaoDedutivelIr?.mensal ?? 0;
    const incomeTaxMemory = commission ? calculateCommissionIncomeTax(params, totalTrib, legalDeductions) : undefined;
    const baseIR = incomeTaxMemory?.base ?? Math.max(0, totalTrib - legalDeductions);
    const careerIrResult = incomeTaxMemory ? undefined : calculateCareerIncomeTax(
        params, totalTrib, legalDeductions, { preserveUnroundedWhenTopBracketWithoutReduction: true, baseOverride: baseIR }
    );
    const irMensal = incomeTaxMemory?.amount ?? careerIrResult!.amount;
    const irMemory = buildIncomeTaxCalculationMemory(
        'mensal',
        totalTrib,
        {
            pss: pssMensal,
            inss: inss - vacationInss,
            funpresp: valFunpresp,
            dependentes: params.dependents * deducaoDep,
            retroativos: retroMensalDedutivel,
            ...(pensaoAlimenticia > 0 ? { pensaoAlimenticia } : {}),
            descontoSimplificado: Boolean(incomeTaxMemory?.simplified),
            total: incomeTaxMemory ? incomeTaxMemory.deduction : legalDeductions,
        },
        incomeTaxMemory ?? careerIrResult!,
    );
    const taxWithoutIncome = (value: number, removedDeduction = 0) => commission
        ? calculateCommissionIncomeTax(params, Math.max(0, totalTrib - value), Math.max(0, legalDeductions - removedDeduction)).amount
        : calculateCareerIncomeTax(
            params, Math.max(0, totalTrib - value), Math.max(0, legalDeductions - removedDeduction),
            { preserveUnroundedWhenTopBracketWithoutReduction: true, baseOverride: Math.max(0, baseIR - value + removedDeduction) }
        ).amount;

    const pssRateBase = Math.max(0, usaTeto ? Math.min(basePSS, teto) : basePSS);
    const pssEffectiveRate = pssRateBase > 0 ? pssMensal / pssRateBase : 0;
    const irEffectiveRate = baseIR > 0 ? irMensal / baseIR : 0;
    const vantagensBase = commission ? 0 : (params.vpni_lei || 0) + (params.vpni_decisao || 0) + (params.ats || 0);

    const aqIr = (aqTituloVal + aqTreinoVal) * irEffectiveRate;
    const aqPss = aqTituloVal * pssEffectiveRate;
    const gratIr = gratVal * irEffectiveRate;
    const gratPss = (params.incidirPSSGrat ? gratVal : 0) * pssEffectiveRate;
    const vantagensIr = vantagensBase * irEffectiveRate;
    const vantagensPss = vantagensBase * pssEffectiveRate;
    const abonoIr = abonoPerm * irEffectiveRate;

    let overtimeIr = 0;
    let overtimeIrMensal = 0;
    let overtimeIrEA = 0;
    let nightShiftIr = 0;
    let nightShiftIrMensal = 0;
    let nightShiftIrEA = 0;
    let substitutionIr = 0;
    let substitutionIrMensal = 0;
    let substitutionIrEA = 0;

    const heMensalBase = overtimeMensalBase;
    if (heMensalBase > 0) {
        const irSemHe = taxWithoutIncome(heMensalBase);
        overtimeIrMensal = Math.max(0, irMensal - irSemHe);
        overtimeIr += overtimeIrMensal;
    }

    if (nightShiftMensalBase > 0) {
        const irSemNoturno = taxWithoutIncome(nightShiftMensalBase);
        nightShiftIrMensal = Math.max(0, irMensal - irSemNoturno);
        nightShiftIr += nightShiftIrMensal;
    }

    const substMensalBase = Math.max(0, substitutionMensalBase - substitutionReduction);
    if (substMensalBase > 0) {
        const irSemSubst = taxWithoutIncome(substMensalBase);
        substitutionIrMensal = Math.max(0, irMensal - irSemSubst);
        substitutionIr += substitutionIrMensal;
    }

    const { gecc: geccIrMensal, occupational: occupationalIrMensal } = allocateItemizedMonthlyIncomeTax(
        irMensal, taxWithoutIncome, geccMensalBase, occupationalMensalBase, monthlyOccupationalInss,
    );
    const geccMensalTax = allocateIrEaCents(geccIrMensal, geccMensalEntries.map(entry => ({ key: `gecc:${entry.id}`, value: entry.amount })));
    const geccMemory: GeccMemory = {
        ...gecc,
        mensalAmount: geccMensalBase,
        eaAmount: roundPension(gecc.entries.filter(entry => entry.isEA).reduce((sum, entry) => sum + entry.amount, 0)),
        irMensal: geccIrMensal,
        irEA: roundPension(gecc.entries.reduce((sum, entry) => sum + (eaResult.entryTax[`gecc:${entry.id}`] ?? 0), 0)),
        entries: gecc.entries.map(entry => {
            const irMensal = geccMensalTax[`gecc:${entry.id}`] ?? 0;
            const irEA = eaResult.entryTax[`gecc:${entry.id}`] ?? 0;
            const ir = roundPension(irMensal + irEA);
            return { ...entry, irMensal, irEA, ir, netAmount: roundPension(entry.amount - ir) };
        })
    };

    const occupationalMonthlyIrAllocation = allocateIrEaCents(occupationalIrMensal, occupationalMonthlyPays.map(pay => ({
        key: occupationalRraKey(pay.entryId), value: taxableAmount(pay.amount, pay.valorSemIR),
    })));
    const occupationalInssAllocation = allocateIrEaCents(occupationalInss, occupationalPays.map(pay => ({
        key: occupationalRraKey(pay.entryId), value: pay.amount,
    })));
    const occupationalPayMemories = occupationalTaxes.map(({ pay, tax }) => {
        const key = occupationalRraKey(pay.entryId);
        return {
            ...pay,
            tax,
            irMensal: occupationalMonthlyIrAllocation[key] ?? 0,
            irEA: eaResult.entryTax[key] ?? 0,
            inss: occupationalInssAllocation[key] ?? 0,
        };
    });
    const occupationalPayMemory = occupationalPayMemories.length === 1 ? occupationalPayMemories[0] : undefined;

    overtimeIrEA = Math.round(Object.entries(eaResult.entryTax).filter(([key]) => key.startsWith('he:')).reduce((sum, [, value]) => sum + value, 0) * 100) / 100;
    nightShiftIrEA = Math.round(Object.entries(eaResult.entryTax).filter(([key]) => key.startsWith('noturno:')).reduce((sum, [, value]) => sum + value, 0) * 100) / 100;
    substitutionIrEA = Math.round(Object.entries(eaResult.entryTax).filter(([key]) => key.startsWith('subst:')).reduce((sum, [, value]) => sum + value, 0) * 100) / 100;
    overtimeIr += overtimeIrEA;
    nightShiftIr += nightShiftIrEA;
    substitutionIr += substitutionIrEA;
    const rubricasTax: Record<string, RubricaTaxDetail> = {};

    for (const r of params.rubricasExtras || []) {
        const valor = Number(r.valor) || 0;
        if (r.tipo === 'D') {
            rubricasTax[r.id] = {
                ir: 0,
                pss: 0,
                funpresp: 0,
                totalDescontos: valor,
                liquido: 0
            };
        } else {
            const isRra = r.isEA && !currentEaKeys.has(`rubrica:${r.id}`);
            let ir = 0;
            let irMarginal: number | undefined;

            if (isRra) {
                ir = eaResult.entryTax[`rubrica:${r.id}`] || 0;
            } else if (r.incideIR || currentEaKeys.has(`rubrica:${r.id}`)) {
                ir = Math.round(valor * irEffectiveRate * 100) / 100;
                const irSemRubrica = taxWithoutIncome(valor);
                irMarginal = Math.max(0, Math.round((irMensal - irSemRubrica) * 100) / 100);
            }

            // A contribuição histórica vinculada é calculada uma única vez por competência.
            const pss = r.pssCompetenciaSeparada && linkedRubricIds.has(r.id) ? 0 : (r.incidePSS || r.pssCompetenciaSeparada)
                ? Math.round(valor * pssEffectiveRate * 100) / 100
                : 0;
            // Funpresp é calculada sobre a base e o teto compartilhados, sem rateio individual.
            const funpresp = 0;
            const totalDesc = Math.min(valor, ir + pss);
            const liquido = Math.max(0, Math.round((valor - totalDesc) * 100) / 100);
            rubricasTax[r.id] = {
                ir,
                ...(irMarginal !== undefined ? { irMarginal } : {}),
                pss,
                funpresp,
                totalDescontos: totalDesc,
                liquido
            };
        }
    }

    return {
        inss,
        vacationInss,
        commissionMemory: commission?.memory,
        rgpsMemory,
        incomeTaxMemory,
        irMemory,
        pss: pssMensal,
        pssEA,
        funpresp: valFunpresp,
        funprespEA,
        pensionMemory,
        pensionRetroMemory,
        irrf: irMensal,
        irEA,
        irEaMemory: eaResult.memory,
        irEaEntryTax: eaResult.entryTax,
        irEaCurrentYearKeys: [...currentEaKeys],
        overtimeCalculatedEntries: overtime.entries,
        nightShiftCalculatedEntries: nightShift.entries,
        substitutionCalculatedEntries: substitution.entries,
        geccMemory,
        occupationalPayMemory,
        occupationalPayMemories,
        aqIr,
        aqPss,
        gratIr,
        gratPss,
        vantagensIr,
        vantagensPss,
        abonoIr,
        overtimeIr,
        overtimeIrMensal,
        overtimeIrEA,
        overtimePss,
        nightShiftIr,
        nightShiftIrMensal,
        nightShiftIrEA,
        substitutionIr,
        substitutionIrMensal,
        substitutionIrEA,
        substitutionPss,
        total: pssMensal + inss + pssEA + valFunpresp + funprespEA + irMensal + irEA,
        rubricasTax
    };
}
