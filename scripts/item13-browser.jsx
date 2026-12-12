import React, { Profiler, useLayoutEffect, useRef } from 'react';
import { createRoot } from 'react-dom/profiling';
import { MemoryRouter } from 'react-router-dom';
import { INITIAL_STATE } from '../src/types';
import { AgencyCalculationEngine } from '../src/services/agency/engine/AgencyCalculationEngine';
import { mapStateToAgencyParams } from '../src/services/agency/adapters/stateToParams';
import { emptyAct, filterCatalog } from '../src/services/admin/normativeCatalog';
import { listPayslips } from '../src/services/user/payslipService';
import { AdminService } from '../src/services/admin/AdminService';
import { DynamicPayrollForm } from '../src/components/Calculator/DynamicPayrollForm';
import { styles } from '../src/components/Calculator/styles';
import { CALCULATOR_STEP } from '../src/components/Calculator/calculatorSections';
import { useCalculatorResults } from '../src/hooks/calculator/useCalculatorResults';
import { useCalculatorState } from '../src/hooks/calculator/useCalculatorState';

const version = { valid_from: '2026-11-01', valid_to: null };
const source = 'https://example.invalid/item13';
const pss = rate => ({ teto_rgps: 8000, faixas: [{ min: 0, max: 100000, rate }] });
const config = {
  orgSlug: 'jmu', powerName: 'PJU',
  bases: { salario: { teste: { A1: 20000 } }, funcoes: { fc1: 2200 } },
  careerCatalog: { noFunctionCode: '0', noFunctionLabel: 'Sem função', cargoLabels: {} },
  payrollRules: { gajRate: 1.4, specificGratificationRate: .35, vrRateOnCj1: .065,
    monthDayDivisor: 30, overtimeMonthHours: 200, transportWorkdays: 22,
    transportDiscountRate: .06, irrfTopRate: .2 },
  historico_pss: { ensaio: pss(.1), anterior: pss(.08) },
  historico_ir: { ensaio: 100 }, historico_ir_brackets: {}, values: { deducao_dep: 100 },
  nightShift: { enabled: true, rate: .25, reducedHourMinutes: 52.5,
    blockForCommissioned: false, applyToOvertime: true },
  constitutionalCeilingReference: { versions: [{ ...version, amount: 45000, source }] },
  abateTetoActivation: { versions: [{ ...version, enabled: true }] },
  abateTetoRules: { versions: [{ ...version, source, rubrics: {
    vencimento: { kind: 'monthly', provision: 'Ensaio' }, gaj: { kind: 'monthly', provision: 'Ensaio' },
    auxAlimentacao: { kind: 'excluded', provision: 'Ensaio' },
  } }] },
};
const base = { ...INITIAL_STATE, nome: 'Ensaio sintético', anoRef: 2026, mesRef: 'NOVEMBRO',
  regimePrev: 'antigo', cargo: 'teste', padrao: 'A1', funcao: '0', dependentes: 0,
  tabelaPSS: 'ensaio', tabelaIR: 'ensaio', auxAlimentacao: 0, auxTransporteGasto: 0 };
const complex = {
  ...base,
  rubricasExtras: Array.from({ length: 10 }, (_, i) => ({
    id: 'r' + (i + 1), descricao: 'Crédito sintético ' + (i + 1), valor: 101 + i,
    tipo: 'C', incideIR: true, incidePSS: false, isEA: false, pssCompetenciaSeparada: false,
  })),
  overtimeEntries: [2, 3].map(qtd50 => ({ id: 'he' + qtd50,
    qtd50, qtd100: 1, divisor: 200, isEA: false, excluirIR: false })),
  nightShiftEntries: [{ id: 'noturno', horasRelogio: 7, divisor: 200, isEA: false, excluirIR: false }],
  substitutionEntries: [{ id: 'substituição', dias: { fc1: 3 }, isEA: false, pssIsEA: false }],
  pensionRetroEntries: [{ id: 'retro', competencia: '2025-07', tabelaPSS: 'anterior',
    baseRppsOriginal: 3000, baseRppsDevida: 6000, contribuicaoRppsRecolhida: 240,
    baseComplementarOriginal: 0, baseComplementarDevida: 0, contribuicaoComplementarRecolhida: 0 }],
};
const agency = { slug: 'jmu', name: 'Órgão sintético', type: 'PJU' };
const engine = new AgencyCalculationEngine();

