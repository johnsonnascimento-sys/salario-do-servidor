import type { CreditIncidenceChoices, IncidenceChoicesOf, IncidenceCreditId } from '../types/creditIncidence';

const CREDITS: readonly IncidenceCreditId[] = ['vencimento', 'origem', 'gaj', 'funcao', 'aqTitulo', 'aqTreino', 'vpniLei', 'vpniDecisao',
    'ats', 'gratificacao', 'abono', 'gaacta', 'licencaAcervo', 'licencaBage'];

/** Descarta verbas e valores desconhecidos de simulações salvas. */
export function normalizeIncidenceChoices(value: unknown): CreditIncidenceChoices {
    const source = value && typeof value === 'object' ? value as Record<string, { ir?: unknown; pss?: unknown } | undefined> : {};
    const output: CreditIncidenceChoices = {};
    for (const credit of CREDITS) {
        const { ir, pss } = source[credit] ?? {};
        const choice = { ...(typeof ir === 'boolean' ? { ir } : {}), ...(typeof pss === 'boolean' ? { pss } : {}) };
        if (Object.keys(choice).length > 0) output[credit] = choice;
    }
    return output;
}

/** Registra a escolha; voltar ao padrão remove o registro. */
export function setIncidenceChoice<Id extends string>(
    choices: IncidenceChoicesOf<Id>, credit: Id, tax: 'ir' | 'pss', value: boolean, standard: boolean,
): IncidenceChoicesOf<Id> {
    const choice = { ...choices[credit] };
    delete choice[tax];
    if (value !== standard) choice[tax] = value;
    const next = { ...choices };
    delete next[credit];
    if (Object.keys(choice).length > 0) next[credit] = choice;
    return next;
}
