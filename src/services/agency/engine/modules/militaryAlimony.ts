import type { MilitaryAlimonyInput, MilitaryAlimonyMemory, MilitaryPayrollRules } from '../../../../types/militaryPayroll';
import { centsToCurrency, roundHalfUpToCents } from '../decimalPrecision';
import { requireRule } from './militaryRules';

export interface MilitaryAlimonyResult {
    amountCents: number;
    /** Parte que reduz a base do IRRF mensal. */
    deductibleCents: number;
    memory: MilitaryAlimonyMemory;
}

/**
 * Pensão alimentícia descontada na folha mensal, pelo valor informado do holerite.
 * Só reduz o IRRF com decisão judicial, acordo homologado ou escritura pública (Lei nº 9.250/1995, art. 4º, II).
 * A pensão sobre 13º e férias não é calculada: a folha avisa.
 */
export function calculateMilitaryAlimony(
    input: MilitaryAlimonyInput | undefined,
    rules: MilitaryPayrollRules,
    competence: string,
    separatePays: { thirteenth: boolean; vacation: boolean },
): MilitaryAlimonyResult | undefined {
    if (!input) return undefined;
    const label = rules.alimony?.label ?? 'Pensão alimentícia';
    if (!Number.isFinite(input.amount) || input.amount < 0) throw new Error(`${label}: valor inválido.`);
    const amountCents = roundHalfUpToCents(input.amount);
    if (amountCents === 0) return undefined;
    const rule = requireRule(rules.alimony?.versions, competence, label);

    const deductible = input.hasLegalTitle === true;
    const pending = [
        ...(input.hasLegalTitle === undefined
            ? [`${label}: informe se há decisão judicial, acordo homologado ou escritura pública. Sem a resposta, o valor não reduz o IRRF.`]
            : []),
        ...(separatePays.thirteenth ? [`${label}: a parte sobre o 13º não foi calculada.`] : []),
        ...(separatePays.vacation ? [`${label}: a parte sobre o terço de férias não foi calculada.`] : []),
    ];
    return {
        amountCents,
        deductibleCents: deductible ? amountCents : 0,
        memory: { label, amount: centsToCurrency(amountCents), deductible, source: rule.source, ...(pending.length ? { pending } : {}) },
    };
}
