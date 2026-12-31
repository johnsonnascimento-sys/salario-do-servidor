import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { mapStateToAgencyParams } from '../src/services/agency/adapters/stateToParams';
import { AgencyCalculationEngine } from '../src/services/agency/engine/AgencyCalculationEngine';
import { mapEffectiveConfigToCourtConfig } from '../src/services/config/mapEffectiveConfig';
import { INITIAL_STATE } from '../src/types';

const baseline = JSON.parse(readFileSync('tests/fixtures/federal-irrf-baseline-2026.json', 'utf8'));
const engine = new AgencyCalculationEngine();

const ORG_CONFIGS: Record<string, { name: string; power: string; overtimeHours: number; status: string; caps: Record<string, unknown> }> = {
    jmu: {
        name: 'Justiça Militar da União',
        power: 'PJU',
        overtimeHours: 175,
        status: 'active',
        caps: {},
    },
    cjf: {
        name: 'Justiça Federal (CJF e TRFs)',
        power: 'PJU',
        overtimeHours: 200,
        status: 'active',
        caps: {},
    },
    'pju-geral': {
        name: 'Poder Judiciário da União — Regra geral',
        power: 'PJU',
        overtimeHours: 200,
        status: 'active',
        caps: {},
    },
    mpu: {
        name: 'Ministério Público da União (MPM, MPF, MPT, MPDFT e CNMP)',
        power: 'MPU',
        overtimeHours: 200,
        status: 'beta',
        caps: { aq: { mode: 'percentage' } },
    },
};

/** Descarta o ruído binário da memória (5304.838363750001 é 5304.83836375); os valores em reais seguem iguais ao centavo. */
const withoutNoise = (memory: unknown) => JSON.parse(JSON.stringify(memory ?? null, (_key, value) =>
    typeof value === 'number' ? Number(value.toFixed(9)) : value));

const cents = (value: number) => Math.round((value + Number.EPSILON) * 100);

function courtConfigFor(orgSlug: string) {
    const org = ORG_CONFIGS[orgSlug];
    return mapEffectiveConfigToCourtConfig({
        org_slug: orgSlug,
        org_name: org.name,
        power_name: org.power,
        org_sphere: 'federal',
        org_branch: org.power.toLowerCase(),
        org_status: org.status,
        ...baseline.globalTables,
        salary_bases: baseline.salaryBasesByPower[org.power],
        payroll_rules: {
            gaj_rate: 1.4,
            vr_rate_on_cj1: 0.065,
            specific_gratification_rate: 0.35,
            transport_workdays: 22,
            transport_discount_rate: 0.06,
            overtime_month_hours: org.overtimeHours,
            month_day_divisor: 30,
            irrf_top_rate: 0.275,
        },
        adjustment_schedule: baseline.adjustmentSchedule,
        career_catalog: {
            no_function_code: '0',
            no_function_label: 'Sem função',
            cargo_labels: { analista: 'Analista', tecnico: 'Técnico', auxiliar: 'Auxiliar' },
        },
        org_capabilities: org.caps,
    } as any);
}

test('Linha de base federal (JMU, CJF, PJU-geral e MPU): diferença de R$ 0,00 em bases, retenções e líquidos', async () => {
    const coveredOrgs = new Set<string>();

    for (const scenario of baseline.scenarios) {
        coveredOrgs.add(scenario.orgSlug);
        const org = ORG_CONFIGS[scenario.orgSlug];
        assert.ok(org, `Configuração ausente para ${scenario.orgSlug}`);

        const courtConfig = courtConfigFor(scenario.orgSlug);

        const state = { ...INITIAL_STATE, ...scenario.statePatch };
        const params = mapStateToAgencyParams(state, scenario.orgSlug, courtConfig);
        const result = await engine.calculateTotal(params);
        const expected = scenario.expected;

        assert.equal(cents(result.totalGross), cents(expected.totalGross), `${scenario.id}: bruto`);
        assert.equal(cents(result.totalDeductions), cents(expected.totalDeductions), `${scenario.id}: descontos`);
        assert.equal(cents(result.netSalary), cents(expected.netSalary), `${scenario.id}: líquido`);
        assert.equal(cents(result.breakdown.pss), cents(expected.pss), `${scenario.id}: pss`);
        assert.equal(cents(result.breakdown.irrf), cents(expected.irrf), `${scenario.id}: irrf`);
        assert.deepEqual(withoutNoise(result.incomeTaxMemory?.mensal), withoutNoise(expected.incomeTaxMemoryMensal), `${scenario.id}: memória IRRF`);
    }

    assert.deepEqual([...coveredOrgs].sort(), ['cjf', 'jmu', 'mpu', 'pju-geral']);
});

test('pensão com título reduz o IRRF mensal, do 13º e das férias; sem resposta, nada muda', async () => {
    const config = courtConfigFor('jmu');
    const patch = baseline.scenarios.find((item: any) => item.orgSlug === 'jmu').statePatch;
    const run = async (extra: Record<string, unknown>) => {
        const state = {
            ...INITIAL_STATE, ...patch, ferias1_3: 0, manualFerias: false, feriasAntecipadas: false, tipoCalculo: 'comum',
            pensaoAlimenticiaAtiva: true, pensao: 3000, pensaoTipo: 'percentual', pensaoParcela13: 500, pensaoParcelaFerias: 400,
            ...extra,
        };
        return engine.calculateTotal(mapStateToAgencyParams(state, 'jmu', config));
    };
    const extras = { manualAdiant13: false, tipoCalculo: 'jan' };

    const without = await run(extras);
    const no = await run({ ...extras, pensaoTituloJudicial: false });
    const yes = await run({ ...extras, pensaoTituloJudicial: true });
    assert.equal(cents(no.netSalary), cents(without.netSalary));
    assert.equal(without.incomeTaxMemory!.mensal!.deducoes.pensaoAlimenticia, undefined);
    assert.equal(yes.incomeTaxMemory!.mensal!.deducoes.pensaoAlimenticia, 2100);
    assert.equal(cents(yes.incomeTaxMemory!.mensal!.baseCalculo), cents(without.incomeTaxMemory!.mensal!.baseCalculo) - 210000);
    assert.ok(yes.breakdown.irrf < without.breakdown.irrf);

    const fixed = await run({ ...extras, pensaoTituloJudicial: true, pensaoTipo: 'fixo' });
    assert.equal(fixed.incomeTaxMemory!.mensal!.deducoes.pensaoAlimenticia, 3000);
});
