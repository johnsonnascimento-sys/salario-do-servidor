import test from 'node:test';
import assert from 'node:assert/strict';
import { acquiredLeaveDays, resolveCompensatoryLeaveRule, calculateCompensatoryLeave, calculateCompensatoryLeaves } from '../src/services/agency/engine/modules/leaveCalculations';

const rule = { id: 'lotacao_bage', label: 'Bagé', validFrom: '2025-01', acquisitionDays: 4,
    maxDaysPerMonth: 7, reference: 'Res. 366/2025', conversionStatus: 'confirmed' as const, conversionDivisor: 'payroll' as const, incidences: { ir: false, pss: false } };
const config: any = { compensatoryLeaveRules: { versions: [rule] } };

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

test('conversão exige residência e regra própria vigente', async () => {
    const params: any = { agencyConfig: config, licencaModalidade: rule.id, competencia: '2026-12', licencaDias: 14 };
    await assert.rejects(calculateCompensatoryLeave(params), /residência/);
    await assert.rejects(calculateCompensatoryLeave({ ...params, competencia: '2024-12' }), /regra vigente/);
    await assert.rejects(calculateCompensatoryLeave({ ...params, agencyConfig: { ...config, compensatoryLeaveRules: { versions: [{ ...rule, incidences: undefined }] } } }), /incidências/);
});

test('conversão de saldo acumulado considera base e complemento, preserva fração', async () => {
    const agencyConfig: any = { ...config, careerCatalog: { noFunctionCode: '0' },
        payrollRules: { gajRate: 1.4, monthDayDivisor: 30, vrRateOnCj1: 0.05 },
        bases: { salario: { tecnico: { C13: 1000 } }, funcoes: { fc1: 600 } } };
    const params: any = { agencyConfig, licencaModalidade: rule.id, competencia: '2026-12',
        licencaDias: 14.25, licencaResidenciaConfirmada: true, licencaComplementoBase: 300,
        periodo: 0, cargo: 'tecnico', padrao: 'C13', funcao: 'fc1', baseLicenca: 'auto',
        aqTituloPerc: 0, aqTreinoPerc: 0, incluirAbonoLicenca: false };
    assert.equal(await calculateCompensatoryLeave(params), 1567.5); // (1000 + 1400 + 600 + 300) / 30 * 14.25
    assert.equal(await calculateCompensatoryLeave({ ...params, licencaDias: 0 }), 0);
});


test('outubro/2025: duas licenças de 4 e 7 dias reproduzem a referência apresentada', async () => {
    const agencyConfig: any = { ...config, careerCatalog: { noFunctionCode: '0' },
        payrollRules: { gajRate: 1.4, monthDayDivisor: 30, vrRateOnCj1: 0.05 },
        bases: { salario: { analista: { C13: 9292.14 } }, funcoes: { cj3: 10029.94 } } };
    const result = await calculateCompensatoryLeaves({ agencyConfig, competencia: '2025-10',
        licencaDias: 4, incluirAbonoLicenca: false, baseLicenca: 'auto', periodo: 0, cargo: 'analista', padrao: 'C13',
        funcao: 'cj3', aqTituloPerc: 7.5, aqTreinoPerc: 0,
        licencaBage: { dias: 7, residenciaConfirmada: true, baseLicenca: 'auto', incluirAbono: false } } as any);
    assert.equal(result.historical, 4403.73);
    assert.equal(result.bage, 7706.53);
    assert.equal(result.total, 12110.26);
});
