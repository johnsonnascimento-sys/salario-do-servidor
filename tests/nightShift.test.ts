import assert from 'node:assert/strict';
import test from 'node:test';
import { calculateNightShift, convertToNightHours, isNightShiftBlockedByCommission } from '../src/services/agency/engine/modules/nightShiftCalculations';
import { calculateOvertime } from '../src/services/agency/engine/modules/overtimeCalculations';
import type { CourtConfig } from '../src/types';
import type { IAgencyCalculationParams } from '../src/services/agency/engine/types';

const makeCjfConfig = (overrides: Partial<CourtConfig> = {}): CourtConfig => ({
    orgSlug: 'cjf',
    orgName: 'Conselho da Justiça Federal',
    powerName: 'PJU',
    bases: {
        salario: {
            analista: { C13: 10000 },
            tecnico: { C13: 6000 }
        },
        funcoes: {
            fc1: 1000,
            fc5: 2500,
            cj2: 8000,
            '0': 0
        }
    },
    historico_pss: {},
    historico_ir: {},
    historico_ir_brackets: {},
    values: {},
    payrollRules: {
        gajRate: 1.4,
        specificGratificationRate: 0.35,
        vrRateOnCj1: 0.05,
        monthDayDivisor: 30,
        overtimeMonthHours: 200, overtimeMultipliers: { he50: 1.5, he100: 2 },
        transportWorkdays: 22,
        transportDiscountRate: 0.06,
        irrfTopRate: 0.275
    },
    careerCatalog: {
        noFunctionCode: '0',
        noFunctionLabel: 'Sem Função',
        cargoLabels: { analista: 'Analista Judiciário', tecnico: 'Técnico Judiciário' }
    },
    nightShift: {
        enabled: true,
        rate: 0.25,
        reducedHourMinutes: 52.5,
        blockForCommissioned: true,
        applyToOvertime: true,
        normReference: 'Resolução CJF nº 4/2008, arts. 51 e 52'
    },
    ...overrides
});

const makeBaseParams = (config: CourtConfig, overrides: Partial<IAgencyCalculationParams> = {}): IAgencyCalculationParams => ({
    orgSlug: config.orgSlug || 'cjf',
    agencyConfig: config,
    periodo: 0,
    cargo: 'analista',
    padrao: 'C13',
    funcao: '0',
    aqTituloPerc: 0,
    aqTreinoPerc: 0,
    aqTituloVR: 0,
    aqTreinoVR: 0,
    recebeAbono: false,
    gratEspecificaTipo: '0',
    gratEspecificaValor: 0,
    vpni_lei: 0,
    vpni_decisao: 0,
    ats: 0,
    dependents: 0,
    regimePrev: 'novo_antigo',
    tabelaPSS: '2026',
    pssSobreFC: false,
    incidirPSSGrat: false,
    funprespParticipacao: 'nao',
    funprespAliq: 0,
    funprespFacul: 0,
    auxAlimentacao: 0,
    auxPreEscolarQtd: 0,
    auxTransporteGasto: 0,
    tipoCalculo: 'comum',
    manualFerias: false,
    ferias1_3: 0,
    feriasAntecipadas: false,
    feriasDesc: 0,
    feriasDescManual: false,
    manualAdiant13: false,
    adiant13Venc: 0,
    adiant13FC: 0,
    segunda13Venc: 0,
    segunda13FC: 0,
    tabelaIR: '2025_maio',
    heQtd50: 0,
    heQtd100: 0,
    heIsEA: false,
    heExcluirIR: false,
    hePssIsEA: false,
    substDias: {},
    substIsEA: false,
    substPssIsEA: false,
    diariasQtd: 0,
    diariasEmbarque: 'nenhum',
    licencaDias: 0,
    overtimeEntries: [],
    nightShiftEntries: [],
    substitutionEntries: [],
    rubricasExtras: [],
    ...overrides
});

test('convertToNightHours aplica hora reduzida de 52m30s e considera fracoes (§ 1º)', () => {
    assert.equal(convertToNightHours(7, 52.5), 8);
    assert.equal(convertToNightHours(1.75, 52.5), 2);
    assert.equal(convertToNightHours(3.5, 52.5), 4);
    assert.equal(convertToNightHours(7, 52.5, true), 7);
    assert.equal(convertToNightHours(-5, 52.5), 0);
});

test('Adicional Noturno ordinario no CJF calcula +25% com hora ficta 52m30s sobre base/200', async () => {
    const config = makeCjfConfig();
    // Base = Vencimento (10.000) + GAJ 140% (14.000) = 24.000; Hora normal = 24.000 / 200 = 120,00
    // Adicional noturno unitario = 120 * 0.25 = 30,00
    // 7h relogio = 8h computadas => 8 * 30 = 240,00
    const params = makeBaseParams(config, {
        nightShiftEntries: [
            { id: 'not-1', horasRelogio: 7, isEA: false, excluirIR: false }
        ]
    });

    const result = await calculateNightShift(params);
    assert.equal(result.total, 240);
    assert.equal(result.entries.length, 1);
    assert.equal(result.entries[0].horasComputadas, 8);
    assert.equal(result.entries[0].valorHoraNormal, 120);
    assert.equal(result.entries[0].valorAdicionalHora, 30);
    assert.equal(result.entries[0].inelegivelPorFuncao, false);
});

