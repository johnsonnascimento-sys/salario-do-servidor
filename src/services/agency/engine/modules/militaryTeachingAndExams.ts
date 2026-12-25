import type {
    MilitaryExamBoardInput,
    MilitaryExamCommissionInput,
    MilitaryPayrollRules,
    MilitaryTeachingAndExamsMemory,
    MilitaryTeachingClassInput,
} from '../../../../types/militaryPayroll';
import { centsToCurrency, mulDecimal, roundHalfUpToCents, sumClosedCents } from '../decimalPrecision';
import { requireRule } from './militaryRules';

export interface TeachingAndExamsCalculationResult {
    totalAmountCents: number;
    classesSpprevBaseCents: number;
    classesCbpmBaseCents: number;
    classesIrrfBaseCents: number;
    classesCeilingBaseCents: number;
    /** Bancas e comissões na base do IRRF do mês. */
    examsIrrfBaseCents: number;
    pendingItems: Array<{ code: string; rubric: string; message: string }>;
    memory: MilitaryTeachingAndExamsMemory;
}

const examSuffix = (examName: string) => examName.trim() ? ` (${examName.trim()})` : '';

/** O limite de horas é por designação: sem o identificador não há como conferi-lo. */
function requireDesignation(value: string | undefined, kind: string, examName: string): string {
    const id = String(value ?? '').trim();
    if (!id) throw new Error(`${kind}${examSuffix(examName)}: informe o identificador da designação.`);
    return id;
}

/** "D1", "d1" e " d1 " são a mesma designação. Conserva a grafia do primeiro lançamento. */
function createDesignationRegistry() {
    const labels = new Map<string, string>();
    return (value: string | undefined, kind: string, examName: string): string => {
        const id = requireDesignation(value, kind, examName);
        const key = id.replace(/\s+/g, ' ').toLocaleUpperCase('pt-BR');
        if (!labels.has(key)) labels.set(key, id);
        return labels.get(key)!;
    };
}

/** Fora de ATS, sexta-parte e incorporação: Decreto nº 38.542/1994, art. 4º. O restante segue a confirmar. */
const EXAM_PENDING_INCIDENCES = ['13º', '1/3 férias', 'IRRF', 'SPPREV', 'CBPM', 'teto'];

/** Calcula a chave ISO da semana (AAAA-Www) para agrupar aulas na semana sem criar teto mensal artificial. */
export function isoWeekKey(dateStr: string): string {
    const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dateStr.trim());
    if (!match) throw new Error(`Data inválida para lançamento de aula/banca/comissão: "${dateStr}". Use AAAA-MM-DD.`);
    const d = new Date(Date.UTC(Number(match[1]), Number(match[2]) - 1, Number(match[3])));
    const dayNum = d.getUTCDay() || 7;
    d.setUTCDate(d.getUTCDate() + 4 - dayNum);
    const yearStart = new Date(Date.UTC(d.getUTCFullYear(), 0, 1));
    const weekNo = Math.ceil((((d.getTime() - yearStart.getTime()) / 86_400_000) + 1) / 7);
    return `${d.getUTCFullYear()}-W${String(weekNo).padStart(2, '0')}`;
}

/**
 * Entrega 3C — Aulas, Bancas e Comissões (LC nº 731/1993, art. 9º; LC nº 1.249/2014;
 * Decreto nº 38.542/1994, art. 3º — Pendência P-04).
 *
 * - Usa o padrão de Capitão (PM 13) na competência independentemente do posto do beneficiário.
 * - Aulas: soma semanal (<= 10 h/a por semana, sem teto mensal artificial de 40 h/a),
 *   sem RETP/ATS/sexta, alerta pós-2019 SPPREV e sem gerar/suprimir 1/30 automaticamente.
 * - Bancas e Comissões: exigem designação pelo Comandante-Geral, limite de 10 h/a por designação,
 *   impedem duplicação das mesmas horas entre banca e comissão e JAMAIS herdam incidências de aulas.
 */
