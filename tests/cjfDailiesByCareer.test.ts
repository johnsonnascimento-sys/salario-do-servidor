import assert from 'node:assert/strict';
import test from 'node:test';
import { readFileSync } from 'node:fs';
import { buildDailiesGrossLines } from '../src/components/Calculator/presetGrossLinesDailies';
import { getDailiesPresentation } from '../src/components/Calculator/dailiesPresentation';
import { mapStateToAgencyParams } from '../src/services/agency/adapters/stateToParams';
import { calculateDailies } from '../src/services/agency/engine/modules/dailiesCalculations';
import { mapEffectiveConfigToCourtConfig } from '../src/services/config/mapEffectiveConfig';
import { INITIAL_STATE, type CalculatorState } from '../src/types';

const { configuration } = JSON.parse(readFileSync(new URL('./fixtures/cjf-transport-reference.json', import.meta.url), 'utf8'));
const config = mapEffectiveConfigToCourtConfig({ org_slug: 'cjf', power_name: 'PJU', ...configuration,
    dailies_rules: { ...configuration.dailies_rules, discount_rules: { holidays: [], food_divisor: 22, transport_divisor: 22 } } } as any);

/** Portaria CJF nº 315/2026: vale o cargo efetivo; FC só define a diária de quem vem de fora da carreira. */
test('Justiça Federal: diária por cargo, com e sem cargo em comissão ou FC', async () => {
    const external = { kind: 'external', originLink: 'statutory', pensionRegime: 'rpps', payment: 'judiciary' } as const;
    const cases: [string, string, CalculatorState['commissionProfile'], number][] = [
        ['analista', '0', undefined, 850.04],
        ['analista', 'fc5', undefined, 850.04],
        ['analista', 'cj3', undefined, 850.04],
        ['tecnico', 'cj3', undefined, 850.04],
        ['tecnico', 'cj3', { kind: 'exclusive_cj' }, 850.04],
        ['tecnico', '0', undefined, 695.49],
        ['tecnico', 'fc5', undefined, 695.49],
        ['auxiliar', 'fc1', undefined, 695.49],
        ['analista', 'fc5', external, 695.49],
        ['tecnico', 'fc5', external, 695.49],
    ];
    for (const mesRef of ['MAIO', 'OUTUBRO']) for (const [cargo, funcao, commissionProfile, expected] of cases) {
        const state = { ...INITIAL_STATE, cargo, funcao, commissionProfile, padrao: 'C13', mesRef, anoRef: 2026, diariasQtd: 1 } as CalculatorState;
        const label = `${mesRef} ${cargo} ${funcao} ${commissionProfile?.kind ?? 'carreira'}`;
        const result = await calculateDailies(mapStateToAgencyParams(state, 'cjf', config)) as any;
        assert.equal(result.valorUnitario ?? result.diariasValorUnitario ?? result.dailyRate, expected, label);
        assert.equal(getDailiesPresentation(state, config).dailyRate, expected, `card: ${label}`);
        const calculated = { ...state, diariasBruto: expected, diariasValorTotal: expected };
        assert.ok(JSON.stringify(buildDailiesGrossLines(calculated, config)).includes(String(expected)), `rubrica: ${label}`);
    }
});