test('Art. 52 sinaliza alerta para servidor com FC ou CJ sem travar calculo do Adicional Noturno ordinario', async () => {
    const config = makeCjfConfig();
    const params = makeBaseParams(config, {
        funcao: 'fc5',
        nightShiftEntries: [
            { id: 'not-fc', horasRelogio: 7, isEA: false, excluirIR: false }
        ]
    });

    assert.equal(isNightShiftBlockedByCommission(params, config, 2500), true);
    const result = await calculateNightShift(params);
    assert.equal(result.total, 240);
    assert.equal(result.entries[0].valorBruto, 240);
    assert.equal(result.entries[0].inelegivelPorFuncao, true);
});

test('Art. 51, § 2º: Hora Extra Noturna aplica +25% sobre HE 50% e 100% com hora reduzida', async () => {
    const config = makeCjfConfig();
    // Hora normal = 120,00
    // HE 50% diurna (2h) = 120 * 1.5 * 2 = 360,00
    // HE 50% noturna (7h relogio = 8h computadas) = 120 * 1.5 * 1.25 * 8 = 1.800,00
    // HE 100% noturna (3.5h relogio = 4h computadas) = 120 * 2.0 * 1.25 * 4 = 1.200,00
    // Total = 360 + 1800 + 1200 = 3.360,00
    const params = makeBaseParams(config, {
        overtimeEntries: [
            {
                id: 'he-not-1',
                qtd50: 2,
                qtd100: 0,
                incluirNoturno: true,
                qtd50Noturna: 7,
                qtd100Noturna: 3.5,
                isEA: false,
                excluirIR: false
            }
        ]
    });

    const result = await calculateOvertime(params);
    assert.equal(result.entries[0].heVal50, 360);
    assert.equal(result.entries[0].heVal50Noturna, 1800);
    assert.equal(result.entries[0].heVal100Noturna, 1200);
    assert.equal(result.entries[0].valorHora50Noturna, 225);
    assert.equal(result.entries[0].valorHora100Noturna, 300);
    assert.equal(result.entries[0].noturnoBloqueadoPorFuncao, false);
    assert.equal(result.heTotal, 3360);
});

test('Art. 52 em Horas Extras sinaliza alerta para FC/CJ sem travar calculo noturno nem diurno', async () => {
    const config = makeCjfConfig();
    // Base com FC5 (2.500): 10.000 + 14.000 + 2.500 = 26.500 => hora normal = 132,50
    // HE 50% diurna (2h) = 132.5 * 1.5 * 2 = 397,50
    // HE 50% noturna (7h relogio = 8h computadas) = 132.5 * 1.5 * 1.25 * 8 = 1.987,50
    // HE 100% noturna (3.5h relogio = 4h computadas) = 132.5 * 2.0 * 1.25 * 4 = 1.325,00
    // Total = 3.710,00
    const params = makeBaseParams(config, {
        funcao: 'fc5',
        overtimeEntries: [
            {
                id: 'he-not-fc',
                qtd50: 2,
                qtd100: 0,
                incluirNoturno: true,
                qtd50Noturna: 7,
                qtd100Noturna: 3.5,
                isEA: false,
                excluirIR: false
            }
        ]
    });

    const result = await calculateOvertime(params);
    assert.equal(result.entries[0].noturnoBloqueadoPorFuncao, true);
    assert.equal(result.entries[0].heVal50Noturna, 1987.5);
    assert.equal(result.entries[0].heVal100Noturna, 1325);
    assert.equal(result.entries[0].heVal50, 397.5);
    assert.equal(result.heTotal, 3710);
});

test('Isolamento por orgao: JMU sem adicional_noturno habilitado nao calcula adicional noturno', async () => {
    const jmuConfig = makeCjfConfig({
        orgSlug: 'jmu',
        orgName: 'Justiça Militar da União',
        nightShift: undefined
    });
    const params = makeBaseParams(jmuConfig, {
        nightShiftEntries: [{ id: 'not-jmu', horasRelogio: 7, isEA: false, excluirIR: false }]
    });

    const result = await calculateNightShift(params);
    assert.equal(result.total, 0);
    assert.equal(result.entries.length, 0);
});

