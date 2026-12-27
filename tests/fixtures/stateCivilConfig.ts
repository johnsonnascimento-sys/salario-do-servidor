import { mapEffectiveConfigToCourtConfig } from '../../src/services/config/mapEffectiveConfig';
import { militaryEffectiveConfig } from './militaryConfig';

/** Acréscimos posteriores às regras, na ordem das migrações. Como no banco, o que já está cadastrado prevalece. */
const RULE_PATCHES = [
    '20261228100000_tjsp_thirteenth_rules', '20261228110000_tjsp_vacation_permanence_rules', '20261228120000_tjsp_leave_cash_alimony_rules',
    '20261228130000_tjsp_warrant_notices',
];

function applyRulePatch(rules: any, { version_fields: versionFields = {}, ...patch }: any) {
    for (const [key, fields] of Object.entries<any>(versionFields)) {
        rules[key] = { ...rules[key], versions: rules[key].versions.map((version: any) => ({ ...fields, ...version })) };
    }
    for (const [key, value] of Object.entries<any>(patch)) {
        rules[key] = Array.isArray(value)
            ? [...rules[key], ...value.filter(item => !rules[key].some((current: any) => current.id === item.id))]
            : { ...value, ...rules[key] };
    }
}

/** Configuração efetiva do TJSP montada a partir das migrações, sem banco. */
export function stateCivilEffectiveConfig(read: (path: string) => string) {
    const migration = ['20261227100000_register_tjsp_power_and_org', '20261227102000_tjsp_state_civil_payroll_rules', '20261228140000_tjsp_abate_teto_rules']
        .map(name => read(`supabase/migrations/${name}.sql`)).join('\n');
    const power: Record<string, any> = Object.fromEntries([...migration.matchAll(/\('(\w+)', \$json\$([\s\S]*?)\$json\$::jsonb\)/g)]
        .map(([, key, json]) => [key, JSON.parse(json)]));
    for (const name of RULE_PATCHES) {
        const [, patch] = read(`supabase/migrations/${name}.sql`).match(/\$tjsp_patch\$([\s\S]*?)\$tjsp_patch\$/)!;
        applyRulePatch(power.state_civil_payroll_rules, JSON.parse(patch));
    }
    return { ...power, org_slug: 'tjsp', org_name: 'Tribunal de Justiça do Estado de São Paulo', power_name: 'JUDICIARIO_SP' };
}

/** Tabelas nacionais usadas pela folha: INSS da migração e IRRF, dependente e teto do cadastro global. */
export function stateCivilNationalConfig(read: (path: string) => string) {
    const { dependent_deduction, ir_deduction, constitutional_ceiling_reference }: Record<string, any> = militaryEffectiveConfig(read);
    const [, rgps] = read('supabase/migrations/20261124_commission_profiles.sql').match(/\$rgps\$([\s\S]*?)\$rgps\$/)!;
    return { dependent_deduction, ir_deduction, constitutional_ceiling_reference, rgps_tables: JSON.parse(rgps) };
}

/** Configuração pronta para o motor; `patch` altera uma cópia. */
export function stateCivilCourtConfig(read: (path: string) => string, patch: (config: any) => void = () => undefined) {
    const config: any = structuredClone({ ...stateCivilNationalConfig(read), ...stateCivilEffectiveConfig(read) });
    patch(config);
    return mapEffectiveConfigToCourtConfig(config);
}