export function calculateMilitaryTeachingAndExams(
    classes: MilitaryTeachingClassInput[] | undefined,
    boards: MilitaryExamBoardInput[] | undefined,
    commissions: MilitaryExamCommissionInput[] | undefined,
    rules: MilitaryPayrollRules,
    competence: string,
    captainStandardValue: number,
    medicalOn: boolean,
): TeachingAndExamsCalculationResult | undefined {
    const cls = classes ?? [];
    const brd = boards ?? [];
    const com = commissions ?? [];
    if (cls.length === 0 && brd.length === 0 && com.length === 0) return undefined;

    const config = rules.teaching_and_exams;
    if (!config) throw new Error('Regras de aulas, bancas e comissões não configuradas para esta folha.');
    const rule = requireRule(config.versions, competence, config.label);
    if (!Number.isFinite(captainStandardValue) || captainStandardValue <= 0) {
        throw new Error(`${config.label}: padrão PM 13 (Capitão) não encontrado para a competência ${competence}.`);
    }

    const pendingItems: Array<{ code: string; rubric: string; message: string }> = [];

    // --- 1. Aulas em cursos da PM ---
    const classItems: MilitaryTeachingAndExamsMemory['classes']['items'] = [];
    const weeklyTotals: Record<string, number> = {};
    const classNotes: string[] = [];
    let classesTotalHours = 0;
    let classesTotalCents = 0;
    let classesSpprevBaseCents = 0;
    let classesIrrfBaseCents = 0;
    let classesCeilingBaseCents = 0;
    let classesCbpmBaseCents = 0;

    for (const item of cls) {
        const hours = Number(item.hours);
        if (!Number.isFinite(hours) || hours <= 0) {
            throw new Error(`Aulas PM (${item.courseName}): quantidade de horas-aula inválida.`);
        }
        const levelDef = rule.levels[item.level];
        if (!levelDef) throw new Error(`Aulas PM: nível de curso inválido (${item.level}).`);
        const week = isoWeekKey(item.date);
        weeklyTotals[week] = (weeklyTotals[week] ?? 0) + hours;
        if (weeklyTotals[week] > rule.max_weekly_class_hours) {
            throw new Error(
                `Aulas PM: limite semanal excedido na semana ${week} (${weeklyTotals[week]} h/a; máximo ${rule.max_weekly_class_hours} h/a por semana para a ativa).`,
            );
        }
        const rawUnit = mulDecimal(captainStandardValue, levelDef.rate);
        const unitCents = roundHalfUpToCents(rawUnit);
        // Política decimal exata: fecha no total do lançamento uma única vez.
        const amountCents = roundHalfUpToCents(mulDecimal(rawUnit, hours));
        classesTotalHours += hours;
        classesTotalCents = sumClosedCents([classesTotalCents, amountCents]);
        classesIrrfBaseCents = sumClosedCents([classesIrrfBaseCents, amountCents]);
        classesCeilingBaseCents = sumClosedCents([classesCeilingBaseCents, amountCents]);
        if (item.spprevIncluded !== false) {
            classesSpprevBaseCents = sumClosedCents([classesSpprevBaseCents, amountCents]);
        }
        if (medicalOn) {
            classesCbpmBaseCents = sumClosedCents([classesCbpmBaseCents, amountCents]);
        }
        classItems.push({
            id: item.id,
            date: item.date,
            isoWeek: week,
            courseName: item.courseName,
            level: item.level,
            hours,
            unitValue: centsToCurrency(unitCents),
            amount: centsToCurrency(amountCents),
        });
    }
    if (cls.length > 0) {
        classNotes.push(
            'Aulas em cursos da PM: base PM 13 (Capitão), sem RETP, ATS e sexta-parte; entra no 13º como parcela variável.',
        );
        classNotes.push(
            'Controvérsia pós-nov/2019 (Apelação TJSP 1149897-52.2025.8.26.0053): conferir incidência de SPPREV e não conceder/suprimir 1/30 automaticamente.',
        );
    }

    if (cls.some(item => item.spprevIncluded === undefined)) {
        pendingItems.push({
            code: 'AULAS_SPPREV',
            rubric: 'Aulas em cursos da PM',
            message: 'A SPPREV foi descontada por padrão; a incidência sobre aulas é controvertida e precisa ser conferida.',
        });
    }

    // --- 2. Bancas e Comissões Examinadoras (Pendência P-04) ---
    const slotRegistry = new Map<string, string>();
    const assertNoDuplicateSlot = (
        date: string,
        examName: string,
        slotKey: string | undefined,
        kindLabel: string,
    ) => {
        const key = `${date.trim()}::${examName.trim().toLowerCase()}::${String(slotKey ?? '').trim().toLowerCase()}`;
        if (slotKey && slotRegistry.has(key)) {
            throw new Error(
                `Duplicação de horas impedida: ${kindLabel} (${examName}, ${date}, chave "${slotKey}") já registrada em ${slotRegistry.get(key)}.`,
            );
        }
        if (slotKey) slotRegistry.set(key, kindLabel);
    };

    const boardItems: MilitaryTeachingAndExamsMemory['boards']['items'] = [];
    const resolveDesignation = createDesignationRegistry();
    const boardDesignationTotals: Record<string, number> = {};
    let boardsTotalHours = 0;
    let boardsTotalCents = 0;

    for (const item of brd) {
        if (!String(item.commanderGeneralDesignation ?? '').trim()) {
            throw new Error(`Banca examinadora${examSuffix(item.examName)}: exige ato de designação pelo Comandante-Geral.`);
        }
        const hours = Number(item.hours);
        if (!Number.isFinite(hours) || hours <= 0) {
            throw new Error(`Banca examinadora (${item.examName}): quantidade de horas inválida.`);
        }
        const levelDef = rule.levels[item.level];
        if (!levelDef) throw new Error(`Banca examinadora: nível inválido (${item.level}).`);
        assertNoDuplicateSlot(item.date, item.examName, item.activitySlotKey, 'banca examinadora');

        const desigId = resolveDesignation(item.designationId, 'Banca examinadora', item.examName);
        boardDesignationTotals[desigId] = (boardDesignationTotals[desigId] ?? 0) + hours;
        if (boardDesignationTotals[desigId] > rule.max_designation_exam_hours) {
            throw new Error(
                `Banca examinadora: limite de ${rule.max_designation_exam_hours} h/a excedido na designação "${desigId}" (${boardDesignationTotals[desigId]} h/a; Decreto nº 38.542/1994, art. 3º).`,
            );
        }
        const rawUnit = mulDecimal(captainStandardValue, levelDef.rate);
        const amountCents = roundHalfUpToCents(mulDecimal(rawUnit, hours));
        boardsTotalHours += hours;
        boardsTotalCents = sumClosedCents([boardsTotalCents, amountCents]);
        boardItems.push({
            id: item.id,
            date: item.date,
            examName: item.examName,
            designationId: desigId,
            hours,
            unitValue: centsToCurrency(roundHalfUpToCents(rawUnit)),
            amount: centsToCurrency(amountCents),
        });
    }

    const commissionItems: MilitaryTeachingAndExamsMemory['commissions']['items'] = [];
    const commissionDesignationTotals: Record<string, number> = {};
    let commissionsTotalHours = 0;
    let commissionsTotalCents = 0;

    for (const item of com) {
        if (!String(item.commanderGeneralDesignation ?? '').trim()) {
            throw new Error(`Comissão examinadora${examSuffix(item.examName)}: exige ato de designação pelo Comandante-Geral.`);
        }
        const hours = Number(item.hours);
        if (!Number.isFinite(hours) || hours <= 0) {
            throw new Error(`Comissão examinadora (${item.examName}): quantidade de horas inválida.`);
        }
        const levelDef = rule.levels[item.level];
        if (!levelDef) throw new Error(`Comissão examinadora: nível inválido (${item.level}).`);
        assertNoDuplicateSlot(item.date, item.examName, item.activitySlotKey, 'comissão examinadora');

        const desigId = resolveDesignation(item.designationId, 'Comissão examinadora', item.examName);
        commissionDesignationTotals[desigId] = (commissionDesignationTotals[desigId] ?? 0) + hours;
        if (commissionDesignationTotals[desigId] > rule.max_designation_exam_hours) {
            throw new Error(
                `Comissão examinadora: limite de ${rule.max_designation_exam_hours} h/a excedido na designação "${desigId}" (${commissionDesignationTotals[desigId]} h/a; Decreto nº 38.542/1994, art. 3º).`,
            );
        }
        const rawUnit = mulDecimal(captainStandardValue, levelDef.rate);
        const amountCents = roundHalfUpToCents(mulDecimal(rawUnit, hours));
        commissionsTotalHours += hours;
        commissionsTotalCents = sumClosedCents([commissionsTotalCents, amountCents]);
        commissionItems.push({
            id: item.id,
            date: item.date,
            examName: item.examName,
            designationId: desigId,
            activity: item.activity,
            hours,
            unitValue: centsToCurrency(roundHalfUpToCents(rawUnit)),
            amount: centsToCurrency(amountCents),
        });
    }

    const examsTaxable = rule.exam_taxable === true;
    const examPending = EXAM_PENDING_INCIDENCES.filter(item => item !== 'IRRF' || !examsTaxable);
    const describeExams = (rubric: string, active: boolean): string[] => {
        if (!active) return [];
        pendingItems.push({
            code: rule.exam_pending_id,
            rubric,
            message: examsTaxable
                ? `Incluídas no IRRF do mês (Lei nº 7.713/1988, art. 3º, § 4º), sem SPPREV, CBPM e teto, porque essas incidências não estão confirmadas (NC: ${examPending.join(', ')}). O líquido pode ser menor.`
                : `Incluídas no líquido sem IRRF, SPPREV, CBPM e teto, porque as incidências não estão confirmadas (NC: ${examPending.join(', ')}). O líquido pode ser menor.`,
        });
        return [
            `${rubric}: não se incorporam, e nenhuma vantagem incide sobre elas (Decreto nº 38.542/1994, art. 4º): sem quinquênio nem sexta-parte.`,
            `${rule.exam_pending_id}: as regras de aulas não valem para ${rubric.toLowerCase()}; a confirmar: ${examPending.join(', ')}.`,
        ];
    };
    const boardNotes = describeExams('Bancas examinadoras', brd.length > 0);
    const commissionNotes = describeExams('Comissões examinadoras', com.length > 0);

    const unverifiedOverlap = brd.some(board => com.some(commission =>
        board.date === commission.date
        && board.examName.trim().toLowerCase() === commission.examName.trim().toLowerCase()
        && !(board.activitySlotKey?.trim() && commission.activitySlotKey?.trim())));
    if (unverifiedOverlap) {
        pendingItems.push({
            code: 'SOBREPOSICAO',
            rubric: 'Bancas e comissões',
            message: 'Há banca e comissão no mesmo certame e data sem turno informado: não foi possível conferir horas duplicadas.',
        });
    }

    return {
        totalAmountCents: sumClosedCents([classesTotalCents, boardsTotalCents, commissionsTotalCents]),
        classesSpprevBaseCents,
        classesCbpmBaseCents,
        classesIrrfBaseCents,
        classesCeilingBaseCents,
        examsIrrfBaseCents: examsTaxable ? sumClosedCents([boardsTotalCents, commissionsTotalCents]) : 0,
        pendingItems,
        memory: {
            referencePadrao: config.reference_padrao,
            referenceValue: captainStandardValue,
            classes: {
                items: classItems,
                totalHours: classesTotalHours,
                totalAmount: centsToCurrency(classesTotalCents),
                weeklyTotals,
                spprevBase: centsToCurrency(classesSpprevBaseCents),
                cbpmBase: centsToCurrency(classesCbpmBaseCents),
                irrfBase: centsToCurrency(classesIrrfBaseCents),
                ceilingBase: centsToCurrency(classesCeilingBaseCents),
                eligibleForThirteenthVariable: cls.length > 0,
                incorporationGenerated: false,
                notes: classNotes,
            },
            boards: {
                items: boardItems,
                totalHours: boardsTotalHours,
                totalAmount: centsToCurrency(boardsTotalCents),
                designationTotals: boardDesignationTotals,
                pendingId: rule.exam_pending_id,
                pendingIncidences: brd.length > 0 ? examPending : [],
                irrfIncluded: examsTaxable,
                notes: boardNotes,
            },
            commissions: {
                items: commissionItems,
                totalHours: commissionsTotalHours,
                totalAmount: centsToCurrency(commissionsTotalCents),
                designationTotals: commissionDesignationTotals,
                pendingId: rule.exam_pending_id,
                pendingIncidences: com.length > 0 ? examPending : [],
                irrfIncluded: examsTaxable,
                notes: commissionNotes,
            },
            source: rule.source,
            decreeSource: rule.decree_source,
            ...(examsTaxable && rule.exam_tax_source ? { examTaxSource: rule.exam_tax_source } : {}),
        },
    };
}
