import type { CourtConfig } from '../../../../types';
import type {
    MilitaryEventParcel,
    MilitaryPayrollMemory,
    MilitaryPayrollRules,
} from '../../../../types/militaryPayroll';
import { hasConfirmedMonthlyIncomeTaxTable } from '../../../config/monthlyIncomeTaxTable';
import { resolveMonth } from '../../../config/monthlyRule';
import type { ICalculationResult } from '../../types';
import { centsToCurrency, divDecimal, mulDecimal, roundHalfUpToCents, sumClosedCents } from '../decimalPrecision';
import type { IAgencyCalculationParams } from '../types';
import { getPeriodData } from './baseCalculations';
import { calculateMilitaryActiveCredits, INDEMNITY_CREDIT_CODES } from './militaryActiveCredits';
import { alimonyRows, describeMilitaryAlimony, resolveMilitaryAlimony } from './militaryAlimony';
import { calculateMilitaryMonthlyAlimony } from './militaryAlimonyMonth';
import { calculateMilitaryCeiling } from './militaryCeiling';
import { collectMilitaryCeilingParcels, separateCeilingComponents } from './militaryCeilingParcels';
import { calculateMilitaryConsignableMargin, marginParcels } from './militaryConsignableMargin';
import { applyDejemTaxImpact } from './militaryDejemImpact';
import { calculateMilitaryEntrega3 } from './militaryEntrega3Orchestrator';
import { buildMilitaryEventsMemory, makeEventParcel } from './militaryEvents';
import { calculateMilitaryExtraDuty } from './militaryExtraDuty';
import { resolveMilitaryExtraInputs } from './militaryExtraInputs';
import type { MilitaryExtraPayContext } from './militaryExtraContext';
import { calculateMilitaryFixedRemuneration } from './militaryFixedRemuneration';
import { describeInactive, resolveMilitaryInactive } from './militaryInactive';
import { calculateMilitaryMonthlyIncomeTax } from './militaryIncomeTax';
import { calculateMilitaryManualRubrics } from './militaryManualRubrics';
import { calculateMilitaryMonthComposition, composeMilitaryMonth } from './militaryMonthComposition';
import { collectMilitaryPendingWarnings, MUNICIPAL_TAX_LABEL } from './militaryPendencies';
import { calculateDesignationVacation } from './militaryReserveDesignation';
import { closeRubricCents } from './militaryRounding';
import { requireRule } from './militaryRules';
import { calculateMilitaryStandaloneBenefits } from './militaryStandaloneBenefits';
import { calculateMilitaryThirteenth } from './militaryThirteenth';
import { calculateMilitaryVacation } from './militaryVacation';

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

function resolveRankVersionForCompetence(config: CourtConfig, competence: string) {
    return resolveMonth(config.careerCatalog?.rankVersions, competence);
}

