import test from 'node:test';
import assert from 'node:assert/strict';
import { INITIAL_STATE, type CourtConfig } from '../src/types';
import type { LicencaBageState } from '../src/types/licenca';
import { mapStateToAgencyParams } from '../src/services/agency/adapters/stateToParams';
import { acquiredLeaveDays, resolveCompensatoryLeaveRule, calculateCompensatoryLeaves } from '../src/services/agency/engine/modules/leaveCalculations';

const rule = { id: 'lotacao_bage', label: 'Bagé', validFrom: '2025-01', acquisitionDays: 4,
    maxDaysPerMonth: 7, reference: 'Res. 366/2025', conversionStatus: 'confirmed' as const, conversionDivisor: 'payroll' as const, incidences: { ir: false, pss: false } };
const config: CourtConfig = {
    compensatoryLeaveRules: { versions: [rule] },
    careerCatalog: { noFunctionCode: '0', noFunctionLabel: 'Sem função', cargoLabels: {} },
    payrollRules: {
        gajRate: 1.4, monthDayDivisor: 30, vrRateOnCj1: 0.05, specificGratificationRate: 0.35,
        overtimeMonthHours: 175, transportWorkdays: 22, transportDiscountRate: 0.06, irrfTopRate: 0.275,
    },
    historico_pss: {}, historico_ir: {}, historico_ir_brackets: {}, values: {},
    bases: { salario: { tecnico: { C13: 1000 } }, funcoes: { fc1: 600 } },
};

const simulateBage = (licencaBage: LicencaBageState, agencyConfig = config, anoRef = 2026, licencaComplementoBase?: number) =>
    calculateCompensatoryLeaves(mapStateToAgencyParams({
        ...INITIAL_STATE, mesRef: 'DEZEMBRO', anoRef, licencaBage, licencaComplementoBase,
        periodo: 0, cargo: 'tecnico', padrao: 'C13', funcao: 'fc1', aqTituloPerc: 0, aqTreinoPerc: 0,
    }, 'jmu', agencyConfig));

test('aquisição proporcional não descarta fração e respeita limite mensal', () => {
    assert.equal(acquiredLeaveDays(1, rule), 0.25);
    assert.equal(acquiredLeaveDays(27, rule), 6.75);
    assert.equal(acquiredLeaveDays(28, rule), 7);
    assert.equal(acquiredLeaveDays(31, rule), 7);
    for (const invalid of [-1, NaN, Infinity, 32, 1.5]) assert.equal(acquiredLeaveDays(invalid, rule), 0);
});

test('vigência da licença de Bagé é independente do regime histórico', () => {
    assert.equal(resolveCompensatoryLeaveRule(config, rule.id, '2024-12'), undefined);
    assert.equal(resolveCompensatoryLeaveRule(config, rule.id, '2025-01'), rule);
    assert.equal(resolveCompensatoryLeaveRule(config, rule.id, '2026-12'), rule);
    assert.equal(resolveCompensatoryLeaveRule(config, 'historica', '2026-12'), undefined);
});

test('conversão simulada exige regra vigente e prescinde do campo antigo de confirmação de residência', async () => {
    const leave = { dias: 14, incluirAbono: false };
    const expected = { historical: 0, bage: 1400, total: 1400 };
    assert.deepEqual(await simulateBage(leave), expected);
    assert.deepEqual(await simulateBage({ ...leave, residenciaConfirmada: false }), expected);
    await assert.rejects(simulateBage(leave, config, 2024), /regra vigente/);
    await assert.rejects(simulateBage(leave, {
        ...config, compensatoryLeaveRules: { versions: [{ ...rule, incidences: undefined }] },
    }), /incidências/);
});

test('conversão de saldo acumulado preserva fração e usa a composição própria de Bagé', async () => {
    const leave = { dias: 14.25, incluirAbono: false };
    assert.equal((await simulateBage(leave, config, 2026, 300)).bage, 1425); // Campo legado não integra a base.
    const withOtherParts = { ...leave, outrasParcelasBase: 300 };
    assert.equal((await simulateBage(withOtherParts)).bage, 1567.5); // (1000 + 1400 + 600 + 300) / 30 × 14,25.
    assert.equal((await simulateBage({
        ...withOtherParts, composicaoBase: { parcelas: { funcao: false } },
    })).bage, 1282.5);
    assert.equal((await simulateBage({ ...withOtherParts, dias: 0 })).bage, 0);
});


test('outubro/2025: duas licenças de 4 e 7 dias reproduzem a referência apresentada', async () => {
    const agencyConfig: CourtConfig = {
        ...config,
        bases: { salario: { analista: { C13: 9292.14 } }, funcoes: { cj3: 10029.94 } },
    };
    const result = await calculateCompensatoryLeaves(mapStateToAgencyParams({
        ...INITIAL_STATE, mesRef: 'OUTUBRO', anoRef: 2025,
        licencaDias: 4, incluirAbonoLicenca: false, baseLicenca: 'auto', periodo: 0, cargo: 'analista', padrao: 'C13',
        funcao: 'cj3', aqTituloPerc: 7.5, aqTreinoPerc: 0, licencaBage: { dias: 7, incluirAbono: false },
    }, 'jmu', agencyConfig));
    assert.equal(result.historical, 4403.73);
    assert.equal(result.bage, 7706.53);
    assert.equal(result.total, 12110.26);
});

test('regime histórico do CJF limita a 4 dias inteiros a carreira e não bloqueia pelo nível do CJ', async () => {
    const compensatoryLeave = { validFrom: '2026-01-01', validTo: '2026-06-01', source: 'Resoluções CJF nº 965 e 971/2025',
        documentedGross: true, maxDays: 4, eligibleFunctions: ['cj2', 'cj3', 'cj4'] };
    const cjf = (rule: Partial<typeof compensatoryLeave> = compensatoryLeave) => ({ ...config,
        bases: { ...config.bases, funcoes: { cj1: 600 } }, commission: { versions: [], compensatoryLeave: rule } }) as unknown as CourtConfig;
    const simulate = async (licencaDias: number, mesRef = 'MARÇO', agencyConfig = cjf()) => (await calculateCompensatoryLeaves(mapStateToAgencyParams({
        ...INITIAL_STATE, mesRef, anoRef: 2026, licencaDias, incluirAbonoLicenca: false, baseLicenca: 'auto',
        periodo: 0, cargo: 'tecnico', padrao: 'C13', funcao: 'cj1', aqTituloPerc: 0, aqTreinoPerc: 0,
    }, 'cjf', agencyConfig))).historical;
    assert.equal(await simulate(4), 400); // (1000 + 1400 + 600) / 30 × 4, em CJ-1.
    await assert.rejects(simulate(5), /até 4 dias inteiros/);
    assert.equal(await simulate(5, 'JULHO'), 500); // Fora da vigência, o card avisa e o limite não se aplica.
    assert.equal(await simulate(5, 'MARÇO', cjf({ ...compensatoryLeave, maxDays: undefined })), 500); // JMU: sem limite cadastrado.
});
