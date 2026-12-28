import assert from 'node:assert/strict';
import test from 'node:test';
import { calculateBase, calculateBaseComponents } from '../src/services/agency/engine/modules/baseCalculations';
import type { IAgencyCalculationParams } from '../src/services/agency/types';
import type { CourtConfig } from '../src/types';
import { INITIAL_STATE } from '../src/types';
import { getGratificationSelectionPatch } from '../src/utils/gratificationSelection';
import { applyCalculatorPatch } from '../src/utils/calculatorState';
import { AgencyCalculationEngine } from '../src/services/agency/engine/AgencyCalculationEngine';
import { mapStateToAgencyParams } from '../src/services/agency/adapters/stateToParams';
import { calculateMonthlyPensionContext } from '../src/services/agency/engine/modules/pensionContext';
import { calculateOvertime } from '../src/services/agency/engine/modules/overtimeCalculations';
import { calculateSubstitution } from '../src/services/agency/engine/modules/substitutionCalculations';

const mockConfig: CourtConfig = {
    bases: {
        salario: {
            analista: { A1: 6000 }
        },
        funcoes: {
            fc1: 1000
        }
    },
    historico_pss: {
        teste: {
            teto_rgps: 5000,
            faixas: [{ min: 0, max: 100000, rate: 0.1 }]
        }
    },
    historico_ir: {
        teste: 0
    }, historico_ir_brackets: { teste: [{ min: 0, max: Infinity, rate: 0.1, deduction: 0 }] },
    payrollRules: {
        gajRate: 0.5, // 6000 + 3000 = 9000 total vencimento
        specificGratificationRate: 0.35, // Lei 11.416/06: 35%
        vrRateOnCj1: 0,
        monthDayDivisor: 30,
        overtimeMonthHours: 200, overtimeMultipliers: { he50: 1.5, he100: 2 },
        transportWorkdays: 22,
        transportDiscountRate: 0.06,
        irrfTopRate: 0.1
    },
    careerCatalog: {
        noFunctionCode: '0',
        noFunctionLabel: 'Sem função',
        cargoLabels: {}
    }
};

test('Troca GAE/GAS aplica padrão configurado e permite ajuste manual até a próxima troca', () => {
    const config: CourtConfig = { ...mockConfig, payrollRules: {
        ...mockConfig.payrollRules!, specificGratificationPssDefaults: { gae: true, gas: false },
    } };
    const gae = applyCalculatorPatch(INITIAL_STATE, getGratificationSelectionPatch('gae', config));
    assert.equal(gae.incidirPSSGrat, true);
    const gas = applyCalculatorPatch(gae, getGratificationSelectionPatch('gas', config));
    assert.equal(gas.incidirPSSGrat, false);
    const manual = applyCalculatorPatch(gas, { incidirPSSGrat: true });
    assert.equal(manual.incidirPSSGrat, true);
    assert.equal(applyCalculatorPatch(manual, { gratOutrasParcelas: 100 }).incidirPSSGrat, true);
    assert.equal(applyCalculatorPatch(manual, getGratificationSelectionPatch('gas', config)).incidirPSSGrat, false);
    assert.equal(applyCalculatorPatch(gas, getGratificationSelectionPatch('gae', config)).incidirPSSGrat, true);
});

test('Sem padrão cadastrado ou ao selecionar nenhuma, preserva a incidência informada', () => {
    assert.deepEqual(getGratificationSelectionPatch('gas', mockConfig), { gratEspecificaTipo: 'gas' });
    assert.deepEqual(getGratificationSelectionPatch('gae'), { gratEspecificaTipo: 'gae' });
    assert.deepEqual(getGratificationSelectionPatch('0', mockConfig), { gratEspecificaTipo: '0' });
});

const createBaseParams = (overrides: Partial<IAgencyCalculationParams> = {}): IAgencyCalculationParams => ({
    periodo: 0,
    cargo: 'analista',
    padrao: 'A1',
    funcao: 'fc1',
    tabelaPSS: 'teste',
    tabelaIR: 'teste',
    regimePrev: 'antigo',
    funprespParticipacao: 'nao',
    funprespAliq: 0,
    funprespFacul: 0,
    aqTituloPerc: 0,
    aqTreinoPerc: 0,
    aqTituloVR: 0,
    aqTreinoVR: 0,
    dependents: 0,
    recebeAbono: false,
    gratEspecificaTipo: 'gae',
    gratEspecificaValor: 0,
    vpni_lei: 0,
    vpni_decisao: 0,
    ats: 0,
    agencyConfig: mockConfig,
    ...overrides
});

