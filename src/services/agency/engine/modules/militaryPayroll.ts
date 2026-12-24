import type { CourtConfig } from '../../../../types';
import type {
    MilitaryEventParcel,
    MilitaryHazardDegree,
    MilitaryManualRubricMemory,
    MilitaryPayrollMemory,
    MilitaryPayrollRules,
} from '../../../../types/militaryPayroll';
import { hasConfirmedMonthlyIncomeTaxTable } from '../../../config/monthlyIncomeTaxTable';
import { resolveMonth } from '../../../config/monthlyRule';
import type { ICalculationResult } from '../../types';
import { centsToCurrency, divDecimal, mulDecimal, roundHalfUpToCents, sumClosedCents } from '../decimalPrecision';
import type { IAgencyCalculationParams } from '../types';
import { getPeriodData, resolveSecondaryGratificationForParams } from './baseCalculations';
import { calculateMilitaryCeiling } from './militaryCeiling';
import { calculateMilitaryEntrega3 } from './militaryEntrega3Orchestrator';
import { buildMilitaryEventsMemory, makeEventParcel } from './militaryEvents';
import { calculateMilitaryExtraDuty } from './militaryExtraDuty';
import { calculateMilitaryExtraPay, requireRule } from './militaryExtraPay';
import { calculateMilitaryMonthlyIncomeTax } from './militaryIncomeTax';
import { collectMilitaryPendingWarnings, MUNICIPAL_TAX_LABEL } from './militaryPendencies';
import { calculateMilitaryRepresentations } from './militaryRepresentation';
import { calculateMilitaryServiceTime } from './militaryServiceTime';

const HAZARD_DEGREE_LABELS: Record<MilitaryHazardDegree, string> = {
    none: 'Não concedida',
    minimo: 'Grau mínimo',
    medio: 'Grau médio',
    maximo: 'Grau máximo',
};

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

function resolveHazardAmount(
    params: IAgencyCalculationParams,
    rules: MilitaryPayrollRules,
    hazardRule: NonNullable<MilitaryPayrollRules['hazard_pay']['versions'][number]>,
): { degree: MilitaryHazardDegree; degreeLabel: string; cents: number } {
    const explicitDegree = params.militaryHazardDegree;
    if (explicitDegree === 'none') return { degree: 'none', degreeLabel: HAZARD_DEGREE_LABELS.none, cents: 0 };
    if (explicitDegree) {
        const value = hazardRule.degrees?.[explicitDegree] ?? (explicitDegree === 'maximo' ? hazardRule.amount : undefined);
        if (value === undefined || !Number.isFinite(value)) throw new Error(`${rules.hazard_pay.label}: grau "${explicitDegree}" não cadastrado para a competência.`);
        return { degree: explicitDegree, degreeLabel: HAZARD_DEGREE_LABELS[explicitDegree], cents: roundHalfUpToCents(value) };
    }
    if (!(params.militaryHazardPay ?? rules.hazard_pay.default_enabled)) return { degree: 'none', degreeLabel: HAZARD_DEGREE_LABELS.none, cents: 0 };
    const defaultDegree: Exclude<MilitaryHazardDegree, 'none'> = hazardRule.default_degree && hazardRule.default_degree !== 'none' ? hazardRule.default_degree : 'maximo';
    return { degree: defaultDegree, degreeLabel: HAZARD_DEGREE_LABELS[defaultDegree], cents: roundHalfUpToCents(hazardRule.degrees?.[defaultDegree] ?? hazardRule.amount) };
}

