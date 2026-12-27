import { validCompetence } from '../../../config/monthlyRule';
import type { StateRuleVersion } from './stateRuleVersions';

/** Unidade fiscal com histórico de valores, como UFESP e UBV. */
export interface StateFiscalUnitConfig {
    label: string;
    versions: (StateRuleVersion & { value: number; pending_check?: boolean; pending_id?: string })[];
}

export interface ResolvedFiscalUnit {
    label: string;
    value: number;
    source: string;
    pendingCheck: boolean;
    pendingId?: string;
    validFrom: string;
    validTo: string | null;
}

const isIsoDate = (value: unknown): value is string => {
    if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
    const date = new Date(`${value}T00:00:00Z`);
    return Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === value;
};

/**
 * Resolve uma unidade fiscal do Estado (UFESP, UBV) para a competência (AAAA-MM),
 * recusando ausência de versão (sem retroagir valores futuros) e sobreposição
 * de vigências no mesmo mês.
 */
export function resolveFiscalUnit(
    unitConfig: StateFiscalUnitConfig | undefined,
    competence: string,
    fallbackLabel: string,
): ResolvedFiscalUnit {
    const label = unitConfig?.label || fallbackLabel;
    if (!validCompetence(competence)) {
        throw new Error(`${label}: competência inválida (${competence || 'vazia'}). Use o formato AAAA-MM.`);
    }
    const versions = unitConfig?.versions;
    if (!Array.isArray(versions) || versions.length === 0) {
        throw new Error(`${label}: não há versão cadastrada.`);
    }

    for (const version of versions) {
        if (
            !version
            || !isIsoDate(version.valid_from)
            || (version.valid_to !== null && (!isIsoDate(version.valid_to) || version.valid_to < version.valid_from))
            || !version.source?.trim()
            || !Number.isFinite(version.value)
            || version.value <= 0
        ) {
            throw new Error(`${label}: cadastro de vigência inválido.`);
        }
    }

    const [year, month] = competence.split('-').map(Number);
    const start = `${competence}-01`;
    const end = `${competence}-${String(new Date(Date.UTC(year, month, 0)).getUTCDate()).padStart(2, '0')}`;

    const intersecting = versions.filter(
        version => version.valid_from <= end && (version.valid_to === null || version.valid_to >= start),
    );

    if (intersecting.length === 0) {
        throw new Error(`${label}: não há versão cadastrada para ${competence}.`);
    }
    if (intersecting.length > 1) {
        throw new Error(`${label}: sobreposição de vigências em ${competence} (${intersecting.length} versões conflitantes).`);
    }

    const match = intersecting[0];
    if (match.valid_from > start || (match.valid_to !== null && match.valid_to < end)) {
        throw new Error(`${label}: vigência parcial não cobre todo o mês ${competence}.`);
    }

    return {
        label,
        value: match.value,
        source: match.source,
        pendingCheck: Boolean(match.pending_check),
        ...(match.pending_id ? { pendingId: match.pending_id } : {}),
        validFrom: match.valid_from,
        validTo: match.valid_to,
    };
}

export const resolveUfespForCompetence = (rules: { reference_unit?: StateFiscalUnitConfig }, competence: string): ResolvedFiscalUnit =>
    resolveFiscalUnit(rules.reference_unit, competence, 'UFESP');