test('Gratificação Específica (GAE / GAS): valores padrão em INITIAL_STATE', () => {
    // Vencimento básico selecionado por padrão (Lei 11.416/06, arts. 16 e 17)
    assert.equal(INITIAL_STATE.gratIncideVencimento, true);

    // Demais créditos desmarcados por padrão
    assert.equal(INITIAL_STATE.gratIncideGAJ, false);
    assert.equal(INITIAL_STATE.gratIncideFuncao, false);
    assert.equal(INITIAL_STATE.gratIncideAQTitulo, false);
    assert.equal(INITIAL_STATE.gratIncideAQTreino, false);
    assert.equal(INITIAL_STATE.gratIncideATS, false);
    assert.equal(INITIAL_STATE.gratIncideVPNI, false);
    assert.equal(INITIAL_STATE.gratIncideAbono, false);
    assert.equal(INITIAL_STATE.gratOutrasParcelas, 0);
    assert.deepEqual(INITIAL_STATE.gratRubricasInclusas, {});
});

test('GAE (Lei 11.416/06, art. 16): cálculo padrão sobre vencimento básico (35%)', async () => {
    // Vencimento básico = 6000. 35% de 6000 = 2100.
    const params = createBaseParams({
        gratEspecificaTipo: 'gae'
    });

    const components = await calculateBaseComponents(params);
    assert.equal(components.gratEspecifica, 2100);
});

test('GAS (Lei 11.416/06, art. 17): cálculo padrão sobre vencimento básico (35%)', async () => {
    // Vencimento básico = 6000. 35% de 6000 = 2100.
    const params = createBaseParams({
        gratEspecificaTipo: 'gas'
    });

    const components = await calculateBaseComponents(params);
    assert.equal(components.gratEspecifica, 2100);
});

test('GAE/GAS: desmarcar vencimento básico resulta em base zerada', async () => {
    const params = createBaseParams({
        gratEspecificaTipo: 'gae',
        gratIncideVencimento: false
    });

    const components = await calculateBaseComponents(params);
    assert.equal(components.gratEspecifica, 0);
});

test('GAE/GAS: inclusão de GAJ e FC por determinação do usuário', async () => {
    // Vencimento (6000) + GAJ (3000) = 9000. 35% de 9000 = 3150.
    const paramsComGaj = createBaseParams({
        gratEspecificaTipo: 'gae',
        gratIncideGAJ: true
    });
    const compGaj = await calculateBaseComponents(paramsComGaj);
    assert.equal(compGaj.gratEspecifica, 3150);

    // Vencimento (6000) + FC1 (1000) = 7000. 35% de 7000 = 2450.
    const paramsComFC = createBaseParams({
        gratEspecificaTipo: 'gae',
        gratIncideFuncao: true
    });
    const compFC = await calculateBaseComponents(paramsComFC);
    assert.equal(compFC.gratEspecifica, 2450);
});

test('GAE/GAS: inclusão de VPNI, Rubricas Manuais e Outras Parcelas', async () => {
    const params = createBaseParams({
        gratEspecificaTipo: 'gae',
        vpni_lei: 400,
        gratIncideVPNI: true,
        rubricasExtras: [
            { id: 'rub-extra-1', descricao: 'Decisão Judicial GAE', valor: 600, tipo: 'C' }
        ],
        gratRubricasInclusas: {
            'rub-extra-1': true
        },
        gratOutrasParcelas: 200
    });

    // Base = 6000 (venc) + 400 (vpni) + 600 (rubrica manual) + 200 (outras) = 7200.
    // 35% de 7200 = 2520.
    const components = await calculateBaseComponents(params);
    assert.equal(components.gratEspecifica, 2520);
});

test('GAE/GAS: Abono de Permanência não incide por padrão, mas pode ser selecionado', async () => {
    // Abono ativo mas gratIncideAbono omitido (false por padrão)
    const paramsPadrao = createBaseParams({
        gratEspecificaTipo: 'gae',
        recebeAbono: true,
        abonoPermanencia: 800
    });
    const compPadrao = await calculateBaseComponents(paramsPadrao);
    // Deve incidir apenas sobre o vencimento (2100)
    assert.equal(compPadrao.gratEspecifica, 2100);

    // Agora ativando explicitamente a incidência do abono
    const paramsComAbono = createBaseParams({
        ...paramsPadrao,
        gratIncideAbono: true
    });
    const compComAbono = await calculateBaseComponents(paramsComAbono);
    // Base = 6000 + 800 = 6800. 35% de 6800 = 2380.
    assert.equal(compComAbono.gratEspecifica, 2380);
});

test('GAE/GAS: quando tipo for "0" (nenhuma), gratificação é zerada', async () => {
    const params = createBaseParams({
        gratEspecificaTipo: '0',
        gratIncideVencimento: true,
        gratIncideGAJ: true
    });
    const components = await calculateBaseComponents(params);
    assert.equal(components.gratEspecifica, 0);
});