function calculateProLabore(params: IAgencyCalculationParams, rules: MilitaryPayrollRules, salaryCents: number) {
    if (!params.militaryFunction) return undefined;
    const config = rules.pro_labore;
    if (!config || !config.cargos.includes(params.cargo)) {
        throw new Error('Esta função não se aplica ao posto ou graduação informado.');
    }
    const rule = requireRule(config.versions, params.competencia ?? '', config.label);
    const selected = rule.functions.find(item => item.code === params.militaryFunction);
    if (!selected) {
        throw new Error(`${config.label}: função "${params.militaryFunction}" não prevista no art. 6º da LC nº 731/1993 para esta competência.`);
    }
    const amountCents = roundHalfUpToCents(mulDecimal(divDecimal(salaryCents, 100), selected.rate));
    const pensionIncluded = params.militaryProLaboreInPension ?? config.pension_contribution_default ?? true;
    const pensionPremise = pensionIncluded
        ? 'Incluído na base da SPPREV (premissa condicional: regime/opção/incorporabilidade).'
        : 'Excluído da base da SPPREV (premissa condicional: parcela não incorporável/sem opção contributiva).';
    return {
        amountCents,
        memory: {
            label: config.label,
            functionCode: selected.code,
            functionLabel: selected.label,
            rate: selected.rate,
            amount: centsToCurrency(amountCents),
            pensionIncluded,
            pensionPremise,
            source: rule.source,
        },
    };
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

    const hazardRule = requireRule(rules.hazard_pay.versions, competence, rules.hazard_pay.label);
    const pensionRule = requireRule(rules.pension.versions, competence, rules.pension.label);
    const medicalRule = requireRule(rules.medical_assistance.versions, competence, rules.medical_assistance.label);
    if (!hasConfirmedMonthlyIncomeTaxTable(config, params.tabelaIR, competence)) {
        throw new Error('Não foi possível confirmar a vigência da tabela de IR mensal. Confira o mês e o ano.');
    }

    const salary = getPeriodData(params.periodo, config).salario[params.cargo]?.[params.padrao];
    if (!salary || !Number.isFinite(salary)) throw new Error('Padrão não cadastrado para o posto ou graduação.');
    const gratification = resolveSecondaryGratificationForParams(params, salary, config);
    const rankMeta = rankVersion?.padrao_labels?.[params.padrao];
    const padraoDisplay = rankMeta
        ? { key: params.padrao, label: rankMeta.label, standardCode: rankMeta.standardCode, ...(rankMeta.note ? { note: rankMeta.note } : {}) }
        : undefined;

    const medicalOn = params.militaryMedicalAssistance ?? rules.medical_assistance.default_enabled;
    const salaryCents = roundHalfUpToCents(salary);
    const gratificationCents = roundHalfUpToCents(gratification.amount);
    const hazard = resolveHazardAmount(params, rules, hazardRule);
    const hazardCents = hazard.cents;
    const proLabore = calculateProLabore(params, rules, salaryCents);
    const proLaboreCents = proLabore?.amountCents ?? 0;
    const proLaboreInPension = proLabore ? Boolean(proLabore.memory.pensionIncluded) : true;
    const fixedCents = sumClosedCents([salaryCents, gratificationCents, proLaboreCents]);
    // 3B antes dos temporais: somente décimos incorporados (GRI até 13/11/2019) compõem ATS e sexta-parte.
    const representation = calculateMilitaryRepresentations(params.militaryRepresentations, rules, competence, params.padrao);
    const serviceTime = calculateMilitaryServiceTime(
        params,
        rules,
        fixedCents,
        hazardCents,
        representation?.incorporatedForTemporalsCents ?? 0,
    );
    const atsCents = roundHalfUpToCents(serviceTime?.amount ?? 0);
    const sixthCents = roundHalfUpToCents(serviceTime?.sixthAmount ?? 0);
    const grossCents = sumClosedCents([fixedCents, hazardCents, atsCents, sixthCents]);
    const gross = centsToCurrency(grossCents);

    const captainStandardValue = Number(
        getPeriodData(params.periodo, config).salario[rules.teaching_and_exams?.reference_cargo ?? 'oficial']?.[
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
        captainStandardValue,
        monthlyRemunerationBaseCents: grossCents,
        representation,
    });

    const ceiling = calculateMilitaryCeiling(config, competence, {
        vencimento: centsToCurrency(salaryCents),
        gaj: centsToCurrency(gratificationCents),
        proLabore: centsToCurrency(proLaboreCents),
        insalubridade: centsToCurrency(hazardCents),
        quinquenios: centsToCurrency(atsCents),
        sextaParte: centsToCurrency(sixthCents),
        ...(entrega3.ceilingComponents.compensacaoOrganica > 0 ? { compensacaoOrganica: entrega3.ceilingComponents.compensacaoOrganica } : {}),
        ...(entrega3.ceilingComponents.representacaoMensal > 0 ? { representacaoMensal: entrega3.ceilingComponents.representacaoMensal } : {}),
        ...(entrega3.ceilingComponents.aulasPm > 0 ? { aulasPm: entrega3.ceilingComponents.aulasPm } : {}),
    });
    const abateCents = roundHalfUpToCents(ceiling?.amount ?? 0);

    // Bases independentes por rubrica (SPPREV, CBPM, IRRF).
    // Representação não incorporada nunca compõe a CBPM (Lei nº 452/1974, art. 31, § 3º).
    let manualCreditCents = 0;
    let manualDebitCents = 0;
    let manualPensionCents = 0;
    let manualMedicalCents = 0;
    let manualIrCents = 0;
    const manualRubricsMemory: MilitaryManualRubricMemory[] = [];
    const manualCreditParcels: MilitaryEventParcel[] = [];
    const manualDebitParcels: MilitaryEventParcel[] = [];

    for (const entry of params.militaryManualRubrics ?? []) {
        const value = Number(entry.valor);
        if (!Number.isFinite(value) || value <= 0) continue;
        const amountCents = roundHalfUpToCents(value);
        const label = entry.descricao.trim() || (entry.tipo === 'C' ? 'Crédito avulso' : 'Desconto avulso');
        const isCredit = entry.tipo === 'C';
        const isRepresentation = isCredit && entry.categoria === 'representacao_nao_incorporada';
        const incideIR = isCredit && Boolean(entry.incideIR);
        const incidePrevidencia = isCredit && Boolean(entry.incidePrevidencia);
        const incideAssistenciaMedica = isCredit && !isRepresentation && Boolean(entry.incideAssistenciaMedica);

        if (isCredit) {
            manualCreditCents = sumClosedCents([manualCreditCents, amountCents]);
            if (incidePrevidencia) manualPensionCents = sumClosedCents([manualPensionCents, amountCents]);
            if (incideAssistenciaMedica) manualMedicalCents = sumClosedCents([manualMedicalCents, amountCents]);
            if (incideIR) manualIrCents = sumClosedCents([manualIrCents, amountCents]);
            manualCreditParcels.push(makeEventParcel(entry.id, label, 'C', amountCents));
        } else {
            manualDebitCents = sumClosedCents([manualDebitCents, amountCents]);
            manualDebitParcels.push(makeEventParcel(entry.id, label, 'D', amountCents));
        }
        manualRubricsMemory.push({
            id: entry.id,
            tipo: entry.tipo,
            label,
            amount: centsToCurrency(amountCents),
            ...(entry.categoria ? { categoria: entry.categoria } : {}),
            incideIR,
            incidePrevidencia,
            incideAssistenciaMedica,
        });
    }

    // Previdência, assistência médica e IRRF incidem sobre o que sobra depois do abate (STF, Tema 639).
    const duty = calculateMilitaryExtraDuty(params, rules);
    const dejemGrossCents = roundHalfUpToCents(duty?.dejemGrossAmount ?? 0);
    const dejemTaxableCents = roundHalfUpToCents(duty?.dejemTaxableAmount ?? 0);

    const taxableCents = grossCents - abateCents;
    const proLaborePensionExclusionCents = proLabore && !proLaboreInPension ? proLaboreCents : 0;
    const pensionBaseCents = Math.max(
        0,
        sumClosedCents([taxableCents, -proLaborePensionExclusionCents, manualPensionCents, entrega3.spprevBaseCents]),
    );
    const medicalBaseCents = medicalOn
        ? Math.max(0, sumClosedCents([taxableCents, manualMedicalCents, entrega3.cbpmBaseCents]))
        : 0;
    // DEJEM (PUIL 022/TJSP) integra somente a base do IRRF mensal ordinário (sem SPPREV e sem CBPM).
    const irBaseWithoutDejemCents = Math.max(0, sumClosedCents([taxableCents, manualIrCents, entrega3.irrfBaseCents]));
    const irBaseCents = Math.max(0, sumClosedCents([irBaseWithoutDejemCents, dejemTaxableCents]));

    const pensionBase = centsToCurrency(pensionBaseCents);
    const medicalBase = centsToCurrency(medicalBaseCents);
    const irBase = centsToCurrency(irBaseCents);

    const pensionCents = roundHalfUpToCents(mulDecimal(divDecimal(pensionBaseCents, 100), pensionRule.rate));
    const medicalCents = medicalOn
        ? roundHalfUpToCents(mulDecimal(divDecimal(medicalBaseCents, 100), medicalRule.rate))
        : 0;
    const dependentsCount = Math.max(0, Math.floor(params.dependents || 0));
    const dependentsCents = roundHalfUpToCents(mulDecimal(dependentsCount, config.values?.deducao_dep || 0));
    const dependents = centsToCurrency(dependentsCents);

    const { taxCents, memory: irMensalMemory } = calculateMilitaryMonthlyIncomeTax(
        params,
        irBaseCents,
        pensionCents,
        dependentsCents,
    );

    if (duty && dejemGrossCents > 0) {
        if (dejemTaxableCents > 0) {
            const withoutDejem = calculateMilitaryMonthlyIncomeTax(
                params,
                irBaseWithoutDejemCents,
                pensionCents,
                dependentsCents,
            );
            const deltaIrrfCents = taxCents - withoutDejem.taxCents;
            const redutorWithoutCents = roundHalfUpToCents(withoutDejem.memory.redutorValor);
            const redutorWithCents = roundHalfUpToCents(irMensalMemory.redutorValor);
            const deltaNetCents = dejemGrossCents - deltaIrrfCents;

            duty.dejemTaxImpact = {
                dejemGross: centsToCurrency(dejemGrossCents),
                irrfWithoutDejem: centsToCurrency(withoutDejem.taxCents),
                irrfWithDejem: centsToCurrency(taxCents),
                deltaIrrf: centsToCurrency(deltaIrrfCents),
                redutorWithoutDejem: centsToCurrency(redutorWithoutCents),
                redutorWithDejem: centsToCurrency(redutorWithCents),
                deltaRedutor: centsToCurrency(redutorWithCents - redutorWithoutCents),
                deltaNet: centsToCurrency(deltaNetCents),
                judicialExemption: false,
            };
            irMensalMemory.dejemImpact = {
                dejemGross: centsToCurrency(dejemGrossCents),
                irrfSemDejem: centsToCurrency(withoutDejem.taxCents),
                irrfComDejem: centsToCurrency(taxCents),
                acrescimoIrrf: centsToCurrency(deltaIrrfCents),
                redutorSemDejem: centsToCurrency(redutorWithoutCents),
                redutorComDejem: centsToCurrency(redutorWithCents),
                ganhoLiquidoIncremental: centsToCurrency(deltaNetCents),
            };
        } else {
            duty.dejemTaxImpact = {
                dejemGross: centsToCurrency(dejemGrossCents),
                irrfWithoutDejem: centsToCurrency(taxCents),
                irrfWithDejem: centsToCurrency(taxCents),
                deltaIrrf: 0,
                redutorWithoutDejem: irMensalMemory.redutorValor,
                redutorWithDejem: irMensalMemory.redutorValor,
                deltaRedutor: 0,
                deltaNet: centsToCurrency(dejemGrossCents),
                judicialExemption: true,
            };
            irMensalMemory.dejemImpact = {
                dejemGross: centsToCurrency(dejemGrossCents),
                irrfSemDejem: centsToCurrency(taxCents),
                irrfComDejem: centsToCurrency(taxCents),
                acrescimoIrrf: 0,
                redutorSemDejem: irMensalMemory.redutorValor,
                redutorComDejem: irMensalMemory.redutorValor,
                ganhoLiquidoIncremental: centsToCurrency(dejemGrossCents),
                excecaoJudicial: true,
            };
        }
    }

    const discountsCents = roundHalfUpToCents(Math.max(0, params.discounts || 0));
    const otherDeductionsCents = roundHalfUpToCents(Math.max(0, params.otherDeductions || 0));
    const otherCents = sumClosedCents([discountsCents, otherDeductionsCents, manualDebitCents]);
    const withheldCents = roundHalfUpToCents(duty?.withheldIncomeTax ?? 0);

    const extra = calculateMilitaryExtraPay(params, rules, {
        grossCents: taxableCents,
        fullCents: grossCents,
        hazardCents,
        proLaboreCents,
        pensionRate: pensionRule.rate,
        pensionSource: pensionRule.source,
        dependents,
    });
    const extraCreditCents = sumClosedCents((extra?.lines ?? []).map(line => roundHalfUpToCents(line.credit ?? 0)));
    const extraDebitCents = sumClosedCents((extra?.lines ?? []).map(line => roundHalfUpToCents(line.debit ?? 0)));
    const debitCents = sumClosedCents([abateCents, pensionCents, medicalCents, taxCents, otherCents, withheldCents, extraDebitCents]);
    const dutyCents = sumClosedCents((duty?.lines ?? []).map(line => roundHalfUpToCents(line.credit)));
    const benefitCents = sumClosedCents([
        ...(duty?.lines ?? []).map(line => (line.benefit ? roundHalfUpToCents(line.credit) : 0)),
        entrega3.benefitCents,
    ]);
    const creditCents = sumClosedCents([grossCents, manualCreditCents, extraCreditCents, dutyCents, entrega3.creditCents]);

    const monthlyParcels: MilitaryEventParcel[] = [
        makeEventParcel('padrao', `${gratification.model.baseLabel ?? 'Padrão'} (${padraoDisplay?.label ?? params.padrao})`, 'C', salaryCents),
        ...(gratificationCents > 0 ? [makeEventParcel('retp', gratification.model.gratificationLabel ?? 'RETP', 'C', gratificationCents)] : []),
        ...(proLaboreCents > 0 ? [makeEventParcel('pro_labore', proLabore!.memory.label, 'C', proLaboreCents)] : []),
        ...(hazardCents > 0 ? [makeEventParcel('insalubridade', rules.hazard_pay.label, 'C', hazardCents)] : []),
        ...(atsCents > 0 ? [makeEventParcel('quinquenio', serviceTime!.label, 'C', atsCents)] : []),
        ...(sixthCents > 0 ? [makeEventParcel('sexta_parte', serviceTime!.sixthLabel, 'C', sixthCents)] : []),
        ...entrega3.parcels,
        ...(duty?.lines ?? []).map((line, index) => makeEventParcel(`extra_${index}`, line.label, 'C', roundHalfUpToCents(line.credit))),
        ...manualCreditParcels,
        ...(abateCents > 0 ? [makeEventParcel('abate_teto', ceiling!.label, 'D', abateCents)] : []),
        ...(pensionCents > 0 ? [makeEventParcel('spprev', rules.pension.label, 'D', pensionCents)] : []),
        ...(medicalCents > 0 ? [makeEventParcel('cbpm', rules.medical_assistance.label, 'D', medicalCents)] : []),
        ...(taxCents > 0 ? [makeEventParcel('irrf', 'IRRF', 'D', taxCents)] : []),
        ...(discountsCents + otherDeductionsCents > 0 ? [makeEventParcel('outros_descontos', 'Outros descontos em folha', 'D', discountsCents + otherDeductionsCents)] : []),
        ...(withheldCents > 0 ? [makeEventParcel('ir_municipal', MUNICIPAL_TAX_LABEL, 'D', withheldCents)] : []),
        ...manualDebitParcels,
    ];

    const bases = { spprev: pensionBase, cbpm: medicalBase, irrf: irBase, ...(ceiling ? { ceiling: ceiling.base } : {}) };
    const events = buildMilitaryEventsMemory({
        competence,
        payMode: params.militaryPayMode ?? 'mensal',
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
        extra,
    });

    const pendingWarnings = collectMilitaryPendingWarnings(entrega3.memory, duty);

    const memory: MilitaryPayrollMemory = {
        competence,
        ...(padraoDisplay ? { padraoDisplay } : {}),
        hazardPay: {
            label: rules.hazard_pay.label,
            amount: centsToCurrency(hazardCents),
            degree: hazard.degree,
            degreeLabel: hazard.degreeLabel,
            source: hazardRule.source,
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
        extra,
        duty,
        ceiling,
        ...(entrega3.memory ? { entrega3: entrega3.memory } : {}),
        ...(manualRubricsMemory.length ? { manualRubrics: manualRubricsMemory } : {}),
        ...(pendingWarnings.length ? { pendingWarnings } : {}),
    };

    return {
        netSalary: centsToCurrency(creditCents - debitCents),
        totalGross: centsToCurrency(creditCents),
        totalDeductions: centsToCurrency(debitCents),
        totalBenefits: centsToCurrency(benefitCents),
        incomeTaxMemory: {
            mensal: irMensalMemory,
            ...(extra?.incomeTax && params.militaryPayMode === 'natalina_2' ? { thirteenth: extra.incomeTax } : {}),
            ...(extra?.incomeTax && params.militaryPayMode === 'ferias' ? { vacation: extra.incomeTax } : {}),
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
