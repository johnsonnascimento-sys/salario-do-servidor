import assert from 'node:assert/strict';
import test from 'node:test';
import React from 'react';
import { act, create } from 'react-test-renderer';
import { readXlsxWorkbook } from './helpers/readXlsxWorkbook';
import { CompetenceCeiling } from '../src/components/Calculator/CompetenceCeiling';
import { DynamicPayrollBaseSection } from '../src/components/Calculator/DynamicPayrollBaseSection';
import { PensionMemory } from '../src/components/Calculator/PensionMemory';
import { useCalculatorResults } from '../src/hooks/calculator/useCalculatorResults';
import { mapStateToAgencyParams } from '../src/services/agency/adapters/stateToParams';
import { AgencyCalculationEngine } from '../src/services/agency/engine/AgencyCalculationEngine';
import { resolveRemunerationModel } from '../src/services/agency/engine/remunerationModel';
import { mapEffectiveConfigToCourtConfig } from '../src/services/config/mapEffectiveConfig';
import type { RemunerationModelPowerConfig } from '../src/services/config/types';
import { exportToExcel, exportToPDF } from '../src/services/exportService';
import { buildCalculatorSnapshot, hydrateCalculatorState } from '../src/utils/calculatorState';
import { buildPensionAuditRows } from '../src/utils/pensionExport';
import { groupPayslipRowsForDisplay } from '../src/utils/payslipRows';
import { getPayrollPresentation } from '../src/utils/payrollPresentation';
import { makeBaseEffective, makeState } from './remunerationModels.test';

const engine = new AgencyCalculationEngine();
const profiles: Array<{ model: RemunerationModelPowerConfig; base: string; secondary?: string; uiBase: string }> = [
    { model: { type: 'activity_gratification' }, base: 'VENCIMENTO-ATIVO EC', secondary: 'GRAT. ATIV. JUD. (GAJ)', uiBase: 'Salário Base' },
    { model: { type: 'subsidy' }, base: 'Subsídio', uiBase: 'Subsídio' },
    { model: { type: 'performance_points', gratification_label: 'GDPGPE',
        performance_points: { min_points: 0, max_points: 100, default_points: 80, point_value: 25, incides_on_pss: false } },
        base: 'VENCIMENTO-ATIVO EC', secondary: 'GDPGPE', uiBase: 'Salário Base' },
];

