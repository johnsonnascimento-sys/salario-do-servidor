import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import React from 'react';
import { MemoryRouter } from 'react-router-dom';
import { act, create, type ReactTestInstance, type ReactTestRenderer } from 'react-test-renderer';
import { CalculatorNavigation } from '../../src/components/Calculator/CalculatorNavigation';
import { StatePayrollCalculator } from '../../src/components/Calculator/StatePayrollCalculator';
import { useCalculatorResults } from '../../src/hooks/calculator/useCalculatorResults';
import { useCalculatorState } from '../../src/hooks/calculator/useCalculatorState';
import { AgencyCalculationEngine } from '../../src/services/agency/engine/AgencyCalculationEngine';
import type { StateCivilInputs } from '../../src/types/stateCivilPayroll';
import { stateCivilCourtConfig } from '../fixtures/stateCivilConfig';

const read = (path: string) => readFileSync(path, 'utf8');
export const courtConfig = stateCivilCourtConfig(read);
const agency = { slug: courtConfig.orgSlug!, name: courtConfig.orgName!, type: '' };
const engine = new AgencyCalculationEngine();
export const ESCREVENTE: StateCivilInputs = {
    situation: 'efetivo', positionId: 'escrevente_tecnico_judiciario', workplace: 'geral', step: 'A',
    limitedToRgpsCeiling: false, healthContributes: true, age: 40,
};

export let latest: ReturnType<typeof useCalculatorResults>;
export let patch: ReturnType<typeof useCalculatorState>['updateMany'];

/** Mesma ligação de estado, cálculo e tela feita por `useCalculator` e pela página. */
function Harness() {
    const { state, update, updateMany } = useCalculatorState();
    latest = useCalculatorResults(state, engine, courtConfig, agency);
    patch = updateMany;
    return (
        <StatePayrollCalculator courtConfig={courtConfig} agencyName={agency.name} state={latest.effectiveState} resultRows={latest.resultRows}
            calculationStatus={latest.calculationStatus} calculationError={latest.calculationError} resultMessage="Calculando..."
            update={update} updateMany={updateMany} barHeight={72}
            actions={{ canSaveOrExport: true, savingPayslip: false, onExportPDF() {}, onExportExcel() {}, onSavePayslip() {}, onOpenPayslips() {}, onClearCalculator() {} }} />
    );
}

/** Só o que os componentes compartilhados tocam fora do React. */
function installBrowserStubs() {
    const events = { addEventListener() {}, removeEventListener() {} };
    const stubs: Record<string, unknown> = {
        window: { requestAnimationFrame: () => 0, cancelAnimationFrame() {}, scrollTo() {}, matchMedia: () => ({ matches: false, ...events }), setTimeout, clearTimeout, ...events },
        document: { body: { style: {} }, documentElement: { style: {} }, activeElement: null, getElementById: () => null, querySelector: () => null, querySelectorAll: () => [], ...events },
        fetch: () => new Promise(() => {}),
    };
    const previous = Object.fromEntries(Object.keys(stubs).map(key => [key, (globalThis as any)[key]]));
    Object.assign(globalThis, stubs);
    return () => { Object.assign(globalThis, previous); };
}

export const textOf = (node: ReactTestInstance): string => node.children.map(child => typeof child === 'string' ? child : textOf(child)).join('');
export const money = (value: string) => new RegExp(value.replace(/[.]/g, '\\.'));

export async function mount(run: (view: ReturnType<typeof viewOf>) => Promise<void>) {
    const restore = installBrowserStubs();
    let tree!: ReactTestRenderer;
    try {
        await act(async () => { tree = create(<MemoryRouter><Harness /></MemoryRouter>); });
        await act(async () => patch({ anoRef: 2026, mesRef: 'DEZEMBRO' }));
        await run(viewOf(tree));
    } finally {
        await act(async () => tree?.unmount());
        restore();
    }
}

function viewOf(tree: ReactTestRenderer) {
    const navigation = () => tree.root.findByType(CalculatorNavigation);
    const content = () => tree.root.findByProps({ 'data-calculator-content': true });
    const field = (label: string) => {
        const wrapper = content().findAllByType('label').find(item => textOf(item).startsWith(label));
        assert.ok(wrapper, `campo ${label}`);
        return wrapper.find(item => ['input', 'select'].includes(item.type as string));
    };
    return {
        tree, navigation, content, field,
        goTo: async (step: number) => { await act(async () => navigation().props.onChange(step)); },
        button: (name: string) => tree.root.findAllByType('button').find(item => textOf(item) === name || item.props['aria-label'] === name),
        change: async (label: string, value: string) => { await act(async () => field(label).props.onChange({ target: { value } })); },
        check: async (label: string, checked = true) => { await act(async () => field(label).props.onChange({ target: { checked } })); },
        sidebar: () => textOf(tree.root.findByProps({ 'aria-label': 'Resumo em tempo real do contracheque' })),
    };
}
