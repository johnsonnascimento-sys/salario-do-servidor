import type {
    MilitaryPayrollRules,
    MilitaryResultsBonusInput,
    MilitaryResultsBonusMemory,
} from '../../../../types/militaryPayroll';
import { centsToCurrency, mulDecimal, roundHalfUpToCents, sumClosedCents } from '../decimalPrecision';
import { resolveResultsBonusRule } from './militaryRules';
import { resolveUbvForCompetence } from './militaryFiscalUnits';

export interface ResultsBonusCalculationResult {
    totalAmountCents: number;
    irrfBaseCents: number;
    pendingItems: Array<{ code: string; rubric: string; message: string }>;
    memory: MilitaryResultsBonusMemory;
}

const BR_PENDING_INCIDENCES = ['CBPM', 'teto'];

/**
 * Entrega 3D — Bonificação por Resultados (BR).
 * LC nº 1.245/2014, arts. 2º e 8º–10; Decreto nº 70.482/2026 (exercício 2025); PUIL 015/TJSP.
 *
 * - Distingue exercício avaliado, bimestre e competência de pagamento; bloqueia exercício sem ato.
 * - Depois do fim do último ato, projeta com as cotas dele, se a configuração permitir, com ressalva.
 * - Cotas: 6 × 20 UBVs = 120 UBVs/ano (ou 30/180 UBVs no regime adicional comprovado, sem somar tetos).
 * - Participação mínima de 2/3 (exceção: licença-saúde ligada à atividade policial).
 * - Exclui quem recebe vantagem de mesma natureza (art. 10, I); sem resposta, calcula com ressalva.
 * - Exclui formação inicial e lotação em assessoria com gratificação específica
 *   (GRI isolada em 3B NÃO prova essa lotação).
 * - Tributável no IRRF (PUIL 015/TJSP); sem SPPREV e sem reflexos em 13º, férias ou licença-prêmio.
 * - CBPM e teto mantidos sinalizados como NC conforme matriz.
 */
