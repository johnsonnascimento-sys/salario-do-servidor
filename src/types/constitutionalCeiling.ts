export interface ConstitutionalCeilingVersion {
    valid_from: string;
    valid_to: string | null;
    amount: number;
    source: string;
}

export interface ConstitutionalCeilingReference {
    versions: ConstitutionalCeilingVersion[];
}

export interface ConstitutionalCeilingSubcapVersion {
    valid_from: string;
    valid_to: string | null;
    amount?: number;
    percentage_of_federal?: number;
    label: string;
    source: string;
    /** Preenchido quando o valor do período ainda depende de norma; impede o abate nas folhas estaduais. */
    pending_check?: string;
}

export interface ConstitutionalCeilingSubcapConfig {
    sphere?: 'federal' | 'estadual' | 'distrital' | 'municipal';
    power_scope?: 'executivo' | 'legislativo' | 'judiciario' | 'ministerio_publico' | 'defensoria' | 'tribunal_contas' | 'unico';
    versions: ConstitutionalCeilingSubcapVersion[];
}

export interface EffectiveConstitutionalCeiling extends ConstitutionalCeilingVersion {
    isSubcap?: boolean;
    subcapLabel?: string;
    federalCeilingAmount?: number;
    pendingCheck?: string;
}

export type AbateTetoRubricKind = 'monthly' | 'excluded' | 'separate';

/** `pending`, só nas folhas estaduais: enquadramento não confirmado; fica fora da soma, com ressalva. */

interface AbateTetoPeriod {
    valid_from: string;
    valid_to: string | null;
}

export interface AbateTetoRuleVersion extends AbateTetoPeriod {
    rubrics: Record<string, { kind: AbateTetoRubricKind | 'pending'; provision: string }>;
    source: string;
}

export interface AbateTetoRules {
    versions: AbateTetoRuleVersion[];
}

export interface AbateTetoActivation {
    versions: Array<AbateTetoPeriod & { enabled: boolean }>;
}

export interface AbateTetoCompositionItem {
    code: string;
    label: string;
    amount: number;
    kind: AbateTetoRubricKind;
    provision: string;
    selected: boolean;
    defaultSelected: boolean;
}

export interface AbateTetoMemory {
    status: 'ready' | 'pending' | 'out_of_scope';
    competence: string;
    reason?: string;
    blocksDefinitiveResult?: boolean;
    limit?: number;
    amount: number;
    unallocatedExcess?: number;
    canEstimateSubstitution?: boolean;
    substitutionEstimate?: { entryId: string };
    components?: Array<{ code: string; label: string; amount: number; kind: AbateTetoRubricKind; provision: string }>;
    composicaoBase?: AbateTetoCompositionItem[];
    isCustomized?: boolean;
    monthlyGross?: number;
    irBefore?: number;
    irAfter?: number;
    rppsBefore?: number;
    rppsAfter?: number;
    source?: string;
}
