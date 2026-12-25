import type {
    MilitaryExtraRow,
    MilitaryThirteenthInput,
    MilitaryThirteenthVariableCode,
    MilitaryThirteenthVariableHistory,
    MilitaryThirteenthVariableMemory,
} from '../../../../types/militaryPayroll';
import {
    addDecimal, centsToCurrency, compareDecimal, dec, divDecimal, mulDecimal, roundHalfUpToCents, type ExactDecimal,
} from '../decimalPrecision';
import { isExtraIncluded } from './militaryExtraComposition';
import type { MilitaryExtraPayContext } from './militaryExtraContext';
import type { MilitaryMonthComposition } from './militaryMonthComposition';
import { requireRule } from './militaryRules';
import type { ThirteenthTwelfths } from './militaryThirteenthTwelfths';

const MONTHS_IN_YEAR = 12;
const CODES: MilitaryThirteenthVariableCode[] =
    ['pro_labore', 'insalubridade', 'representacao', 'compensacao_organica', 'aulas', 'substituicao'];

export interface ThirteenthVariablesResult {
    memory: MilitaryThirteenthVariableMemory[];
    /** Variáveis apuradas, inclusive as desmarcadas em "Personalizar cálculo". */
    composition: MilitaryExtraRow[];
    totalCents: number;
    pensionCents: number;
    /** Base da CBPM: tudo, menos representação (Lei nº 452/1974, art. 31, § 3º). */
    medicalCents: number;
    pending: string[];
}

/** Total anual da parcela a valores de referência e a quantidade correspondente. */
function annualTotal(
    code: MilitaryThirteenthVariableCode,
    label: string,
    entries: MilitaryThirteenthVariableHistory[],
    monthlyCents: number,
    maxMonths: number,
    classRate: (level: MilitaryThirteenthVariableHistory['level']) => ExactDecimal,
): { quantity: number; total: ExactDecimal } {
    let quantity = 0;
    let total = dec(0);
    for (const entry of entries) {
        const amount = Number(entry.annualQuantity);
        if (!Number.isFinite(amount) || amount < 0) throw new Error(`13º, ${label}: quantidade do ano inválida.`);
        if (amount === 0) continue;
        quantity += amount;
        const informed = Number(entry.unitValue ?? 0);
        if (!Number.isFinite(informed) || informed < 0) throw new Error(`13º, ${label}: valor mensal inválido.`);
        if (code !== 'aulas' && informed === 0 && monthlyCents === 0) {
            throw new Error(`13º, ${label}: informe o valor mensal atualizado, porque a parcela não está na folha do mês de referência.`);
        }
        const unit = code === 'aulas' ? classRate(entry.level) : informed > 0 ? dec(informed) : divDecimal(monthlyCents, 100);
        total = addDecimal(total, mulDecimal(unit, amount));
    }
    if (code !== 'aulas' && quantity > maxMonths) throw new Error(`13º, ${label}: informe até ${maxMonths} meses, os trabalhados no ano.`);
    return { quantity, total };
}

/**
 * Parcelas variáveis (LC nº 644/1989, art. 1º, §§ 2º e 3º). Ano completo: o maior entre 1/12 da
 * quantidade anual e o recebido no mês de referência. Ano incompleto: só a média, sem novos avos,
 * porque os arts. 2º e 3º remetem aos §§ 1º e 2º, e não ao § 3º.
 */
