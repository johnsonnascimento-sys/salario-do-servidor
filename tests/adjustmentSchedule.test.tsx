import assert from 'node:assert/strict';
import test from 'node:test';
import React from 'react';
import { act, create, type ReactTestInstance } from 'react-test-renderer';
import { GlobalSettings } from '../src/components/Calculator/GlobalSettings';
import { mapEffectiveConfigToCourtConfig } from '../src/services/config/mapEffectiveConfig';
import type { AdjustmentScheduleConfig, EffectiveConfig } from '../src/services/config/types';
import { INITIAL_STATE } from '../src/types';
import { pickPeriodFromScheduleByReference } from '../src/utils/referenceDateUtils';

const visibleText = (node: ReactTestInstance | string): string =>
    typeof node === 'string' ? node : node.children.map(visibleText).join('');

const mapConfig = (powerName: string, schedule: AdjustmentScheduleConfig) =>
    mapEffectiveConfigToCourtConfig({
        org_slug: 'teste',
        org_name: 'Órgão de teste',
        power_name: powerName,
        adjustment_schedule: schedule,
    } as EffectiveConfig);

test('cronograma não PJU em janeiro de 2027 só exibe o veto explicitamente cadastrado', () => {
    const futureEntry = { date: '2027-01-01', percentage: 0.05 };
    const customVeto = { status: 'vetoed' as const, veto_reference: 'Veto de teste', status_source: 'https://example.test/veto' };

    for (const metadata of [{}, customVeto]) {
        const courtConfig = mapConfig('Executivo', {
            '1': { date: '2026-01-01', percentage: 0 },
            '2': { ...futureEntry, ...metadata },
        });
        const schedule = courtConfig.adjustment_schedule!;
        const hasVeto = 'status' in metadata;
        assert.equal(schedule[1].vetoed, hasVeto);
        assert.equal(schedule[1].veto_reference, metadata.veto_reference);
        assert.equal(pickPeriodFromScheduleByReference(schedule, 2027, 1), hasVeto ? 1 : 2);

        const state = { ...INITIAL_STATE, anoRef: 2027, mesRef: 'JANEIRO', periodo: 2, simularDerrubadaVeto: true };
        let renderer!: ReturnType<typeof create>;
        act(() => {
            renderer = create(<GlobalSettings state={state} courtConfig={courtConfig} styles={{}} update={() => {}} />);
        });
        const help = renderer.root.findByProps({ 'aria-label': 'Enquadramento normativo da competência' });
        act(() => help.props.onClick());
        const rendered = visibleText(renderer.root);
        assert.match(rendered, /Enquadramento normativo de 01\/2027/);
        assert.doesNotMatch(rendered, /Veto nº 45\/2025/);
        if (hasVeto) {
            assert.equal(renderer.root.findByProps({ href: customVeto.status_source }).children.join(''), customVeto.veto_reference);
        } else {
            assert.doesNotMatch(rendered, /Projeção ativa nesta competência|eventual derrubada do veto/);
        }
        act(() => renderer.unmount());
    }
});

test('projeção independente no PJU não herda a referência de outra parcela vetada', () => {
    const courtConfig = mapConfig('PJU', {
        '3': { date: '2027-07-01', percentage: 0.08 },
        '4': { date: '2028-07-01', percentage: 0.08, status: 'projected' },
    });
    const state = { ...INITIAL_STATE, anoRef: 2028, mesRef: 'JULHO', periodo: 4 };
    let renderer!: ReturnType<typeof create>;
    act(() => {
        renderer = create(<GlobalSettings state={state} courtConfig={courtConfig} styles={{}} update={() => {}} />);
    });
    const rendered = visibleText(renderer.root);
    assert.match(rendered, /Projeção de reajuste salarial/);
    assert.doesNotMatch(rendered, /Veto nº 45\/2025/);
    act(() => renderer.unmount());
});

test('PJU preserva as parcelas legadas e respeita marcações explícitas', () => {
    const july2027 = { date: '2027-07-01', percentage: 0.08 };
    const july2028 = { date: '2028-07-01', percentage: 0.08 };
    const legacy = mapConfig('PJU', {
        '2': { date: '2026-07-01', percentage: 0.08 },
        '3': july2027,
        '4': july2028,
        '5': { date: '2029-01-01', percentage: 0.08 },
    }).adjustment_schedule!;
    assert.deepEqual(legacy.map((entry) => entry.vetoed), [false, true, true, false]);
    assert.equal(legacy[1].veto_reference, 'Veto nº 45/2025');
    assert.equal(pickPeriodFromScheduleByReference(legacy, 2028, 7), 2);
    assert.equal(pickPeriodFromScheduleByReference(legacy, 2028, 7, true), 4);

    const explicit: Partial<AdjustmentScheduleConfig[string]>[] = [
        { status: 'promulgated' },
        { status: 'projected' },
        { vetoed: false },
    ];
    for (const metadata of explicit) {
        const [entry] = mapConfig('PJU', { '3': { ...july2027, ...metadata } }).adjustment_schedule!;
        assert.equal(entry.vetoed, false);
        assert.equal(entry.veto_reference, undefined);
        assert.equal(entry.status, metadata.status ?? 'promulgated');
    }
});