test('Art. 52 em Horas Extras durante substituicao sinaliza alerta e calcula HE noturna e diurna pela funcao substituida', async () => {
    const config = makeCjfConfig();
    // Servidor sem funcao titular ('0') substituindo FC5 (2.500):
    // Base com FC5 = 10.000 + 14.000 + 2.500 = 26.500 => hora normal = 132,50
    // HE 50% diurna (2h) = 132,50 * 1.5 * 2 = 397,50
    // HE 50% noturna (7h relogio = 8h computadas) = 132,50 * 1.5 * 1.25 * 8 = 1.987,50
    // Total = 2.385,00
    const params = makeBaseParams(config, {
        funcao: '0',
        overtimeEntries: [
            {
                id: 'he-subst-not',
                qtd50: 0,
                qtd100: 0,
                usarSubstituicaoFuncao: true,
                horasPorFuncao: { fc5: { qtd50: 2, qtd100: 0, qtd50Noturna: 7, qtd100Noturna: 0 } },
                incluirNoturno: true,
                isEA: false,
                excluirIR: false
            }
        ]
    });

    const result = await calculateOvertime(params);
    assert.equal(result.entries[0].noturnoBloqueadoPorFuncao, true);
    assert.equal(result.entries[0].heVal50Noturna, 1987.5);
    assert.equal(result.entries[0].heVal100Noturna, 0);
    assert.equal(result.entries[0].heVal50, 397.5);
    assert.equal(result.entries[0].detalhamentoPorFuncao?.[0].heVal50, 397.5);
    assert.equal(result.entries[0].detalhamentoPorFuncao?.[0].heVal50Noturna, 1987.5);
    assert.equal(result.entries[0].detalhamentoPorFuncao?.[0].heTotal, 2385);
    assert.equal(result.heTotal, 2385);
});

const makeJmuConfig = (overrides: Partial<CourtConfig> = {}): CourtConfig => makeCjfConfig({
    orgSlug: 'jmu',
    orgName: 'Justiça Militar da União',
    payrollRules: {
        gajRate: 1.4,
        specificGratificationRate: 0.35,
        vrRateOnCj1: 0.05,
        monthDayDivisor: 30,
        overtimeMonthHours: 175, overtimeMultipliers: { he50: 1.5, he100: 2 },
        transportWorkdays: 22,
        transportDiscountRate: 0.06,
        irrfTopRate: 0.275
    },
    nightShift: {
        enabled: true,
        rate: 0.25,
        reducedHourMinutes: 52.5,
        blockForCommissioned: false,
        applyToOvertime: true,
        normReference: 'Ato Normativo STM nº 683/2023, art. 10 (red. Ato nº 737/2024)'
    },
    ...overrides
});

test('JMU: Adicional Noturno ordinario usa divisor padrao 175 e nao bloqueia titular de FC/CJ', async () => {
    const config = makeJmuConfig();
    // Base = 10.000 + 14.000 = 24.000 (FC5 nao entra no Adicional Noturno ordinario a menos que esteja em composicaoBase)
    // Hora normal = 24.000 / 175 = 137.142857...
    // Adicional unitario (25%) = 34.285714...; 7h relogio = 8h computadas => 274,29
    const params = makeBaseParams(config, {
        funcao: 'fc5',
        nightShiftEntries: [
            { id: 'not-jmu-fc', horasRelogio: 7, isEA: false, excluirIR: false }
        ]
    });

    assert.equal(isNightShiftBlockedByCommission(params, config, 2500), false);
    const result = await calculateNightShift(params);
    assert.equal(result.entries.length, 1);
    assert.equal(result.entries[0].inelegivelPorFuncao, false);
    assert.equal(result.entries[0].divisor, 175);
    assert.equal(result.entries[0].horasComputadas, 8);
    assert.equal(result.entries[0].valorBruto, Math.round((24000 / 175) * 0.25 * 8 * 100) / 100);
});

test('JMU: Hora Extra Noturna (modo comum e substituicao) nao sinaliza bloqueio para FC/CJ', async () => {
    const config = makeJmuConfig();

    const commonParams = makeBaseParams(config, {
        funcao: 'fc5',
        overtimeEntries: [
            {
                id: 'he-jmu-comum',
                qtd50: 1,
                qtd100: 0,
                incluirNoturno: true,
                qtd50Noturna: 7,
                qtd100Noturna: 0,
                isEA: false,
                excluirIR: false
            }
        ]
    });
    const commonResult = await calculateOvertime(commonParams);
    assert.equal(commonResult.entries[0].noturnoBloqueadoPorFuncao, false);
    // Base com FC5 = 26.500; divisor 175 => hora normal = 26.500 / 175
    const expectedHoraNormal = 26500 / 175;
    assert.equal(commonResult.entries[0].heVal50, Math.round(expectedHoraNormal * 1.5 * 100) / 100);
    assert.equal(commonResult.entries[0].heVal50Noturna, Math.round(expectedHoraNormal * 1.5 * 1.25 * 8 * 100) / 100);

    const substParams = makeBaseParams(config, {
        funcao: '0',
        overtimeEntries: [
            {
                id: 'he-jmu-subst',
                qtd50: 0,
                qtd100: 0,
                usarSubstituicaoFuncao: true,
                horasPorFuncao: { fc5: { qtd50: 1, qtd100: 0, qtd50Noturna: 7, qtd100Noturna: 0 } },
                incluirNoturno: true,
                isEA: false,
                excluirIR: false
            }
        ]
    });
    const substResult = await calculateOvertime(substParams);
    assert.equal(substResult.entries[0].noturnoBloqueadoPorFuncao, false);
    assert.equal(substResult.entries[0].heVal50Noturna, Math.round(expectedHoraNormal * 1.5 * 1.25 * 8 * 100) / 100);
});
