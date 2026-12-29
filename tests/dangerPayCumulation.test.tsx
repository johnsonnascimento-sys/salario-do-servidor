import assert from 'node:assert/strict';
import test from 'node:test';
import React from 'react';
import { act, create, type ReactTestInstance } from 'react-test-renderer';
import { readFileSync } from 'node:fs';
import { DangerPayCard } from '../src/components/Calculator/cards/DangerPayCard';
import { DangerPayCumulationNotice } from '../src/components/Calculator/cards/DangerPayCumulationNotice';
import { GratificationCard } from '../src/components/Calculator/cards/GratificationCard';
import { styles } from '../src/components/Calculator/styles';
import { mapStateToAgencyParams } from '../src/services/agency/adapters/stateToParams';
import { AgencyCalculationEngine } from '../src/services/agency/engine/AgencyCalculationEngine';
import { INITIAL_STATE, type CalculatorState, type CourtConfig } from '../src/types';
import { hasDangerPay } from '../src/utils/dangerPayCumulation';

const period = { valid_from: '2025-02-01', valid_to: null, source: 'Fonte de teste' };
const federal = { ...period, pss: false as const, pssSource: 'PSS', incomeTaxSource: 'IR', funprespSource: 'Funpresp' };
const config: CourtConfig = {
    orgSlug: 'stj', powerName: 'PJU', dangerPayEnabled: true,
    federalDangerPay: { versions: [{ ...federal, rates: { danger: 10 } }] },
    pjuOccupationalCeiling: { versions: [period] },
    constitutionalCeilingReference: { versions: [{ ...period, amount: 46366.19, source: 'https://example.org/teto' }] },
    bases: { salario: { tecnico: { A1: 6000 } }, funcoes: { '0': 0 } }, values: {},
    historico_pss: { teste: { teto_rgps: 5000, faixas: [{ min: 0, max: 100000, rate: .1 }] } },
    historico_ir: { teste: 100 },
    historico_ir_brackets: { teste: [{ min: 0, max: Infinity, rate: .2, deduction: 0 }] },
    historico_ir_metadata: { teste: { validFrom: '2026-01-01', reference: 'Tabela sintética',
        rra: { reductionApplicable: false, deductDependents: false, deductComplementaryPension: false },
        payroll: { simplifiedDeduction: 0, reductionApplicable: false } } },
    payrollRules: { gajRate: .5, specificGratificationRate: .35, vrRateOnCj1: .1, monthDayDivisor: 30,
        overtimeMonthHours: 200, transportWorkdays: 22, transportDiscountRate: .06, irrfTopRate: .2 },
    careerCatalog: { noFunctionCode: '0', noFunctionLabel: 'Sem função', cargoLabels: {} },
};
const mpu: CourtConfig = { ...config, orgSlug: 'mpu', powerName: 'MPU',
    capabilities: JSON.parse(readFileSync('supabase/catalogs/mpu/mpu.json', 'utf8')).configuration.org_capabilities };
const danger = { id: 'danger-1', modality: 'danger' as const, dangerNoPssOption: true };
const manual = { id: 'm1', descricao: 'Adicional de Periculosidade', valor: 600, tipo: 'C' as const, incideIR: true, incidePSS: false };
const state: CalculatorState = { ...INITIAL_STATE, anoRef: 2026, mesRef: 'NOVEMBRO', cargo: 'tecnico', padrao: 'A1',
    funcao: '0', tabelaPSS: 'teste', tabelaIR: 'teste', regimePrev: 'antigo' };

const text = (node: ReactTestInstance): string => node.children.map(child => typeof child === 'string' ? child : text(child)).join('');
const alerts = (element: React.ReactElement): string[] => {
    let tree: ReturnType<typeof create>;
    act(() => { tree = create(element); });
    return tree!.root.findAllByProps({ role: 'alert' }).map(text);
};
const noop = () => {};

test('os dois cards avisam quando há GAE ou GAS com periculosidade', () => {
    for (const gratEspecificaTipo of ['gae', 'gas'] as const) {
        const current = { ...state, gratEspecificaTipo, occupationalPayEntries: [danger] };
        for (const element of [
            <GratificationCard state={current} update={noop} styles={styles} courtConfig={config} />,
            <DangerPayCard state={current} update={noop} entryId="danger-1" styles={styles} courtConfig={config} />,
        ]) {
            const found = alerts(element);
            assert.equal(found.length, 1);
            assert.match(found[0], gratEspecificaTipo === 'gas' ? /^Vedação: a GAS.*0000881-13\.2019\.4\.90\.8000.*art\. 9º, § 4º/ : /^Atenção: a GAE.*pode ser vedada.*01266\/2014/);
            assert.match(found[0], /a calculadora soma as duas/);
        }
    }
});

test('sem uma das verbas, ou com Perícia e Projeto, não há aviso', () => {
    const notice = (patch: Partial<CalculatorState>, court = config) =>
        alerts(<DangerPayCumulationNotice state={{ ...state, ...patch }} courtConfig={court} />);
    assert.deepEqual(notice({ gratEspecificaTipo: 'gas' }), []);
    assert.deepEqual(notice({ gratEspecificaTipo: '0', occupationalPayEntries: [danger] }), []);
    assert.deepEqual(notice({ gratEspecificaTipo: 'gas', occupationalPayEntries: [{ id: 'x', modality: 'xray' }] }), []);
    assert.deepEqual(notice({ gratEspecificaTipo: 'pericia', occupationalPayEntries: [danger] }, mpu), []);
});

test('rubrica manual de crédito conta, para órgãos sem o card', () => {
    assert.equal(hasDangerPay({ ...state, rubricasExtras: [manual] }), true);
    assert.equal(hasDangerPay({ ...state, rubricasExtras: [{ ...manual, tipo: 'D' }] }), false);
    assert.equal(alerts(<GratificationCard state={{ ...state, gratEspecificaTipo: 'gae', rubricasExtras: [manual] }}
        update={noop} styles={styles} courtConfig={{ ...config, dangerPayEnabled: false }} />).length, 1);
});

test('no MPU, o aviso não afirma vedação', () => {
    for (const gratEspecificaTipo of ['gas', 'gas_pesquisa'] as const) {
        const [found] = alerts(<DangerPayCumulationNotice state={{ ...state, gratEspecificaTipo, occupationalPayEntries: [danger] }} courtConfig={mpu} />);
        assert.match(found, /pode ser vedada.*Não encontramos norma do MPU/);
    }
});

test('o aviso não bloqueia: o motor soma GAE ou GAS e periculosidade', async () => {
    const engine = new AgencyCalculationEngine();
    for (const gratEspecificaTipo of ['gae', 'gas'] as const) {
        const run = (occupationalPayEntries: CalculatorState['occupationalPayEntries']) => engine.calculateTotal(
            mapStateToAgencyParams({ ...state, gratEspecificaTipo, occupationalPayEntries }, 'stj', config));
        const [base, both] = [await run([]), await run([danger])];
        assert.equal(both.breakdown.occupationalPayMemory.status, 'ready');
        assert.equal(both.breakdown.occupationalPayMemory.amount, 600);
        assert.equal(Math.round((both.netSalary - base.netSalary) * 100), 48000);
    }
});