for (const { model, base, secondary, uiBase } of profiles) {
    test('formulário, holerite, snapshot e exportações de ' + model.type, async () => {
        const config = mapEffectiveConfigToCourtConfig(makeBaseEffective({ remuneration_model: model }));
        const agency = { slug: 'teste', name: 'Órgão teste', type: 'test' };
        let input = makeState();
        let result!: ReturnType<typeof useCalculatorResults>;
        const resolved = resolveRemunerationModel(config);
        function Probe() {
            result = useCalculatorResults(input, engine, config, agency);
            const state = result.effectiveState;
            return <>
                <DynamicPayrollBaseSection
                    state={state} resultRows={result.resultRows} remunerationModel={resolved} styles={{}}
                    cargoOptions={['analista']} padroes={['A1']} salaryByCargo={{ A1: 10000 }}
                    functionKeys={[]} functionValues={{}} noFunctionCode="0" noFunctionLabel="Sem função"
                    baseVencimento={state.vencimento} gaj={state.gaj} calculationReady={result.calculationStatus === 'ready'}
                    handleCargoChange={() => {}} updateMany={() => {}}
                    update={(field, value) => { input = { ...input, [field]: value }; }}
                />
                {state.pensionMemory && <PensionMemory memory={state.pensionMemory} model={state.remunerationModel} />}
            </>;
        }
        let tree!: ReturnType<typeof create>;
        await act(async () => { tree = create(<Probe />); });
        try {
            assert.equal(result.calculationStatus, 'ready');
            const output = () => JSON.stringify(tree.toJSON());
            assert.ok(output().includes(uiBase));
            const findPoints = () => tree.root.findAllByType('input').filter(node => node.props.type === 'number');
            if (model.type === 'performance_points') {
                assert.equal(result.effectiveState.remunerationModel?.pointsApplied, 80);
                const [field] = findPoints();
                assert.equal(field.props.value, '');
                assert.equal(field.props.placeholder, '80');
                assert.equal(field.props.min, 0);
                assert.equal(field.props.max, 100);
                await act(async () => {
                    field.props.onChange({ target: { valueAsNumber: 110 } });
                    field.props.onBlur({ target: { valueAsNumber: 110 } });
                    tree.update(<Probe />);
                });
                assert.equal(input.performancePoints, 100);
                assert.equal(result.effectiveState.gaj, 2500);
                await act(async () => {
                    field.props.onChange({ target: { valueAsNumber: -1 } });
                    tree.update(<Probe />);
                });
                assert.equal(input.performancePoints, 0);
                assert.equal(result.effectiveState.gaj, 0);
                assert.equal(mapStateToAgencyParams(hydrateCalculatorState(JSON.parse(JSON.stringify(
                    buildCalculatorSnapshot(input, result.calculatedState),
                ))), agency.slug, config).performancePoints, 0);
                await act(async () => {
                    field.props.onChange({ target: { valueAsNumber: NaN } });
                    tree.update(<Probe />);
                });
                assert.equal(result.effectiveState.remunerationModel?.pointsApplied, 80);
                await act(async () => {
                    field.props.onChange({ target: { valueAsNumber: 37.5 } });
                    tree.update(<Probe />);
                });
                assert.equal(result.effectiveState.gaj, 937.5);
                assert.ok(output().includes('GDPGPE'));
                assert.ok(!output().includes('GAJ'));
            } else {
                assert.equal(findPoints().length, 0);
                assert.equal(output().includes('GAJ'), model.type === 'activity_gratification');
            }
            const rows = JSON.parse(JSON.stringify(result.resultRows));
            const snapshot = JSON.parse(JSON.stringify(buildCalculatorSnapshot(input, result.calculatedState)));
            const restored = hydrateCalculatorState(snapshot, rows);
            assert.equal(restored.remunerationModel?.type, model.type);
            assert.equal(restored.performancePoints, model.type === 'performance_points' ? 37.5 : undefined);
            const labels = groupPayslipRowsForDisplay(rows, restored).map(row => row.label);
            assert.ok(labels.includes(base));
            if (secondary) assert.ok(labels.includes(secondary));
            const isLegacy = model.type === 'activity_gratification';
            const present = getPayrollPresentation(result.effectiveState, result.resultRows);
            const memoryRows = buildPensionAuditRows(restored.pensionMemory, restored.remunerationModel);
            assert.equal(memoryRows.some(([label]) => label === 'Componente gaj'), isLegacy);
            if (model.type === 'subsidy') assert.ok(memoryRows.some(([label]) => label === 'Componente Subsídio'));
            if (model.type === 'performance_points') {
                assert.ok(memoryRows.some(([label]) => label === 'Componente GDPGPE'));
                assert.ok(!present.payrollRows.find(row => row.label === 'CONTRIBUIÇÃO RPPS (PSS)')?.details?.some(row => row.label === secondary));
            }
            const downloads: Blob[] = [];
            Object.assign(globalThis, { captureRemunerationDownload: (blob: Blob) => downloads.push(blob) });
            exportToPDF(result.effectiveState, result.resultRows, config);
            exportToExcel(result.effectiveState, result.resultRows, config);
            const pdf = Buffer.from(await downloads[0].arrayBuffer()).toString('latin1');
            const workbook = readXlsxWorkbook(await downloads[1].arrayBuffer());
            const excel = (workbook.Sheets.Holerite || []).flat();
            assert.ok(pdf.includes(base) && excel.includes(base));
            if (secondary) assert.ok(pdf.includes(secondary.replace('(', '\\(').replace(')', '\\)')) && excel.includes(secondary));
            assert.equal(pdf.includes('GAJ'), isLegacy);
            assert.equal(excel.includes('GRAT. ATIV. JUD. (GAJ)'), isLegacy);
        } finally {
            act(() => tree.unmount());
        }
    });
}

test('Competência distingue a referência federal do subteto e a vigência ausente', () => {
    const config = mapEffectiveConfigToCourtConfig(makeBaseEffective({
        constitutional_ceiling_subcap: { versions: [
            { valid_from: '2026-11-01', valid_to: null, percentage_of_federal: 0.8, label: 'Teto de teste', source: 'https://example.com/subteto' },
        ] },
    }));
    const tree = create(<CompetenceCeiling config={config} month={11} year={2026} />);
    try {
        const output = () => JSON.stringify(tree.toJSON());
        assert.match(output(), /46\.366,19/);
        assert.match(output(), /37\.092,95/);
        assert.match(output(), /Teto de teste/);
        assert.ok(tree.root.findAllByType('a').some(link => link.props.href === 'https://example.com/subteto'));
        act(() => tree.update(<CompetenceCeiling config={config} month={10} year={2026} />));
        assert.match(output(), /Subteto sem referência aplicável/);
        act(() => tree.update(<CompetenceCeiling config={{ ...config, constitutionalCeilingSubcap: undefined }} month={11} year={2026} />));
        assert.match(output(), /46\.366,19/);
        assert.doesNotMatch(output(), /Subteto/);
    } finally {
        tree.unmount();
    }
});