export function calculateMilitaryResultsBonus(
    entries: MilitaryResultsBonusInput[] | undefined,
    rules: MilitaryPayrollRules,
    competence: string,
): ResultsBonusCalculationResult | undefined {
    if (!entries || entries.length === 0) return undefined;
    const config = rules.results_bonus;
    if (!config) throw new Error('Bonificação por Resultados (BR) não configurada para esta folha.');
    const resolved = resolveResultsBonusRule(config, competence);
    if (!resolved) throw new Error(`${config.label}: não há regra cadastrada para a competência ${competence || 'informada'}.`);
    const { rule, projected } = resolved;
    const ubv = resolveUbvForCompetence(rules, competence);

    const items: MilitaryResultsBonusMemory['items'] = [];
    const pendingItems: Array<{ code: string; rubric: string; message: string }> = [];
    const notes: string[] = [];
    let totalAmountCents = 0;
    // Os limites valem para a soma das cotas, não para cada lançamento.
    const bimesterUbvs: Record<string, number> = {};
    // O teto anual é de cada exercício avaliado: na projeção, a folha pode ter cotas de mais de um.
    const currentYearUbvs: Record<number, number> = {};
    const previousUbvs: Record<number, number> = {};
    const standardUbvs: Record<string, number> = {};
    const additionalBimesters = new Set<string>();

    const minRatio = rule.min_participation_numerator / rule.min_participation_denominator;
    const minLabel = `${rule.min_participation_numerator}/${rule.min_participation_denominator}`;

    // Quem recebe o adicional em alguma cota passa ao teto anual dele; os tetos não se somam.
    const additionalYears = new Set(entries
        .filter(item => item.additionalRegimeConfirmed && !item.inInitialTraining && !item.inAdvisoryWithSpecificGratification && !item.receivesSameNatureAdvantage)
        .map(item => item.evaluatedYear));
    const paymentYear = Number(competence.slice(0, 4));
    const paymentMonth = Number(competence.slice(5, 7));

    for (const entry of entries) {
        // Na projeção não há ato que diga o exercício: vale o informado, do último ato até o ano do pagamento.
        const validYear = projected
            ? Number.isInteger(entry.evaluatedYear) && entry.evaluatedYear >= rule.evaluated_year && entry.evaluatedYear <= paymentYear
            : entry.evaluatedYear === rule.evaluated_year;
        if (!validYear) {
            throw new Error(projected
                ? `${config.label}: exercício avaliado ${entry.evaluatedYear} fora da projeção para ${competence} (informe de ${rule.evaluated_year} a ${paymentYear}).`
                : `${config.label}: exercício avaliado ${entry.evaluatedYear} sem ato vigente para pagamento em ${competence} (ato ativo cobre o exercício ${rule.evaluated_year}).`,
            );
        }
        if (!Number.isInteger(entry.bimester) || entry.bimester < 1 || entry.bimester > 6) {
            throw new Error(`${config.label}: bimestre inválido (${entry.bimester}; use 1 a 6).`);
        }

        // Na projeção, o exercício do próprio ano só paga bimestre já encerrado.
        if (projected && entry.evaluatedYear === paymentYear && entry.bimester * 2 >= paymentMonth) {
            throw new Error(`${config.label}: o bimestre ${entry.bimester} de ${entry.evaluatedYear} ainda não terminou em ${competence}.`);
        }

        const itemNotes: string[] = [];
        const isAdditional = Boolean(entry.additionalRegimeConfirmed);
        const bimesterCap = isAdditional ? rule.additional_bimester_ubv : rule.standard_bimester_ubv;
        const hasAdditional = additionalYears.has(entry.evaluatedYear);
        const annualCap = hasAdditional ? rule.additional_annual_ubv : rule.standard_annual_ubv;
        const previousAnnualUbvs = Math.max(0, Number(entry.previousAnnualUbvs ?? 0));

        // Exclusões legais (GRI isolada em 3B NÃO prova lotação em assessoria).
        if (entry.inInitialTraining) {
            items.push({
                id: entry.id,
                evaluatedYear: entry.evaluatedYear,
                bimester: entry.bimester,
                paymentCompetence: competence,
                mode: entry.mode,
                ubvsApplied: 0,
                annualCapUbvs: annualCap,
                amount: 0,
                eligible: false,
                pendingIncidences: [...BR_PENDING_INCIDENCES],
                notes: ['Excluída: policial em formação inicial (LC nº 1.245/2014).'],
            });
            continue;
        }
        if (entry.inAdvisoryWithSpecificGratification) {
            items.push({
                id: entry.id,
                evaluatedYear: entry.evaluatedYear,
                bimester: entry.bimester,
                paymentCompetence: competence,
                mode: entry.mode,
                ubvsApplied: 0,
                annualCapUbvs: annualCap,
                amount: 0,
                eligible: false,
                pendingIncidences: [...BR_PENDING_INCIDENCES],
                notes: ['Excluída: lotação em assessoria com gratificação específica confirmada (GRI isolada não prova essa lotação).'],
            });
            continue;
        }

        if (entry.receivesSameNatureAdvantage) {
            items.push({
                id: entry.id,
                evaluatedYear: entry.evaluatedYear,
                bimester: entry.bimester,
                paymentCompetence: competence,
                mode: entry.mode,
                ubvsApplied: 0,
                annualCapUbvs: annualCap,
                amount: 0,
                eligible: false,
                pendingIncidences: [...BR_PENDING_INCIDENCES],
                notes: ['Excluída: quem recebe vantagem de mesma natureza não recebe a BR (LC nº 1.245/2014, art. 10, I).'],
            });
            continue;
        }

        const participationRatio = Number(entry.effectiveDaysRatio);
        if (!Number.isFinite(participationRatio) || participationRatio < 0 || participationRatio > 1) {
            throw new Error(`${config.label}: proporção de participação inválida (${entry.effectiveDaysRatio}; use 0 a 1).`);
        }
        if (participationRatio + 1e-9 < minRatio && !entry.policeActivityHealthLeave) {
            items.push({
                id: entry.id,
                evaluatedYear: entry.evaluatedYear,
                bimester: entry.bimester,
                paymentCompetence: competence,
                mode: entry.mode,
                ubvsApplied: 0,
                annualCapUbvs: annualCap,
                amount: 0,
                eligible: false,
                pendingIncidences: [...BR_PENDING_INCIDENCES],
                notes: [`Não elegível: participação ${(participationRatio * 100).toFixed(1)}% abaixo do mínimo de ${minLabel} (${(minRatio * 100).toFixed(1).replace('.', ',')}%).`],
            });
            continue;
        }
        if (participationRatio + 1e-9 < minRatio && entry.policeActivityHealthLeave) {
            itemNotes.push(`Exceção de licença-saúde ligada à atividade policial aplicada (participação < ${minLabel}).`);
        }

        let currentUbvs = 0;
        let amountCents = 0;
        if (entry.mode === 'ubvs') {
            currentUbvs = Math.max(0, Number(entry.informedUbvs ?? 0));
            amountCents = roundHalfUpToCents(mulDecimal(currentUbvs, ubv.value));
        } else if (entry.mode === 'reais') {
            const reais = Math.max(0, Number(entry.informedReais ?? 0));
            amountCents = roundHalfUpToCents(reais);
            currentUbvs = reais / ubv.value;
        } else {
            const goalIndex = Math.max(0, Number(entry.goalAchievementIndex ?? 0));
            const rawUbvs = mulDecimal(mulDecimal(bimesterCap, goalIndex), participationRatio);
            currentUbvs = bimesterCap * goalIndex * participationRatio;
            amountCents = roundHalfUpToCents(mulDecimal(rawUbvs, ubv.value));
        }

        const bimesterKey = `${entry.evaluatedYear}-${entry.bimester}`;
        bimesterUbvs[bimesterKey] = (bimesterUbvs[bimesterKey] ?? 0) + currentUbvs;
        if (isAdditional) additionalBimesters.add(bimesterKey);
        else standardUbvs[bimesterKey] = (standardUbvs[bimesterKey] ?? 0) + currentUbvs;
        const year = entry.evaluatedYear;
        currentYearUbvs[year] = (currentYearUbvs[year] ?? 0) + currentUbvs;
        // O acumulado informado é o recebido antes desta folha: conta uma vez por exercício.
        previousUbvs[year] = Math.max(previousUbvs[year] ?? 0, previousAnnualUbvs);

        const quotaCap = additionalBimesters.has(bimesterKey) ? rule.additional_bimester_ubv : rule.standard_bimester_ubv;
        if (bimesterUbvs[bimesterKey] > quotaCap + 1e-6 || (standardUbvs[bimesterKey] ?? 0) > rule.standard_bimester_ubv + 1e-6) {
            throw new Error(
                `${config.label}: cota bimestral excedida (${bimesterUbvs[bimesterKey].toFixed(2)} UBVs no bimestre ${entry.bimester}; teto de ${rule.standard_bimester_ubv} UBVs, ou ${rule.additional_bimester_ubv} com o adicional).`,
            );
        }
        if (previousUbvs[year] + currentYearUbvs[year] > annualCap + 1e-6) {
            throw new Error(
                `${config.label}: teto anual excedido (${(previousUbvs[year] + currentYearUbvs[year]).toFixed(2)} UBVs; limite de ${annualCap} UBVs no exercício ${year} ${hasAdditional ? 'com o adicional' : 'no regime padrão'}).`,
            );
        }

        totalAmountCents = sumClosedCents([totalAmountCents, amountCents]);
        itemNotes.push(
            `Exercício ${entry.evaluatedYear}, bimestre ${entry.bimester}, pagamento em ${competence}. Regime ${isAdditional
                ? `adicional (${rule.additional_bimester_ubv}/${rule.additional_annual_ubv} UBVs)`
                : `padrão (${rule.standard_bimester_ubv}/${rule.standard_annual_ubv} UBVs)`}.`,
        );
        items.push({
            id: entry.id,
            evaluatedYear: entry.evaluatedYear,
            bimester: entry.bimester,
            paymentCompetence: competence,
            mode: entry.mode,
            ubvsApplied: Number(currentUbvs.toFixed(4)),
            annualCapUbvs: annualCap,
            amount: centsToCurrency(amountCents),
            eligible: true,
            pendingIncidences: [...BR_PENDING_INCIDENCES],
            notes: itemNotes,
        });
    }

    if (items.some(i => i.eligible)) {
        if (projected) {
            const years = [...new Set(items.filter(item => item.eligible).map(item => item.evaluatedYear))].sort().join(' e ');
            const message = `Projeção: não há ato cadastrado para ${competence.slice(5, 7)}/${competence.slice(0, 4)}. Exercício avaliado ${years}, com as cotas e a participação mínima do ato do exercício ${rule.evaluated_year}. Confira o exercício informado; um novo ato pode mudar os valores.`;
            notes.push(message);
            pendingItems.push({ code: 'BR_PROJECAO', rubric: config.label, message });
        }
        const eligibleIds = new Set(items.filter(item => item.eligible).map(item => item.id));
        if (entries.some(entry => eligibleIds.has(entry.id) && entry.receivesSameNatureAdvantage === undefined)) {
            pendingItems.push({
                code: 'BR_MESMA_NATUREZA',
                rubric: config.label,
                message: 'Informe se você recebe vantagem de mesma natureza. Quem recebe não tem direito à BR (LC nº 1.245/2014, art. 10, I).',
            });
        }
        notes.push(
            'BR tributável no IRRF (PUIL 015/TJSP), sem SPPREV e sem reflexos automáticos em 13º, férias ou licença-prêmio. CBPM e teto mantidos sinalizados como NC.',
        );
        pendingItems.push({
            code: 'NC_BR',
            rubric: config.label,
            message: `Calculada sem CBPM e sem teto, que não estão confirmados (NC: ${BR_PENDING_INCIDENCES.join(', ')}).`,
        });
    }

    return {
        totalAmountCents,
        irrfBaseCents: totalAmountCents,
        pendingItems,
        memory: {
            items,
            totalAmount: centsToCurrency(totalAmountCents),
            irrfBase: centsToCurrency(totalAmountCents),
            spprevBase: 0,
            pendingIncidences: [...BR_PENDING_INCIDENCES],
            notes,
            source: rule.source,
            irrfSource: rule.irrf_source,
            ...(projected ? { projected } : {}),
        },
    };
}