export function calculateThirteenthVariables(
    input: MilitaryThirteenthInput,
    context: MilitaryExtraPayContext,
    month: MilitaryMonthComposition,
    service: ThirteenthTwelfths,
): ThirteenthVariablesResult {
    const { params, rules } = context;
    const { fixed } = month;
    const classes = month.competence === context.current.competence ? context.classes : undefined;
    const substitution = month.competence === context.current.competence ? context.substitution : undefined;
    const { complete, servedMonths } = service;
    const twelfths = service.countedMonths.length;
    const proLaboreInPension = params.militaryProLaboreInPension ?? rules.pro_labore?.pension_contribution_default ?? true;
    // [rótulo, centavos recebidos no mês de referência, centavos que contribuem para a previdência]
    const parcels: Record<MilitaryThirteenthVariableCode, [string, number, number]> = {
        pro_labore: [rules.pro_labore?.label ?? 'Pro labore', fixed.proLaboreCents, proLaboreInPension ? fixed.proLaboreCents : 0],
        insalubridade: [rules.hazard_pay.label, ...(context.inactive ? [0, 0] as const : [fixed.hazard.cents, fixed.hazard.cents] as const)],
        representacao: ['Representação não incorporada', month.representationCents, month.representationPensionCents],
        compensacao_organica: [rules.organic_compensation?.label ?? 'Compensação orgânica', month.organicCompensationCents, month.organicCompensationCents],
        aulas: ['Aulas em cursos da PM', classes?.amountCents ?? 0, classes?.pensionCents ?? 0],
        substituicao: ['Diferença de substituição', substitution?.cents ?? 0, substitution?.pensionCents ?? 0],
    };
    const defaultPension: Partial<Record<MilitaryThirteenthVariableCode, boolean>> = {
        pro_labore: proLaboreInPension, insalubridade: true, compensacao_organica: true, aulas: true,
    };
    const classRate = (level: MilitaryThirteenthVariableHistory['level']) => {
        const rule = requireRule(rules.teaching_and_exams?.versions, month.competence, 'Aulas em cursos da PM');
        const definition = level && rule.levels[level];
        if (!definition) throw new Error('13º, Aulas em cursos da PM: escolha o nível do curso.');
        return mulDecimal(context.teachingStandardValue(month.competence), definition.rate);
    };

    const result: ThirteenthVariablesResult = { memory: [], composition: [], totalCents: 0, pensionCents: 0, medicalCents: 0, pending: [] };
    for (const code of CODES) {
        const [label, folhaCents, folhaPensionCents] = parcels[code];
        const entries = (input.variables ?? []).filter(entry => entry.code === code);
        const informedReference = code === 'substituicao'
            ? roundHalfUpToCents(entries.reduce((total, entry) => addDecimal(total, Math.max(0, Number(entry.referenceAmount) || 0)), dec(0)))
            : 0;
        // O valor informado prevalece sobre o da folha.
        const referenceCents = informedReference || folhaCents;
        if (!entries.length && referenceCents === 0) continue;

        const estimated = entries.length === 0;
        // Substituição é eventual: sem histórico, só o mês de referência conta.
        const estimatedMonths = code === 'substituicao' ? 1 : twelfths;
        const { quantity, total } = estimated
            // Sem histórico, os demais meses com direito repetem o mês de referência.
            ? {
                quantity: code === 'aulas' ? (classes?.hours ?? 0) * twelfths : estimatedMonths,
                total: mulDecimal(divDecimal(referenceCents, 100), estimatedMonths),
            }
            : annualTotal(code, label, entries, referenceCents, servedMonths, classRate);
        const average = divDecimal(total, MONTHS_IN_YEAR);
        const useReference = complete && compareDecimal(divDecimal(referenceCents, 100), average) >= 0;
        const averageCents = roundHalfUpToCents(average);
        const appliedCents = useReference ? referenceCents : averageCents;
        if (appliedCents === 0) {
            if (referenceCents > 0) result.pending.push(`13º, ${label}: a parcela está na folha, mas o total do ano informado é zero e ela ficou fora. Confira a quantidade.`);
            continue;
        }

        const key = `variavel:${code}`;
        const included = isExtraIncluded(input, key, true);
        result.composition.push({ key, label, amount: centsToCurrency(appliedCents), included });
        if (!included) {
            result.pending.push(`13º, ${label}: desmarcada em Personalizar cálculo.`);
            continue;
        }

        const informedPension = entries.find(entry => entry.pensionIncluded !== undefined)?.pensionIncluded;
        const pensionShare = informedPension !== undefined ? Number(informedPension)
            : folhaCents > 0 ? divDecimal(folhaPensionCents, folhaCents) : Number(defaultPension[code] ?? false);
        if (informedPension === undefined && folhaCents === 0 && defaultPension[code] === undefined) {
            result.pending.push(`13º, ${label}: a previdência não foi descontada desta parcela. Informe se ela contribui.`);
        }
        if (estimated) {
            result.pending.push(code === 'substituicao'
                ? `13º, ${label}: sem o total do ano, a média considera só este mês. Informe os meses recebidos para fechar o valor.`
                : `13º, ${label}: sem o total do ano, a média supõe todos os meses iguais ao de referência. Informe ${code === 'aulas' ? 'as horas-aula' : 'os meses recebidos'} para fechar o valor.`);
        }
        result.totalCents += appliedCents;
        result.pensionCents += roundHalfUpToCents(mulDecimal(divDecimal(appliedCents, 100), pensionShare));
        if (code !== 'representacao') result.medicalCents += appliedCents;
        result.memory.push({
            code,
            label,
            quantity,
            unit: code === 'aulas' ? 'horas-aula' : 'meses',
            average: centsToCurrency(averageCents),
            referenceAmount: centsToCurrency(referenceCents),
            applied: centsToCurrency(appliedCents),
            criterion: useReference ? 'mes_referencia' : 'media',
            estimated,
        });
    }
    if (!complete && result.memory.length > 0) {
        result.pending.push('13º em ano incompleto: as parcelas variáveis usam a média do ano dividida por 12, sem comparar com o último mês e sem novos avos. O critério do órgão pagador não está confirmado.');
    }
    return result;
}
