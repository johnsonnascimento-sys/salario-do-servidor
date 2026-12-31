import assert from 'node:assert/strict';
import test from 'node:test';
import { mapStateToAgencyParams } from '../src/services/agency/adapters/stateToParams';
import { AgencyCalculationEngine } from '../src/services/agency/engine/AgencyCalculationEngine';
import { calculateCommissionInss } from '../src/services/agency/engine/modules/commissionCalculations';
import { federalTablesUsed } from '../src/services/agency/engine/modules/payrollTables';
import { mapEffectiveConfigToCourtConfig } from '../src/services/config/mapEffectiveConfig';
import { INITIAL_STATE, type CalculatorState, type CourtConfig } from '../src/types';
import { mapCalculationResult } from '../src/utils/mapCalculationResult';
import { buildCalculatorSnapshot } from '../src/utils/calculatorState';
import { buildPayslipHeaderFields } from '../src/utils/exportHeader';
import { payrollTableRows, payrollTablesOutdatedText } from '../src/utils/payrollTables';

// Valores sintéticos, sem dependência do catálogo em produção.
const config: CourtConfig = {
    orgSlug: 'jmu',
    bases: { salario: { tecnico: { A1: 6000 } }, funcoes: {} },
    values: { food_allowance: 900, pre_school: 250 },
    historico_pss: { teste: { teto_rgps: 5000, faixas: [{ min: 0, max: 100000, rate: 0.1 }], validFrom: '2026-01-01', validTo: '2026-12-31' } },
    historico_ir: { teste: 100 }, historico_ir_brackets: { teste: [{ min: 0, max: Infinity, rate: 0.2, deduction: 100 }] },
    historico_ir_metadata: { teste: { validFrom: '2026-01-01', reference: 'sintética', rra: {} as any } },
    rgps: { versions: [{ validFrom: '2026-01-01', validTo: '2026-12-31', teto: 5000, faixas: [{ ate: 5000, aliq: 0.1 }], source: 'sintética' }] },
    payrollRules: {
        gajRate: 0.5, specificGratificationRate: 0, vrRateOnCj1: 0.05, monthDayDivisor: 30,
        overtimeMonthHours: 200, transportWorkdays: 22, transportDiscountRate: 0.06, irrfTopRate: 0.2,
    },
    careerCatalog: { noFunctionCode: '0', noFunctionLabel: 'Sem função', cargoLabels: {} },
};
const state: CalculatorState = {
    ...INITIAL_STATE, cargo: 'tecnico', padrao: 'A1', funcao: '0', tabelaPSS: 'teste', tabelaIR: 'teste', mesRef: 'OUTUBRO', anoRef: 2026,
};
const pss = { label: 'PSS', validFrom: '2026-01-01', validTo: '2026-12-31' };
const incomeTax = { label: 'Imposto de Renda', validFrom: '2026-01-01', validTo: null };

test('folha federal informa as tabelas usadas, que seguem para o contracheque salvo e os arquivos', async () => {
    const result = await new AgencyCalculationEngine().calculateTotal(mapStateToAgencyParams(state, 'jmu', config));
    const calculated = mapCalculationResult(result, undefined);
    assert.deepEqual(calculated.tablesUsed, [pss, incomeTax]);
    const snapshot = buildCalculatorSnapshot(state, calculated);
    assert.deepEqual(snapshot.tablesUsed, calculated.tablesUsed);
    const header = Object.fromEntries(buildPayslipHeaderFields({ ...state, ...snapshot } as CalculatorState, null));
    assert.equal(header['Tabela: PSS'], 'vigência de 01/2026 a 12/2026');
    assert.equal(header['Tabela: Imposto de Renda'], 'vigência desde 01/2026');
});

test('sem vínculo efetivo vale a tabela do INSS; cedido informa o desconto da origem', () => {
    const params = { ...mapStateToAgencyParams(state, 'jmu', config), competencia: '2026-10' };
    assert.deepEqual(federalTablesUsed({ ...params, commissionProfile: { kind: 'exclusive_cj' } as any }),
        [{ ...pss, label: 'INSS' }, incomeTax]);
    assert.deepEqual(federalTablesUsed({ ...params, commissionProfile: { kind: 'external' } as any }), [incomeTax]);
});

test('comissionado sem vínculo em mês futuro usa o último INSS publicado; antes da primeira tabela recusa', () => {
    const at = (competencia: string) => ({
        ...mapStateToAgencyParams(state, 'jmu', config), competencia, commissionProfile: { kind: 'exclusive_cj' } as any,
    });
    assert.equal(calculateCommissionInss(at('2027-01'), 4000).amount, calculateCommissionInss(at('2026-12'), 4000).amount);
    assert.deepEqual(federalTablesUsed(at('2027-01'))[0], { ...pss, label: 'INSS' });
    assert.throws(() => calculateCommissionInss(at('2025-12'), 4000), /tabela de INSS/);
});

test('mês fora da vigência é dito por extenso', () => {
    assert.equal(payrollTablesOutdatedText([pss, incomeTax], '2026-12'), undefined);
    assert.equal(payrollTablesOutdatedText([pss, incomeTax], '2027-01'),
        'Ainda não há tabela de previdência para 01/2027: a conta usa a última publicada.');
    assert.equal(payrollTablesOutdatedText([pss], '2025-12'),
        'Não há tabela de previdência cadastrada para 12/2025: a conta usa a de outro período.');
    assert.deepEqual(payrollTableRows(undefined, '2027-01'), []);
});

test('vigência do PSS vem da configuração', () => {
    const court = mapEffectiveConfigToCourtConfig({
        org_slug: 'jmu', org_name: 'JMU', power_name: 'PJU',
        pss_tables: { 2026: { ceiling: 5000, rates: [], valid_from: '2026-01-01', valid_to: '2026-12-31' }, 2025: { ceiling: 4000, rates: [] } },
    } as any);
    assert.deepEqual([court.historico_pss['2026'].validFrom, court.historico_pss['2026'].validTo], ['2026-01-01', '2026-12-31']);
    assert.equal('validFrom' in court.historico_pss['2025'], false);
});