const integrationConfig: CourtConfig = {
    ...mockConfig,
    orgSlug: 'jmu',
    nightShift: { enabled: true, rate: .25, reducedHourMinutes: 52.5,
        blockForCommissioned: false, applyToOvertime: true },
    previdenciaComplementar: {
        enabled: true, scope: 'patrocinado', baseRule: 'excedente_teto_rgps', includeThirteenth: true,
        sponsoredRate: { min: .065, max: .085, step: .005, defaultRpc: .085 },
        facultativeRate: { minIfPositive: .025, default: 0 },
        linkedRate: { min: .065, max: .22, step: .005 }, minimumUrpUnits: 10,
        incidenceRules: { fc: true, gas: true, gae: true, aqTreino: true },
    },
};
const integrationParams = (type: 'gae' | 'gas') => mapStateToAgencyParams({
    ...INITIAL_STATE, anoRef: 2026, mesRef: 'NOVEMBRO',
    cargo: 'analista', padrao: 'A1', funcao: '0', regimePrev: 'antigo',
    tabelaPSS: 'teste', tabelaIR: 'teste', gratEspecificaTipo: type, incidirPSSGrat: true,
    overtimeEntries: [{ id: 'he', qtd50: 10, qtd100: 0, divisor: 200, isEA: false, excluirIR: false }],
    nightShiftEntries: [{ id: 'noturno', horasRelogio: 20, horasJaConvertidas: true, divisor: 200, isEA: false, excluirIR: false }],
}, 'jmu', integrationConfig);

for (const type of ['gae', 'gas'] as const) {
    test(type.toUpperCase() + ': mesma composição no bruto, RPPS, IR mensal, HE e adicional noturno', async () => {
        const engine = new AgencyCalculationEngine();
        const defaults = integrationParams(type);
        for (const [patch, expected] of [
            [{}, { gratification: 2100, base: 11100, gross: 12210, pss: 1110, ir: 1110, overtime: 832.50, night: 277.50 }],
            [{ gratIncideGAJ: true }, { gratification: 3150, base: 12150, gross: 13365, pss: 1215, ir: 1215, overtime: 911.25, night: 303.75 }],
            [{ gratIncideVencimento: false }, { gratification: 0, base: 9000, gross: 9900, pss: 900, ir: 900, overtime: 675, night: 225 }],
        ] as const) {
            const result = await engine.calculateTotal({ ...defaults, ...patch });
            const b = result.breakdown;
            assert.deepEqual({
                gratification: b.gratEspecifica, base: b.baseRpps,
                gross: result.netSalary + result.totalDeductions, pss: b.pss, ir: b.irrf,
                overtime: b.heTotal, night: b.adicionalNoturnoTotal,
            }, expected);
        }
    });

    test(type.toUpperCase() + ': opção Funpresp usa a composição sem depender da incidência no RPPS', async () => {
        const params: IAgencyCalculationParams = { ...integrationParams(type), gratIncideGAJ: true,
            incidirPSSGrat: false, regimePrev: 'rpc', funprespParticipacao: 'patrocinado', funprespAliq: .085,
            funprespIncluirGAE: type === 'gae', funprespIncluirGAS: type === 'gas' };
        const context = await calculateMonthlyPensionContext(params);
        assert.equal(context.baseRppsIntegral, 9000);
        assert.equal(context.base, 12150);
        assert.equal(context.componentes.gratificacao, 3150);
        const result = await new AgencyCalculationEngine().calculateTotal(params);
        assert.equal(result.breakdown.pss, 500);
        assert.equal(result.breakdown.funpresp, 607.75);

        const withoutComplementaryOption = await calculateMonthlyPensionContext({
            ...params, incidirPSSGrat: true, funprespIncluirGAE: false, funprespIncluirGAS: false,
        });
        assert.equal(withoutComplementaryOption.baseRppsIntegral, 12150);
        assert.equal(withoutComplementaryOption.base, 9000);
    });
}

test('HE por substituição mantém o limite da substituição e usa a GAS customizada no valor da hora', async () => {
    const params: IAgencyCalculationParams = { ...integrationParams('gas'),
        agencyConfig: { ...integrationConfig, bases: { ...integrationConfig.bases, funcoes: { fc2: 2500 } } },
        gratIncideGAJ: true,
        substitutionEntries: [{ id: 'subst', dias: { fc2: 3 }, isEA: false, excluirIR: false, pssIsEA: false }],
        overtimeEntries: [{ id: 'he', qtd50: 0, qtd100: 0, divisor: 200, isEA: false, excluirIR: false,
            usarSubstituicaoFuncao: true, horasPorFuncao: { fc2: { qtd50: 8, qtd100: 0 } } }],
    };
    const substitution = await calculateSubstitution(params);
    const overtime = await calculateOvertime(params);
    assert.equal(substitution.total, 40);
    assert.equal(substitution.entries[0].detalhamentoPorFuncao?.[0].elegivel, true);
    assert.equal(overtime.entries[0].detalhamentoPorFuncao?.[0].elegivel, true);
    assert.equal(overtime.heTotal, 879);
});

