import type { CourtConfig } from '../../types';
import { resolveMonth } from './monthlyRule';

export type MonthlyIncomeTaxTables = Pick<CourtConfig, 'historico_ir' | 'historico_ir_metadata'>;

export function hasConfirmedMonthlyIncomeTaxTable(config: MonthlyIncomeTaxTables, key: string, competence: string): boolean {
    const metadata = config.historico_ir_metadata?.[key];
    return Boolean(metadata && Number.isFinite(config.historico_ir?.[key]) && resolveMonth([{
        valid_from: metadata.validFrom,
        valid_to: metadata.validTo ?? null,
        source: metadata.reference,
    }], competence));
}
