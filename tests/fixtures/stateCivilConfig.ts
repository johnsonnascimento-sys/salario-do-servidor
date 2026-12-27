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

/** Correções da revisão: trocam só o valor antigo, como a migração. */
const REVISION = '20261229100000_tjsp_revisao_corrections';

function applyRevision(power: Record<string, any>, sql: string) {
    const block = (tag: string) => JSON.parse(sql.match(new RegExp(`\\$${tag}\\$([\\s\\S]*?)\\$${tag}\\$`))![1]);
    const { required_education: education, position_fields: fields } = block('tjsp_positions');
    for (const { positions } of power.state_civil_positions.versions) for (const position of positions) {
        const fix = education.find((item: any) => item.id === position.id);
        if (fix && position.required_education === fix.from) position.required_education = fix.to;
        else Object.assign(position, { ...fields[position.id], ...position });
    }
    const { corrections, leave_cash_optional_rubrics: optional, ...additions } = block('tjsp_rules');
    const rules = power.state_civil_payroll_rules;
    for (const { id, field, from, to } of corrections) {
        const rubric = rules.rubrics.find((item: any) => item.id === id);
        const path = field.split('.');
        const parent = path.slice(0, -1).reduce((value: any, key: string) => value?.[key], rubric);
        const last = path[path.length - 1];
        if (JSON.stringify(parent?.[last]) === JSON.stringify(from)) parent[last] = to;
    }
    applyRulePatch(rules, additions);
    rules.leave_cash.optional_rubrics = [...new Set([...rules.leave_cash.optional_rubrics, ...optional])];
    for (const version of power.abate_teto_rules.versions) version.rubrics = { ...block('tjsp_ceiling'), ...version.rubrics };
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
    applyRevision(power, read(`supabase/migrations/${REVISION}.sql`));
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
