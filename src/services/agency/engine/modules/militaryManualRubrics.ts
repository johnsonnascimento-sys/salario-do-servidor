import type { MilitaryEventParcel, MilitaryManualRubric, MilitaryManualRubricMemory } from '../../../../types/militaryPayroll';
import { centsToCurrency, roundHalfUpToCents, sumClosedCents } from '../decimalPrecision';
import { makeEventParcel } from './militaryEvents';

/**
 * Créditos e descontos avulsos, com as bases em que cada um entra.
 * Representação não incorporada nunca compõe a CBPM (Lei nº 452/1974, art. 31, § 3º).
 */
export function calculateMilitaryManualRubrics(entries: MilitaryManualRubric[] = []) {
    const memory: MilitaryManualRubricMemory[] = [];
    const creditParcels: MilitaryEventParcel[] = [];
    const debitParcels: MilitaryEventParcel[] = [];
    for (const entry of entries) {
        const value = Number(entry.valor);
        if (!Number.isFinite(value) || value <= 0) continue;
        const amountCents = roundHalfUpToCents(value);
        const isCredit = entry.tipo === 'C';
        const label = entry.descricao.trim() || (isCredit ? 'Crédito avulso' : 'Desconto avulso');
        (isCredit ? creditParcels : debitParcels).push(makeEventParcel(entry.id, label, entry.tipo, amountCents));
        memory.push({
            id: entry.id,
            tipo: entry.tipo,
            label,
            amount: centsToCurrency(amountCents),
            ...(entry.categoria ? { categoria: entry.categoria } : {}),
            incideIR: isCredit && Boolean(entry.incideIR),
            incidePrevidencia: isCredit && Boolean(entry.incidePrevidencia),
            incideAssistenciaMedica: isCredit && entry.categoria !== 'representacao_nao_incorporada' && Boolean(entry.incideAssistenciaMedica),
        });
    }
    const sum = (selected: MilitaryManualRubricMemory[]) => sumClosedCents(selected.map(item => roundHalfUpToCents(item.amount)));
    return {
        memory, creditParcels, debitParcels,
        creditCents: sum(memory.filter(item => item.tipo === 'C')),
        debitCents: sum(memory.filter(item => item.tipo === 'D')),
        pensionCents: sum(memory.filter(item => item.incidePrevidencia)),
        medicalCents: sum(memory.filter(item => item.incideAssistenciaMedica)),
        taxableCents: sum(memory.filter(item => item.incideIR)),
    };
}
