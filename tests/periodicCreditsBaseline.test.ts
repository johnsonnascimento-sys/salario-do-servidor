import assert from 'node:assert/strict';
import test from 'node:test';
import { readFileSync } from 'node:fs';
import { buildExampleCalculatorState } from '../src/components/Content/liveExampleState';
import { mapStateToAgencyParams } from '../src/services/agency/adapters/stateToParams';
import { AgencyCalculationEngine } from '../src/services/agency/engine/AgencyCalculationEngine';
import { deepMergeMultiple } from '../src/services/config/mergeConfig';
import { mapEffectiveConfigToCourtConfig } from '../src/services/config/mapEffectiveConfig';
import type { CalculatorState } from '../src/types';
import type { EffectiveConfig } from '../src/services/config/types';
import { hydrateCalculatorState } from '../src/utils/calculatorState';

const read = (path: string) => JSON.parse(readFileSync(new URL(`../${path}`, import.meta.url), 'utf8'));
const frozen = read('tests/fixtures/pju-config-2026-12-29.json');
const sheet = read('supabase/catalogs/pju/tst.json');
const config = mapEffectiveConfigToCourtConfig({
    ...deepMergeMultiple<EffectiveConfig>(frozen.global_config, frozen.power_config, sheet.configuration),
    org_slug: sheet.org_slug, org_name: sheet.org_name, power_name: sheet.power_name,
    org_sphere: sheet.sphere, org_branch: sheet.branch, org_status: sheet.status,
});
const base = buildExampleCalculatorState({
    title: '', subtitle: '', orgSlug: sheet.org_slug,
    stateOverrides: { cargo: 'tecnico', padrao: 'A1', regimePrev: 'antigo' },
}, config, '2026-12-29');
const annual: NonNullable<CalculatorState['thirteenthPayroll']> = {
    version: 1, firstSelected: true, secondSelected: false,
    firstMode: 'automatico', secondMode: 'automatico', advances: [], secondEntries: [],
};

// Líquido, terço, IR do terço, abatimento do terço, 1ª e 2ª parcelas, abatimento, previdência e IR do 13º.
const cases: Array<{ title: string; snapshot: Partial<CalculatorState>; amounts: number[] }> = [
    { title: 'terço a receber', snapshot: { ferias1_3: 1 }, amounts: [12263.11, 3258.9, 0, 0, 0, 0, 0, 0, 0] },
    { title: 'terço já recebido, abatimento integral', snapshot: { ferias1_3: 1, feriasAntecipadas: true }, amounts: [9004.21, 3258.9, 0, 3258.9, 0, 0, 0, 0, 0] },
    { title: 'terço já recebido, abatimento informado', snapshot: { manualFerias: true, ferias1_3: 1500.25, feriasAntecipadas: true, feriasDescManual: true, feriasDesc: 750.5 }, amounts: [9753.96, 1500.25, 0, 750.5, 0, 0, 0, 0, 0] },
    { title: '13º antigo com segunda parcela e adiantamento informado', snapshot: { adiant13Venc: 2000, manualAdiant13: true, segunda13ModoVenc: 'automatico' }, amounts: [14147.91, 0, 0, 0, 2000, 7776.71, 2000, 1176.75, 1456.26] },
    { title: '13º versionado, adiantamento neste mês', snapshot: { thirteenthPayroll: annual }, amounts: [13892.56, 0, 0, 0, 4888.35, 0, 0, 0, 0] },
    { title: '13º versionado, segunda parcela com abatimento do adiantamento', snapshot: { thirteenthPayroll: { ...annual, secondSelected: true } }, amounts: [11259.56, 0, 0, 0, 4888.35, 4888.36, 4888.35, 1176.75, 1456.26] },
];
for (const { title, snapshot, amounts } of cases) {
    test(`Holerite de referência: ${title}`, async () => {
        const restored = hydrateCalculatorState(JSON.parse(JSON.stringify({ ...base, ...snapshot })));
        const result = await new AgencyCalculationEngine().calculateTotal(mapStateToAgencyParams(restored, sheet.org_slug, config));
        const rows = result.breakdown;
        const actual = [result.netSalary, rows.feriasConstitucional, rows.impostoFerias, rows.feriasDesconto,
            rows.adiant13Venc, rows.segunda13Venc, rows.debitoPrimeiraParcela13, rows.pss13, rows.imposto13];
        assert.deepEqual(actual, amounts);
    });
}
