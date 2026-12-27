import assert from 'node:assert/strict';
import { readFileSync, writeFileSync } from 'node:fs';
import test from 'node:test';
import { gunzipSync, gzipSync } from 'node:zlib';
import { militaryRankGroups, withMilitaryDefaults } from '../src/services/agency/adapters/militaryStateToParams';
import { mapStateToAgencyParams } from '../src/services/agency/adapters/stateToParams';
import { AgencyCalculationEngine } from '../src/services/agency/engine/AgencyCalculationEngine';
import { mapEffectiveConfigToCourtConfig } from '../src/services/config/mapEffectiveConfig';
import { INITIAL_STATE, type CourtConfig } from '../src/types';
import { buildCalculatorResultRows } from '../src/utils/calculatorResultRows';
import { militaryAuditRows } from '../src/utils/militaryPayslip';
import { militaryEffectiveConfig } from './fixtures/militaryConfig';
import { functionCases, payrollCases, type PayrollCase, type ReferenceConfig } from './fixtures/pmSpReferenceCases';

const PATH = 'tests/fixtures/pm-sp-extraction-reference.json.gz';
const effective = (patch: (config: any) => void = () => undefined) => {
    const config: any = militaryEffectiveConfig(path => readFileSync(path, 'utf8'));
    patch(config);
    return mapEffectiveConfigToCourtConfig(config);
};
const configs: Record<ReferenceConfig, CourtConfig> = {
    publicada: effective(),
    sem_truncamento: effective(config => { delete config.military_payroll_rules.cents_truncation; }),
    teto_ligado: effective(config => { for (const item of config.abate_teto_activation.versions) item.enabled = true; }),
    // A configuração de teste não tem a tabela de IR de 2025; antecipar a de 2026 abre as competências daquele ano.
    tabela_2025: effective(config => { config.ir_deduction['2026'].valid_from = '2025-07-01'; }),
};
const engine = new AgencyCalculationEngine();

/** Mantém a ordem das chaves e distingue valor ausente, não numérico e zero negativo. */
const serialize = (value: unknown) => JSON.stringify(value, (_, item) =>
    item === undefined ? '<ausente>'
        : typeof item === 'number' && (!Number.isFinite(item) || Object.is(item, -0)) ? `<${Object.is(item, -0) ? '-0' : item}>`
            : item);
const outcome = async (run: () => unknown) => {
    try {
        return serialize(await run());
    } catch (error) {
        return serialize({ erro: (error as Error).message });
    }
};

/** Resultado do motor, linhas do holerite e memória exportada. */
async function payroll(item: PayrollCase) {
    const config = configs[item.config];
    const base = withMilitaryDefaults({ ...INITIAL_STATE, ...item.state } as any, config);
    const state = { ...base, military: { ...base.military!, ...structuredClone(item.military) } };
    const result = await engine.calculateTotal(mapStateToAgencyParams(state, 'pmesp', config));
    const calculated = {
        ...state, vencimento: result.breakdown.vencimento ?? 0, gaj: result.breakdown.gaj ?? 0,
        pss: result.breakdown.pss ?? 0, irMensal: result.breakdown.irrf ?? 0, liquido: result.netSalary,
        totalBruto: result.totalGross, totalDescontos: result.totalDeductions, totalBeneficios: result.totalBenefits,
        incomeTaxMemory: result.incomeTaxMemory, militaryMemory: result.breakdown.militaryPayrollMemory,
    };
    return { result, linhas: buildCalculatorResultRows(calculated as any, config, 'pmesp').resultRows, memoria: militaryAuditRows(calculated as any) };
}

async function build(): Promise<Record<string, string>> {
    const ranks = militaryRankGroups(configs.publicada).flatMap(group => group.padroes.map(([padrao]) => ({ cargo: group.cargo, padrao })));
    const entries: [string, string][] = [];
    for (const item of payrollCases(ranks)) entries.push([`folha/${item.id}`, await outcome(() => payroll(item))]);
    for (const [id, run] of functionCases(configs)) entries.push([`funcao/${id}`, await outcome(run)]);
    assert.equal(new Set(entries.map(([id]) => id)).size, entries.length, 'identificador repetido na grade');
    return Object.fromEntries(entries);
}

test('PMESP: cálculo, avisos, holerite e memória iguais à referência gravada', async () => {
    const actual = await build();
    if (process.env.PM_SP_REFERENCIA === 'gravar') writeFileSync(PATH, gzipSync(JSON.stringify(actual), { level: 9 }));
    const expected: Record<string, string> = JSON.parse(gunzipSync(readFileSync(PATH)).toString('utf8'));
    assert.deepEqual(Object.keys(actual), Object.keys(expected), 'a grade mudou');
    const changed = Object.keys(expected).filter(id => actual[id] !== expected[id]);
    // O primeiro caso diferente sai campo a campo; se só a ordem das chaves mudou, o texto inteiro.
    for (const id of changed.slice(0, 1)) {
        assert.deepEqual(JSON.parse(actual[id]), JSON.parse(expected[id]), `${changed.length} caso(s) diferente(s); primeiro: ${id}`);
        assert.equal(actual[id], expected[id], id);
    }
});
