import type { StateAlimonyComposition, StateAlimonyInput, StateAlimonyRow } from './stateAlimony';

export type MilitaryAlimonyInput = StateAlimonyInput;
export type MilitaryAlimonyRow = StateAlimonyRow;
export type MilitaryAlimonyComposition = StateAlimonyComposition;

export interface MilitaryAlimonyMemory {
    label: string;
    /** Desconto da folha mensal. O do 13º e o das férias saem nas linhas de cada um. */
    amount: number;
    thirteenthAmount?: number;
    vacationAmount?: number;
    percent?: number;
    composition?: MilitaryAlimonyComposition;
    /** Entrou nas deduções legais do IRRF. */
    deductible: boolean;
    source: string;
    pending?: string[];
}