const ids = Array.from({ length: 1000 }, (_, i) => String(i + 1));
const acts = ids.map((id, i) => ({
  id, revision: 1, document: {
    ...emptyAct(), issuer: 'Órgão sintético', number: id, year: '2026',
    summary: 'Desempenho de catálogo', validFrom: '2026-01-01',
    applications: ['jmu', 'global', 'cjf'].map((org, j) => ({
      id: id + ':' + j, org, subject: 'Ensaio', rule: 'Sintética', provision: 'Art. 1',
      from: '2026-01-01', to: '', impact: '', status: 'implemented', evidence: '',
    })),
    relations: [1, 2].map((offset, j) => {
      const targetId = ids[(i + ids.length - offset) % ids.length];
      return { targetId, applicationId: targetId + ':' + j,
        kind: j === 0 ? 'amends' : 'repeals', provision: 'Art. 2', from: '2026-05-01' };
    }),
  },
}));

const filters = { query: 'desempenho', org: 'jmu', status: 'implemented', date: '2026-11-01', archived: false };
const commits = [];
const record = (id, phase, actualDuration, baseDuration, startTime, commitTime) =>
  commits.push({ id, phase, actualDuration, baseDuration, startTime, commitTime });

function Workload() {
  const editing = useCalculatorState();
  const { state, updateMany } = editing;
  useLayoutEffect(() => updateMany(complex), [updateMany]);
  const result = useCalculatorResults(state, engine, config, agency);
  const renders = useRef(0);
  window.item13UI = { status: result.calculationStatus, error: result.calculationError, renders: ++renders.current };
  return <Profiler id="DynamicPayrollForm" onRender={record}>
    <DynamicPayrollForm {...editing} step={CALCULATOR_STEP.incomeTax}
      state={result.effectiveState} inputState={state} courtConfig={config} styles={styles}
      resultRows={result.resultRows} calculationReady={result.calculationStatus === 'ready'}
      calculationError={result.calculationError} pensionContexts={result.pensionContexts} />
  </Profiler>;
}

async function measureCpu() {
  const params = mapStateToAgencyParams(complex, agency.slug, config);
  const control = mapStateToAgencyParams(base, agency.slug, config);
  const calc = () => engine.calculateTotal(params);
  const calcComplete = () => engine.calculateTotal({ ...params, abateTetoVersion: undefined });
  const calcCeiling = () => engine.calculateTotal(control);
  const filter = () => filterCatalog(acts, filters);
  const result = await calc();
  const full = await calcComplete();
  const controlResult = await calcCeiling();
  const measured = { ceiling: result.breakdown.abateTeto, control: controlResult.breakdown.abateTeto,
    overtime: full.breakdown.overtimeCalculatedEntries?.length, overtimeTotal: full.breakdown.heTotal,
    nightShift: full.breakdown.adicionalNoturnoTotal, substitution: full.breakdown.substituicao,
    pension: full.breakdown.pssEA, historical: full.pensionMemory?.retroativos,
    rubrics: params.rubricasExtras?.length, acts: acts.length, matches: filter().length };
  if (measured.ceiling?.status !== 'out_of_scope' || measured.control?.amount !== 3000 ||
      measured.overtime !== 2 || measured.rubrics !== 10 ||
      [measured.overtimeTotal, measured.nightShift, measured.substitution, measured.pension].some(value => !(value > 0))) {
    throw new Error(JSON.stringify(measured));
  }
  async function measure(task) {
    for (let i = 0; i < 10; i++) await task();
    const times = [];
    for (let i = 0; i < 30; i++) {
      const start = performance.now();
      await task();
      times.push(performance.now() - start);
    }
    return times;
  }
  const engineMs = await measure(calc);
  const engineCompleteMs = await measure(calcComplete);
  const engineCeilingMs = await measure(calcCeiling);
  for (let i = 0; i < 10; i++) filter();
  const filterMs = [];
  for (let i = 0; i < 30; i++) {
    const start = performance.now();
    filter();
    filterMs.push(performance.now() - start);
  }
  return { engineMs, engineCompleteMs, engineCeilingMs, filterMs, measured };
}

async function measureNetwork() {
  const results = [];
  for (let page = 1; page <= 10; page++) results.push(await listPayslips({ page, pageSize: 10 }));
  const orgs = [];
  for (let page = 1; ; page++) {
    const result = await AdminService.listOrgConfigs(page);
    orgs.push(...result.data);
    if (!result.hasNext) break;
  }
  if (results.some(r => r.data.length !== 10 || r.count !== 100 ||
      r.data.some(row => 'calculator_state' in row || 'result_rows' in row)) ||
      orgs.length !== 104 || new Set(orgs.map(row => row.id)).size !== 104 ||
      orgs.some(row => 'configuration' in row)) {
    throw new Error('Contagem inesperada na resposta');
  }
}

window.item13 = { measureCpu, measureNetwork, commits, mount() {
  createRoot(document.getElementById('root')).render(
    <MemoryRouter><Profiler id="Ensaio" onRender={record}><Workload /></Profiler></MemoryRouter>,
  );
} };