/** Folha mensal de militar estadual: padrão, RETP, pro labore, tempo de serviço, insalubridade, bases independentes, SPPREV, CBPM e IRRF. */
export function calculateMilitaryPayroll(params: IAgencyCalculationParams): ICalculationResult {
    const config = params.agencyConfig;
    const rules = config?.militaryPayroll;
    if (!config || !rules) throw new Error('military_payroll_rules é obrigatório para esta folha.');
    assertSupported(params);

    const competence = params.competencia ?? '';
    const rankVersion = resolveRankVersionForCompetence(config, competence);
    const blockedRank = rankVersion?.blocked_ranks?.find(item => item.key === params.padrao || item.standardCode === params.padrao);
    if (blockedRank) {
        throw new Error(`Posto/padrão bloqueado (${blockedRank.standardCode} — ${blockedRank.status}): ${blockedRank.reason}`);
    }

    const inactive = resolveMilitaryInactive(params, rules, config, competence);
    const activePensionRule = requireRule(rules.pension.versions, competence, rules.pension.label);
    const pensionRule = inactive ? { rate: inactive.pensionRate, source: inactive.pensionSource } : activePensionRule;
    const activeMedicalRule = requireRule(rules.medical_assistance.versions, competence, rules.medical_assistance.label);
    const medicalRule = { rate: inactive?.medicalRate ?? activeMedicalRule.rate, source: inactive?.medicalSource ?? activeMedicalRule.source };
    if (!hasConfirmedMonthlyIncomeTaxTable(config, params.tabelaIR, competence)) {
        throw new Error('Não foi possível confirmar a vigência da tabela de IR mensal. Confira o mês e o ano.');
    }

    const fixed = calculateMilitaryFixedRemuneration(params, rules, config);
    const { salaryCents, gratificationCents, gratification, hazard, proLabore, proLaboreCents, representation, serviceTime, atsCents, sixthCents, grossCents } = fixed;
    const rankMeta = rankVersion?.padrao_labels?.[params.padrao];
    const padraoDisplay = rankMeta && !fixed.informedLabel
        ? { key: params.padrao, label: rankMeta.label, standardCode: rankMeta.standardCode, ...(rankMeta.note ? { note: rankMeta.note } : {}) }
        : undefined;

    const medicalOn = params.militaryMedicalAssistance ?? rules.medical_assistance.default_enabled;
    const hazardCents = hazard.cents;
    const proLaboreInPension = proLabore ? Boolean(proLabore.memory.pensionIncluded) : true;
    const gross = centsToCurrency(grossCents);

    const teachingStandardValue = (periodo: number) => Number(
        getPeriodData(periodo, config).salario[rules.teaching_and_exams?.reference_cargo ?? 'oficial']?.[
            rules.teaching_and_exams?.reference_padrao ?? 'Capitão'
        ] ?? 0,
    );
    const entrega3 = calculateMilitaryEntrega3({
        params,
        rules,
        competence,
        padraoPlusRetpCents: sumClosedCents([salaryCents, gratificationCents]),
        hazardCents,
        medicalOn,
        captainStandardValue: teachingStandardValue(params.periodo),
        monthlyRemunerationBaseCents: grossCents,
        representation,
    });

    const manual = calculateMilitaryManualRubrics(params.militaryManualRubrics);

    // Previdência, assistência médica e IRRF incidem sobre o que sobra depois do abate (STF, Tema 639).
    const duty = calculateMilitaryExtraDuty(params, rules);
    const dejemGrossCents = roundHalfUpToCents(duty?.dejemGrossAmount ?? 0);
    const dejemTaxableCents = roundHalfUpToCents(duty?.dejemTaxableAmount ?? 0);

    const proLaborePensionExclusionCents = proLabore && !proLaboreInPension ? proLaboreCents : 0;
    const ownPensionBaseCents = sumClosedCents([grossCents, -proLaborePensionExclusionCents, manual.pensionCents, entrega3.spprevBaseCents]);
    const calculateActive = (cutCents = 0) => calculateMilitaryActiveCredits({
        params, rules, config, competence, fixed, medicalOn,
        organicCents: roundHalfUpToCents(entrega3.ceilingComponents.compensacaoOrganica),
        pensionBaseCents: ownPensionBaseCents - cutCents, pensionRate: pensionRule.rate,
    });
    let active = calculateActive();

    const { ceiling: ceilingMemory, limitCents, cut, pending: ceilingPending } = calculateMilitaryCeiling(config, competence, [...collectMilitaryCeilingParcels({
        fixed, entrega3, duty, manualRubrics: manual.memory, medicalOn,
        serviceLabels: { hazard: rules.hazard_pay.label },
    }), ...active.ceilingParcels]);
    const applied = ceilingMemory?.applied === true;
    const abateCents = applied ? cut.grossCents : 0;
    // O abono de permanência devolve a contribuição que sobra depois do abate.
    if (applied && cut.pensionCents > 0) active = calculateActive(cut.pensionCents);
    const fullPensionBaseCents = sumClosedCents([ownPensionBaseCents, active.pensionCents]);
    const fullMedicalBaseCents = medicalOn ? sumClosedCents([grossCents, manual.medicalCents, entrega3.cbpmBaseCents, active.medicalCents]) : 0;
    // Isenção de proventos e pensões: não alcança os créditos avulsos.
    const exemptCents = inactive?.exemptOf(sumClosedCents([grossCents, entrega3.irrfBaseCents]) - (applied ? cut.taxableCents : 0)) ?? 0;
    const fullIrBaseCents = sumClosedCents([grossCents, -exemptCents, manual.taxableCents, entrega3.irrfBaseCents, active.taxableCents]);
    const contributoryOf = inactive?.excessOf ?? ((cents: number) => cents);
    const contributionTotalCents = Math.max(0, fullPensionBaseCents - (applied ? cut.pensionCents : 0));
    const pensionBaseCents = contributoryOf(contributionTotalCents);
    const medicalBaseCents = Math.max(0, fullMedicalBaseCents - (applied ? cut.medicalCents : 0));
    // DEJEM (PUIL 022/TJSP) integra somente a base do IRRF mensal ordinário (sem SPPREV e sem CBPM).
    const irBaseWithoutDejemCents = Math.max(0, fullIrBaseCents - (applied ? cut.taxableCents : 0));
    const irBaseCents = Math.max(0, sumClosedCents([irBaseWithoutDejemCents, dejemTaxableCents]));

    const pensionBase = centsToCurrency(pensionBaseCents);
    const medicalBase = centsToCurrency(medicalBaseCents);
    const irBase = centsToCurrency(irBaseCents);

    const pensionCents = roundHalfUpToCents(mulDecimal(divDecimal(pensionBaseCents, 100), pensionRule.rate));
    const medicalCents = medicalOn
        ? closeRubricCents(rules, 'cbpm', mulDecimal(divDecimal(medicalBaseCents, 100), medicalRule.rate))
        : 0;
    const dependentsCount = Math.max(0, Math.floor(params.dependents || 0));
    const dependentsCents = roundHalfUpToCents(mulDecimal(dependentsCount, config.values?.deducao_dep || 0));
    const dependents = centsToCurrency(dependentsCents);

    const extraInputs = resolveMilitaryExtraInputs({
        payMode: params.militaryPayMode, thirteenth: params.militaryThirteenth, vacation: params.militaryVacation,
    });
    const alimonyPlan = resolveMilitaryAlimony(params.militaryAlimony, rules, competence);
    const withheldCents = sumClosedCents([
        roundHalfUpToCents(duty?.withheldIncomeTax ?? 0), representation?.withheldTaxCents ?? 0,
    ]);

    const teaching = entrega3.memory?.teachingAndExams;
    const extraContext: MilitaryExtraPayContext = {
        params,
        rules,
        current: composeMilitaryMonth(competence, fixed, roundHalfUpToCents(entrega3.ceilingComponents.compensacaoOrganica)),
        composeMonth: month => {
            const { periodo } = resolveMilitaryReferences(config, month);
            return periodo !== undefined && resolveMonth<{ valid_from: string; valid_to: string | null; source: string }>(rules.hazard_pay.versions, month)
                ? calculateMilitaryMonthComposition(params, rules, config, month, periodo) : undefined;
        },
        teachingStandardValue: month => month === competence
            ? teachingStandardValue(params.periodo)
            : teachingStandardValue(resolveMilitaryReferences(config, month).periodo ?? params.periodo),
        ...(teaching && teaching.classes.totalAmount > 0 ? { classes: {
            hours: teaching.classes.totalHours,
            amountCents: roundHalfUpToCents(teaching.classes.totalAmount),
            pensionCents: roundHalfUpToCents(teaching.classes.spprevBase),
        } } : {}),
        ...(active.memory?.substitution ? { substitution: {
            cents: roundHalfUpToCents(active.memory.substitution.amount), pensionCents: roundHalfUpToCents(active.memory.substitution.pensionBase),
        } } : {}),
        permanenceCents: roundHalfUpToCents(active.memory?.permanence?.amount ?? 0),
        hasExamPay: Boolean(teaching && teaching.boards.totalAmount + teaching.commissions.totalAmount > 0),
        hasManualRepresentation: (params.militaryManualRubrics ?? []).some(item =>
            item.tipo === 'C' && item.categoria === 'representacao_nao_incorporada' && item.valor > 0),
        medicalOn,
        manualCredits: (params.militaryManualRubrics ?? [])
            .filter(item => item.tipo === 'C' && item.valor > 0)
            .map(item => ({
                id: item.id, label: item.descricao.trim() || 'Crédito avulso',
                cents: roundHalfUpToCents(item.valor), inPension: Boolean(item.incidePrevidencia),
                inMedical: item.categoria !== 'representacao_nao_incorporada' && Boolean(item.incideAssistenciaMedica),
            })),
        ...(limitCents !== undefined ? { ceiling: { limitCents, applied } } : {}),
        pensionRate: pensionRule.rate,
        contributoryOf,
        exemptOf: inactive?.exemptOf ?? (() => 0),
        inactive: Boolean(inactive),
        pensionSource: pensionRule.source,
        medicalRate: medicalRule.rate,
        dependentsCents,
        ...(alimonyPlan?.mode === 'percentual' ? { alimony: alimonyPlan } : {}),
    };
    // 13º e férias são apurações próprias: cada uma com base, previdência e IRRF separados da folha mensal.
    const thirteenth = extraInputs.thirteenth && calculateMilitaryThirteenth(extraInputs.thirteenth, extraContext);
    const vacation = extraInputs.vacation ? calculateMilitaryVacation(extraInputs.vacation, extraContext) : calculateDesignationVacation(extraContext);
    // A parte da pensão sobre as férias que a regra manda deduzir do IRRF do mês.
    const vacationAlimonyDeductionCents = alimonyPlan?.hasTitle === true && vacation?.alimonyReducesMonthlyTax
        ? roundHalfUpToCents(vacation.alimonyAmount ?? 0) : 0;

    // Créditos da folha mensal, que também formam a base da pensão por percentual.
    const creditParcels: MilitaryEventParcel[] = [
        makeEventParcel('padrao', fixed.informedLabel ?? `${gratification.model.baseLabel ?? 'Padrão'} (${padraoDisplay?.label ?? params.padrao})`, 'C', salaryCents),
        ...(gratificationCents > 0 ? [makeEventParcel('retp', gratification.model.gratificationLabel ?? 'RETP', 'C', gratificationCents)] : []),
        ...(proLaboreCents > 0 ? [makeEventParcel('pro_labore', proLabore!.memory.label, 'C', proLaboreCents)] : []),
        ...(hazardCents > 0 ? [makeEventParcel('insalubridade', rules.hazard_pay.label, 'C', hazardCents)] : []),
        ...(atsCents > 0 ? [makeEventParcel('quinquenio', serviceTime!.label, 'C', atsCents)] : []),
        ...(sixthCents > 0 ? [makeEventParcel('sexta_parte', serviceTime!.sixthLabel, 'C', sixthCents)] : []),
        ...entrega3.parcels,
        ...active.parcels,
        ...(duty?.lines ?? []).map((line, index) => makeEventParcel(`extra_${index}`, line.label, 'C', roundHalfUpToCents(line.credit))),
        ...manual.creditParcels,
    ];

    const monthlyAlimony = calculateMilitaryMonthlyAlimony({
        plan: alimonyPlan,
        creditParcels,
        // Verbas indenizatórias e rubricas avulsas só entram na base por escolha.
        optionalKeys: new Set([
            'diaria_viagem',
            ...INDEMNITY_CREDIT_CODES,
            ...(duty?.lines ?? []).flatMap((line, index) => line.benefit ? [`extra_${index}`] : []),
            ...manual.creditParcels.map(parcel => parcel.code),
        ]),
        deductions: [
            { key: 'abate_teto', label: ceilingMemory?.label ?? '', cents: abateCents, byDefault: true },
            { key: 'spprev', label: rules.pension.label, cents: pensionCents, byDefault: true },
            { key: 'cbpm', label: rules.medical_assistance.label, cents: medicalCents, byDefault: false },
            { key: 'ir_municipal', label: MUNICIPAL_TAX_LABEL, cents: withheldCents, byDefault: true },
            ...manual.debitParcels.map(parcel => ({
                key: parcel.code, label: parcel.label, cents: roundHalfUpToCents(parcel.amount), byDefault: false,
            })),
        ],
        computeTax: alimonyDeductionCents => calculateMilitaryMonthlyIncomeTax(
            params, irBaseCents, pensionCents, dependentsCents, { alimonyDeductionCents: alimonyDeductionCents + vacationAlimonyDeductionCents }),
    });
    const alimonyCents = monthlyAlimony.alimonyCents;
    const { taxCents, memory: irMensalMemory } = monthlyAlimony.tax;
    const monthlyTaxOptions = { alimonyDeductionCents: vacationAlimonyDeductionCents + (alimonyPlan?.hasTitle === true ? alimonyCents : 0) };

    applyDejemTaxImpact({
        duty, dejemGrossCents, dejemTaxableCents, taxCents, monthlyTax: irMensalMemory,
        taxWithoutDejem: () => calculateMilitaryMonthlyIncomeTax(
            params, irBaseWithoutDejemCents, pensionCents, dependentsCents, monthlyTaxOptions),
    });

    const discountsCents = roundHalfUpToCents(Math.max(0, params.discounts || 0));
    const otherDeductionsCents = roundHalfUpToCents(Math.max(0, params.otherDeductions || 0));
    const otherCents = sumClosedCents([discountsCents, otherDeductionsCents, manual.debitCents, alimonyCents]);

    const alimony = alimonyPlan && describeMilitaryAlimony(alimonyPlan, {
        monthlyCents: alimonyCents,
        thirteenthCents: roundHalfUpToCents(thirteenth?.alimonyAmount ?? 0),
        vacationCents: roundHalfUpToCents(vacation?.alimonyAmount ?? 0),
    }, {
        thirteenth: Boolean(extraInputs.thirteenth), vacation: Boolean(vacation),
        manualDiscounts: manual.debitParcels.map(parcel => parcel.label),
    }, monthlyAlimony.composition && {
        ...monthlyAlimony.composition,
        extraPays: alimonyRows(alimonyPlan, [
            { key: 'decimo', label: 'Gratificação Natalina (13º)', cents: roundHalfUpToCents(thirteenth?.gross ?? 0), byDefault: true },
            { key: 'ferias', label: 'Férias (1/3 constitucional)', cents: roundHalfUpToCents(vacation?.gross ?? 0), byDefault: true },
        ]),
    });
    const extraLines = [...(thirteenth?.lines ?? []), ...(vacation?.lines ?? [])];
    const extraCreditCents = sumClosedCents(extraLines.map(line => roundHalfUpToCents(line.credit ?? 0)));
    const extraDebitCents = sumClosedCents(extraLines.map(line => roundHalfUpToCents(line.debit ?? 0)));
    const debitCents = sumClosedCents([abateCents, pensionCents, medicalCents, taxCents, otherCents, withheldCents, extraDebitCents]);
    const dutyCents = sumClosedCents((duty?.lines ?? []).map(line => roundHalfUpToCents(line.credit)));
    const benefitCents = sumClosedCents([
        ...(duty?.lines ?? []).map(line => (line.benefit ? roundHalfUpToCents(line.credit) : 0)),
        entrega3.benefitCents,
        active.benefitCents,
    ]);
    const creditCents = sumClosedCents([grossCents, manual.creditCents, extraCreditCents, dutyCents, entrega3.creditCents, active.creditCents]);

    const monthlyParcels: MilitaryEventParcel[] = [
        ...creditParcels,
        ...(abateCents > 0 ? [makeEventParcel('abate_teto', ceilingMemory!.label, 'D', abateCents)] : []),
        ...(pensionCents > 0 ? [makeEventParcel('spprev', rules.pension.label, 'D', pensionCents)] : []),
        ...(medicalCents > 0 ? [makeEventParcel('cbpm', rules.medical_assistance.label, 'D', medicalCents)] : []),
        ...(taxCents > 0 ? [makeEventParcel('irrf', 'IRRF', 'D', taxCents)] : []),
        ...(alimonyCents > 0 ? [makeEventParcel('pensao_alimenticia', alimonyPlan!.label, 'D', alimonyCents)] : []),
        ...(discountsCents + otherDeductionsCents > 0 ? [makeEventParcel('outros_descontos', 'Outros descontos em folha', 'D', discountsCents + otherDeductionsCents)] : []),
        ...(withheldCents > 0 ? [makeEventParcel('ir_municipal', MUNICIPAL_TAX_LABEL, 'D', withheldCents)] : []),
        ...manual.debitParcels,
    ];

    const bases = { spprev: pensionBase, cbpm: medicalBase, irrf: irBase, ...(applied ? { ceiling: ceilingMemory!.base } : {}) };
    const events = buildMilitaryEventsMemory({
        competence,
        existingEvents: params.militaryEvents,
        monthlyParcels,
        monthlyBases: bases,
        monthlyWithholdings: {
            spprev: centsToCurrency(pensionCents),
            cbpm: centsToCurrency(medicalCents),
            irrf: centsToCurrency(taxCents),
            abateTeto: centsToCurrency(abateCents),
            otherDebits: centsToCurrency(sumClosedCents([otherCents, withheldCents])),
        },
        thirteenth,
        vacation,
    });

    const consignableMargin = calculateMilitaryConsignableMargin(params.militaryConsignableMargin, rules, competence, marginParcels(extraContext.current, rules), [
        { label: ceilingMemory?.label ?? '', cents: abateCents },
        { label: rules.pension.label, cents: pensionCents },
        { label: rules.medical_assistance.label, cents: medicalCents },
        { label: 'IRRF', cents: taxCents },
        { label: MUNICIPAL_TAX_LABEL, cents: withheldCents },
        { label: alimonyPlan?.label ?? '', cents: alimonyCents },
    ]);

    const pendingWarnings = [...new Set([...collectMilitaryPendingWarnings(entrega3.memory, duty, [thirteenth, vacation, alimony]), ...active.pending, ...ceilingPending, ...(inactive?.pending ?? [])])];
    const toBases = (pension: number, medical: number, tax: number) => ({
        spprev: centsToCurrency(Math.max(0, pension)), cbpm: centsToCurrency(Math.max(0, medical)), irrf: centsToCurrency(Math.max(0, tax)),
    });
    const ceiling = ceilingMemory && {
        ...ceilingMemory,
        components: [...ceilingMemory.components ?? [], ...separateCeilingComponents(config, competence, thirteenth, vacation)],
        bases: {
            before: toBases(fullPensionBaseCents, fullMedicalBaseCents, fullIrBaseCents + dejemTaxableCents),
            after: toBases(fullPensionBaseCents - cut.pensionCents, fullMedicalBaseCents - cut.medicalCents, fullIrBaseCents + dejemTaxableCents - cut.taxableCents),
        },
    };

    const standaloneBenefits = calculateMilitaryStandaloneBenefits(params, rules, extraContext.current);

    const memory: MilitaryPayrollMemory = {
        competence,
        ...(inactive ? { inactive: describeInactive(inactive, contributionTotalCents, exemptCents) } : {}),
        ...(standaloneBenefits ? { standaloneBenefits } : {}),
        ...(padraoDisplay ? { padraoDisplay } : {}),
        hazardPay: {
            label: rules.hazard_pay.label,
            amount: centsToCurrency(hazardCents),
            degree: hazard.degree,
            degreeLabel: hazard.degreeLabel,
            source: fixed.hazardSource,
        },
        pension: { label: rules.pension.label, base: pensionBase, rate: pensionRule.rate, amount: centsToCurrency(pensionCents), source: pensionRule.source },
        medicalAssistance: {
            label: rules.medical_assistance.label,
            base: medicalBase,
            rate: medicalRule.rate,
            amount: centsToCurrency(medicalCents),
            source: medicalRule.source,
        },
        bases,
        events,
        proLabore: proLabore?.memory,
        serviceTime,
        ...(thirteenth ? { thirteenth } : {}),
        ...(vacation ? { vacation } : {}),
        duty,
        ...(ceiling ? (applied ? { ceiling } : { ceilingPreview: ceiling }) : {}),
        ...(entrega3.memory ? { entrega3: entrega3.memory } : {}),
        ...(active.memory ? { activeCredits: active.memory } : {}),
        ...(consignableMargin ? { consignableMargin } : {}),
        ...(manual.memory.length ? { manualRubrics: manual.memory } : {}),
        ...(alimony ? { alimony } : {}),
        ...(pendingWarnings.length ? { pendingWarnings } : {}),
    };

    return {
        netSalary: centsToCurrency(creditCents - debitCents),
        totalGross: centsToCurrency(creditCents),
        totalDeductions: centsToCurrency(debitCents),
        totalBenefits: centsToCurrency(benefitCents),
        incomeTaxMemory: {
            mensal: irMensalMemory,
            ...(thirteenth?.incomeTax ? { thirteenth: thirteenth.incomeTax } : {}),
            ...(vacation?.incomeTax ? { vacation: vacation.incomeTax } : {}),
        },
        breakdown: {
            vencimento: centsToCurrency(salaryCents),
            gaj: centsToCurrency(gratificationCents),
            remunerationModel: {
                type: gratification.model.type,
                baseLabel: gratification.model.baseLabel,
                gratificationLabel: gratification.model.gratificationLabel,
            },
            base: gross,
            insalubridade: centsToCurrency(hazardCents),
            proLabore: centsToCurrency(proLaboreCents),
            quinquenios: centsToCurrency(atsCents),
            sextaParte: centsToCurrency(sixthCents),
            abateTeto: centsToCurrency(abateCents),
            pss: centsToCurrency(pensionCents),
            cbpm: centsToCurrency(medicalCents),
            irrf: centsToCurrency(taxCents),
            militaryPayrollMemory: memory,
        },
    };
}
