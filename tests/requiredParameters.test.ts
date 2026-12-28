import assert from 'node:assert/strict';
import test from 'node:test';
import { AgencyCalculationEngine } from '../src/services/agency/engine/AgencyCalculationEngine';
import { calculateBenefits } from '../src/services/agency/engine/modules/benefitsCalculations';
import { calculateDailies } from '../src/services/agency/engine/modules/dailiesCalculations';
import { calculateHousingAllowance } from '../src/services/agency/engine/modules/housingAllowanceCalculations';
import { mapStateToAgencyParams } from '../src/services/agency/adapters/stateToParams';
import { resolveOrgCapabilities } from '../src/services/config/orgCapabilities';
import { formatSpecificGratificationRate } from '../src/utils/gratificationSelection';
import { formatNightShiftRule } from '../src/utils/nightShiftLabels';
import { INITIAL_STATE, type CalculatorState, type CourtConfig } from '../src/types';

const complete = {
    bases: { salario: { tecnico: { A1: 5000 } }, funcoes: { fc1: 1000 } },
    values: { deducao_dep: 189.59, cj1_integral_base: 10000 },
    historico_pss: { teste: { teto_rgps: 8000, faixas: [{ min: 0, max: 100000, rate: 0.1 }] } },
    historico_ir: { teste: 0 },
    historico_ir_brackets: { teste: [{ min: 0, max: Infinity, rate: 0.1, deduction: 0 }] },
    payrollRules: { gajRate: 1.4, specificGratificationRate: 0.35, vrRateOnCj1: 0.065, monthDayDivisor: 30, overtimeMonthHours: 200,
        overtimeMultipliers: { he50: 1.5, he100: 2 }, transportWorkdays: 22, transportDiscountRate: 0.06, irrfTopRate: 0.275 },
    careerCatalog: { noFunctionCode: '0', noFunctionLabel: 'Sem função', cargoLabels: {} },
    nightShift: { enabled: true, rate: 0.25, reducedHourMinutes: 52.5, blockForCommissioned: false, applyToOvertime: true },
} as unknown as CourtConfig;

const without = (...path: string[]): CourtConfig => {
    const copy = structuredClone(complete) as any;
    const key = path.pop()!;
    delete path.reduce((node, item) => node[item], copy)[key];
    return copy;
};
const total = (config: CourtConfig, patch: Partial<CalculatorState> = {}) => new AgencyCalculationEngine().calculateTotal(mapStateToAgencyParams({
    ...INITIAL_STATE, cargo: 'tecnico', padrao: 'A1', funcao: '0', periodo: 1, tabelaPSS: 'teste', tabelaIR: 'teste',
    regimePrev: 'antigo', mesRef: 'JANEIRO', anoRef: 2026, ...patch,
} as CalculatorState, 'teste', config));

const overtime = { overtimeEntries: [{ id: 'he', qtd50: 10, qtd100: 0, isEA: false, excluirIR: false }] } as Partial<CalculatorState>;
const night = { nightShiftEntries: [{ id: 'an', horasRelogio: 7, isEA: false, excluirIR: false }] } as Partial<CalculatorState>;

const cases: Array<[string, string[], Partial<CalculatorState>, RegExp]> = [
    ['vencimento', ['bases', 'salario', 'tecnico', 'A1'], {}, /^Vencimento pendente/],
    ['função', ['bases', 'funcoes', 'fc1'], { funcao: 'fc1' }, /^Função pendente/],
    ['GAJ', ['payrollRules', 'gajRate'], {}, /^GAJ pendente/],
    ['valor de referência do AQ', ['values', 'cj1_integral_base'], { aqTituloVR: 1 }, /^Adicional de qualificação pendente/],
    ['GAE/GAS', ['payrollRules', 'specificGratificationRate'], { gratEspecificaTipo: 'gas' }, /^Gratificação específica pendente/],
    ['divisor da hora extra', ['payrollRules', 'overtimeMonthHours'], overtime, /^Valor da hora pendente/],
    ['hora noturna', ['nightShift', 'reducedHourMinutes'], night, /^Adicional noturno pendente: a duração/],
    ['percentual noturno', ['nightShift', 'rate'], night, /^Adicional noturno pendente: o percentual/],
    ['dedução por dependente', ['values', 'deducao_dep'], { dependentes: 1 }, /^Imposto de renda pendente: a dedução/],
    ['faixas do IR', ['historico_ir_brackets', 'teste'], {}, /^Imposto de renda pendente: a tabela/],
];

