import type { CourtConfig } from '../../../../types';
import type { PayrollTableUse } from '../../../../types/payrollTables';
import { INCOME_TAX_TABLE_LABEL } from '../../../../utils/payrollTables';
import type { IAgencyCalculationParams } from '../types';
import { resolveRgpsVersion } from './stateRuleVersions';

export const tableUse = (label: string, validFrom: string, validTo: string | null | undefined): PayrollTableUse =>
    ({ label, validFrom, validTo: validTo ?? null });

/** Tabela mensal do Imposto de Renda escolhida para a folha. Sem vigência cadastrada, não é listada. */
export function incomeTaxTableUse(config: CourtConfig | undefined, tabelaIR: string | undefined): PayrollTableUse[] {
    const metadata = tabelaIR ? config?.historico_ir_metadata?.[tabelaIR] : undefined;
    return metadata ? [tableUse(INCOME_TAX_TABLE_LABEL, metadata.validFrom, metadata.validTo)] : [];
}

/**
 * Tabelas da folha federal: INSS para quem contribui ao regime geral pela configuração, RPPS (PSS) para os demais.
 * Cedido ou requisitado informa o desconto pelo demonstrativo da origem, sem tabela daqui.
 */
export function federalTablesUsed(params: IAgencyCalculationParams): PayrollTableUse[] {
    const config = params.agencyConfig;
    const previdencia = (): PayrollTableUse[] => {
        const profile = params.commissionProfile;
        if (profile?.kind === 'external') return [];
        if (profile) {
            const version = resolveRgpsVersion(config, params.competencia ?? '')?.version;
            return version ? [tableUse('INSS', version.validFrom, version.validTo)] : [];
        }
        const table = config?.historico_pss?.[params.tabelaPSS];
        return table?.validFrom ? [tableUse('PSS', table.validFrom, table.validTo)] : [];
    };
    return [...previdencia(), ...incomeTaxTableUse(config, params.tabelaIR)];
}
