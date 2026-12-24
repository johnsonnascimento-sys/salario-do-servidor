import type { AbateTetoRubricKind } from './constitutionalCeiling';

/** Enquadramento no teto. `pending`: norma ou incidência não confirmada; fica fora da soma, com ressalva. */
export type MilitaryCeilingKind = AbateTetoRubricKind | 'pending';

export interface MilitaryCeilingComponent {
    code: string;
    label: string;
    amount: number;
    kind: MilitaryCeilingKind;
    provision: string;
}

interface MilitaryCeilingBases {
    spprev: number;
    cbpm: number;
    irrf: number;
}

/** Apuração do teto mensal. Campos opcionais não existem em holerites salvos antes da Entrega 5. */
export interface MilitaryCeiling {
    label: string;
    limit: number;
    limitLabel?: string;
    limitSource?: string;
    base: number;
    /** Excesso sobre o teto. Só é descontado quando `applied` é verdadeiro. */
    amount: number;
    applied?: boolean;
    /** Excesso se as parcelas não confirmadas entrassem na soma. */
    amountWithPending?: number;
    components?: MilitaryCeilingComponent[];
    bases?: { before: MilitaryCeilingBases; after: MilitaryCeilingBases };
    /** Fundamentos das parcelas que ficaram fora da soma. */
    excluded: string[];
    source: string;
}