for (const [label, path, patch, message] of cases) {
    test(`sem o cadastro, avisa em vez de presumir: ${label}`, async () => {
        assert.ok((await total(complete, patch)).netSalary > 0, 'com o cadastro completo, calcula');
        await assert.rejects(total(without(...path), patch), (error: Error) => message.test(error.message));
    });
}

test('parâmetro ausente não bloqueia a folha que não o usa', async () => {
    const expected = (await total(complete)).netSalary;
    for (const [, path, patch] of cases) {
        if (!Object.keys(patch).length) continue;
        assert.equal((await total(without(...path)) ).netSalary, expected, path.join('.'));
    }
});

test('divisor informado pela pessoa dispensa o divisor do órgão', async () => {
    const entry = { ...overtime.overtimeEntries![0], divisor: 175 };
    assert.ok((await total(without('payrollRules', 'overtimeMonthHours'), { overtimeEntries: [entry] })).netSalary > 0);
});

test('diária em assessoramento e desconto dos auxílios avisam sem valor ou divisor', async () => {
    const derivedFromMinister = { enabled: true, ministerPerDiem: 1000, assistancePercentage: 0.8, ratesPercentages: { juiz: 0.95, tecnico: 0.5 } };
    const dailies = (derived: object, rules = complete.payrollRules) => ({ ...complete, payrollRules: rules,
        dailies: { enabled: true, normProfile: 'stm', rates: {}, embarkationAdditional: { completo: 0, metade: 0 },
            externalGloss: { hospedagem: 0, alimentacao: 0, transporte: 0 }, derivedFromMinister: derived } }) as unknown as CourtConfig;
    const run = (config: CourtConfig, patch: object = {}) => calculateDailies(mapStateToAgencyParams({ ...INITIAL_STATE, cargo: 'tecnico', padrao: 'A1',
        funcao: '0', diariasQtd: 1, diariasAssessoramentoMagistrado: true, diariasAutoridadeAssistida: 'juiz_federal',
        diariasDescontarAlimentacao: false, diariasDescontarTransporte: false, ...patch } as CalculatorState, 'teste', config));

    assert.equal((await run(dailies(derivedFromMinister))).valorUnitario, 760);
    await assert.rejects(run(dailies({ ...derivedFromMinister, ministerPerDiem: undefined })), /Diárias pendentes: a diária/);
    await assert.rejects(run(dailies({ ...derivedFromMinister, ratesPercentages: {} })), /Diárias pendentes: a diária/);

    const food = { auxAlimentacao: 2200, auxAlimentacaoModo: 'manual', diariasDescontarAlimentacao: true, diariasDiasDescontoAlimentacao: 1 };
    assert.equal((await run(dailies(derivedFromMinister), food)).descAlim, 100);
    const noDays = { ...complete.payrollRules!, transportWorkdays: undefined } as unknown as typeof complete.payrollRules;
    await assert.rejects(run(dailies(derivedFromMinister, noDays), food), /Diárias pendentes: o divisor/);
    assert.ok(Number.isFinite((await run(dailies(derivedFromMinister, noDays))).valor));
});

