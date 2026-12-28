import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { PGlite } from '@electric-sql/pglite';
import React from 'react';
import { act, create } from 'react-test-renderer';
import { NightShiftCard } from '../src/components/Calculator/cards/NightShiftCard';
import { mapEffectiveConfigToCourtConfig } from '../src/services/config/mapEffectiveConfig';
import { resolveOrgCapabilities } from '../src/services/config/orgCapabilities';

const migration = readFileSync('supabase/migrations/20261230140000_jmu_night_shift_presets.sql', 'utf8');
const preset = (hours: number, divisor: number) => ({ hours, divisor, label: `${hours}h` });
const configuration = {
    adicional_noturno: { enabled: true, rate: 0.25, reduced_hour_minutes: 52.5 },
    org_capabilities: { overtime: { defaultWeeklyHours: 35, defaultDivisor: 175, weeklyHoursPresets: [preset(35, 175), preset(30, 150), preset(20, 100)] } },
};
const courtConfig = (stored: any) => mapEffectiveConfigToCourtConfig({ org_slug: 'jmu', org_name: 'JMU', power_name: 'PJU', ...stored } as any);

function openCard(stored: any) {
    const patches: any[] = [];
    let tree!: ReturnType<typeof create>;
    act(() => {
        tree = create(<NightShiftCard entry={{ id: 'n', horasRelogio: 7, isEA: false, excluirIR: false } as any}
            updateEntry={(_, patch) => patches.push(patch)} competenciaReferencia="2026-12" styles={{}} courtConfig={courtConfig(stored)} />);
    });
    const text = (node: any): string => typeof node === 'string' ? node : (node.children ?? []).map(text).join('');
    const button = tree.root.findAllByType('button').find(node => /Personalizar/.test(text(node)));
    act(() => button!.props.onClick());
    const select = () => tree.root.findAllByType('select').find(node => /-jornada$/.test(node.props.id))!;
    return { tree, select, options: () => select().findAllByType('option').map(node => String(node.props.value)) };
}

test('JMU: a opção de 40h vem do banco, só no adicional noturno', async () => {
    const db = new PGlite();
    try {
        await db.exec('CREATE TABLE public.org_config (org_slug text PRIMARY KEY, configuration jsonb)');
        await db.query("INSERT INTO org_config VALUES ('jmu', $1), ('cjf', $1), ('tjsp', '{}')", [configuration]);
        const all = async () => (await db.query<any>('SELECT org_slug, configuration AS c FROM org_config ORDER BY 1')).rows;
        await db.exec(migration);
        const first = await all();
        await db.exec(migration);
        assert.deepEqual(await all(), first, 'reaplicar não muda nada');
        const [cjf, jmu, tjsp] = first;
        assert.deepEqual([cjf.c, tjsp.c], [configuration, {}], 'só a JMU muda');

        const card = openCard(jmu.c);
        assert.deepEqual(card.options(), ['35', '40', '30', '20', 'custom']);
        assert.equal(card.select().props.value, '35');
        act(() => card.select().props.onChange({ target: { value: '40' } }));
        assert.equal(card.select().props.value, '40');
        const divisor = card.tree.root.findAllByType('input').find(node => /-divisor$/.test(node.props.id))!;
        assert.equal(Number(divisor.props.value), 200);
        const overtime = resolveOrgCapabilities(courtConfig(jmu.c)).overtime.weeklyHoursPresets;
        assert.deepEqual(overtime.map(item => item.hours), [35, 30, 20], 'a hora extra não ganha 40h');
    } finally {
        await db.close();
    }
});

test('sem lista própria, valem as jornadas da hora extra, sem opção acrescentada pelo código', () => {
    assert.deepEqual(openCard(configuration).options(), ['35', '30', '20', 'custom']);
});
