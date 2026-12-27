/** Configuração efetiva do TJSP montada a partir das migrações, sem banco. */
export function stateCivilEffectiveConfig(read: (path: string) => string) {
    const migration = ['20261227100000_register_tjsp_power_and_org', '20261227102000_tjsp_state_civil_payroll_rules']
        .map(name => read(`supabase/migrations/${name}.sql`)).join('\n');
    const power: Record<string, any> = Object.fromEntries([...migration.matchAll(/\('(\w+)', \$json\$([\s\S]*?)\$json\$::jsonb\)/g)]
        .map(([, key, json]) => [key, JSON.parse(json)]));
    return { ...power, org_slug: 'tjsp', org_name: 'Tribunal de Justiça do Estado de São Paulo', power_name: 'JUDICIARIO_SP' };
}