test('auxílio-alimentação proporcional avisa quando faltam os dias do mês', async () => {
    const menus = { food_allowance: [{ label: '2025_jan', value: 1000 }, { label: '2025_maio15', value: 1200 }], preschool_allowance: [] };
    const run = (config: CourtConfig) => calculateBenefits(mapStateToAgencyParams({ ...INITIAL_STATE, cargo: 'tecnico', padrao: 'A1', funcao: '0',
        mesRef: 'MAIO', anoRef: 2025, auxAlimentacaoModo: 'auto' } as CalculatorState, 'teste', { ...config, menus } as CourtConfig));
    const paid = (await run(complete)).auxAlimentacao;
    assert.ok(paid > 1000 && paid < 1200);
    await assert.rejects(run(without('payrollRules', 'transportWorkdays')), /^Error: Auxílio-alimentação pendente/);
});

test('auxílio-moradia usa os dias úteis cadastrados e avisa sem eles', () => {
    const run = (days?: number, informed?: number) => calculateHousingAllowance({
        ...mapStateToAgencyParams({ ...INITIAL_STATE, funcao: 'cc5' } as CalculatorState, 'mpu', complete),
        competencia: '2026-07', auxilioMoradiaAtivo: true,
        auxilioMoradiaInput: { modalidade: 'hibrido', cargoReferencia: 'cc5', despesaComprovada: 9000, diasPresenciais: 10, diasUteisMes: informed, semImovelOuAcumulacao: true },
        agencyConfig: { ...complete, commission: { versions: [{ validFrom: '2026-07-01', source: 'Teste', cjIntegral: { cc5: 8000 } }] },
            housingAllowance: { enabled: true, versions: [{ valid_from: '2025-01-01', valid_to: null, source: 'Teste', rateOnCommissionCargo: 0.25,
                eligibleCargoCodes: ['cc5'], hybridEnabled: true, defaultBusinessDays: days, incidences: { ir: false, pss: false, funpresp: false, ceiling: false } }] },
        } as unknown as CourtConfig,
    });
    assert.deepEqual([run(20).businessDays, run(20).amount], [20, 1000]);
    assert.equal(run(20, 25).amount, 800, 'o valor informado prevalece');
    assert.equal(run(undefined).status, 'pending');
});

test('graduação do AQ só paga ao cargo cadastrado, inclusive em simulação salva', async () => {
    const config = structuredClone(complete) as any;
    config.bases.salario.analista = { A1: 5000 };
    config.adjustment_schedule = [{ period: 0, percentage: 0 }, { period: 1, percentage: 0 }];
    config.aqRules = { percentOptions: { training: [], titles: [{ value: 0.05, label: 'Graduação (5%)', careers: ['tecnico'] }, { value: 0.1, label: 'Mestrado (10%)' }] } };
    const title = async (cargo: string, aqTituloPerc: number) =>
        (await total(config, { cargo, aqTituloPerc, periodo: 0, anoRef: 2025 })).breakdown.aqTitulo;
    assert.deepEqual([await title('tecnico', 0.05), await title('tecnico', 5)], [250, 250]);
    assert.deepEqual([await title('analista', 0.05), await title('analista', 5)], [0, 0]);
    assert.equal(await title('analista', 0.1), 500);
});

test('capacidades e textos não presumem números', () => {
    const caps = resolveOrgCapabilities({} as CourtConfig);
    assert.deepEqual([caps.aq.titleOptions, caps.aq.trainingOptions, caps.overtime.weeklyHoursPresets], [[], [], []]);
    assert.deepEqual([caps.overtime.defaultDivisor, caps.overtime.monthlyHourCap], [0, undefined]);
    assert.equal(formatSpecificGratificationRate('gas', {} as CourtConfig), 'percentual não cadastrado');
    assert.deepEqual(formatNightShiftRule(complete.nightShift), { rate: '+25%', hour: '52m30s' });
    assert.deepEqual(formatNightShiftRule(undefined), { rate: 'percentual não cadastrado', hour: 'duração não cadastrada' });
});
