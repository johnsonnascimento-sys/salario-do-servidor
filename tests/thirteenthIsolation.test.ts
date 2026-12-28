import assert from 'node:assert/strict';
import test from 'node:test';
import { calculateThirteenth } from '../src/services/agency/engine/modules/thirteenthCalculations';
import type { IAgencyCalculationParams } from '../src/services/agency/types';
import type { CourtConfig } from '../src/types';
import { INITIAL_STATE } from '../src/types';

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
        specificGratificationRate: 0,
        vrRateOnCj1: 0,
        monthDayDivisor: 30,
        overtimeMonthHours: 200,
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
    agencyConfig: mockConfig,
    ...overrides
});

test('modos explícitos separam saldo automático e valor manual por componente', async () => {
    const result = await calculateThirteenth(createBaseParams({ manualAdiant13: true,
        adiant13Venc: 3000, adiant13FC: 400, segunda13Venc: 9999, segunda13FC: 333,
        segunda13ModoVenc: 'automatico', segunda13ModoFC: 'manual' }));
    assert.equal(result.segunda13Venc, 6000);
    assert.equal(result.segunda13FC, 333);
    assert.equal(result.primeiraParcelaDesconto, 3400);
    assert.equal(result.pss13, 900);
});

for (const value of [0, 0.5, 1]) {
    test(`valor manual ${value} não é reinterpretado como automático e retém tributos sobre seu adiantamento`, async () => {
        const result = await calculateThirteenth(createBaseParams({ manualAdiant13: true,
            adiant13Venc: 3000, adiant13FC: 0, segunda13Venc: value, segunda13FC: 99,
            segunda13ModoVenc: 'manual', segunda13ModoFC: 'excluir' }));
        assert.equal(result.segunda13Venc, value);
        assert.equal(result.segunda13FC, 0);
        assert.equal(result.primeiraParcelaDesconto, 3000);
        assert.equal(result.pss13, Math.round((3000 + value) * 0.1 * 100) / 100);
        assert.ok(result.ir13 > 0);
    });
}

test('excluir ignora valor residual da segunda ao resolver o adiantamento automático', async () => {
    const result = await calculateThirteenth(createBaseParams({ tipoCalculo: 'comum', manualAdiant13: false,
        adiant13Venc: 0, adiant13FC: 0, segunda13Venc: 999, segunda13FC: 222,
        segunda13ModoVenc: 'excluir', segunda13ModoFC: 'excluir' }));
    assert.equal(result.gratNatalinaTotal, 0);
    assert.equal(result.adiant13Venc, 0);
    assert.equal(result.adiant13FC, 0);
    assert.equal(result.pss13, 0);
});

test('Novembro mantém inclusão automática e FC ausente ou excluída não gera valor residual', async () => {
    const nov = await calculateThirteenth(createBaseParams({ tipoCalculo: 'nov', manualAdiant13: true,
        adiant13Venc: 3000, adiant13FC: 400, segunda13Venc: 0, segunda13FC: 0,
        segunda13ModoVenc: 'excluir', segunda13ModoFC: 'excluir' }));
    assert.equal(nov.segunda13Venc, 6000);
    assert.equal(nov.segunda13FC, 600);
    for (const override of [{ funcao: '0' }, { decimoIncideFuncao: false }]) {
        const result = await calculateThirteenth(createBaseParams({ ...override, manualAdiant13: true,
            adiant13FC: 400, segunda13FC: 777, segunda13ModoFC: 'manual' }));
        assert.equal(result.segunda13FC, 0);
        assert.equal(result.adiant13FC, 0);
    }
});

test('modos explícitos funcionam com adiantamento automático e rejeitam valores manuais inválidos', async () => {
    const params = createBaseParams({ manualAdiant13: false, adiant13Venc: 0, adiant13FC: 0,
        segunda13ModoVenc: 'manual', segunda13Venc: 1, segunda13ModoFC: 'automatico', segunda13FC: 0 });
    const result = await calculateThirteenth(params);
    assert.equal(result.adiant13Venc, 4500);
    assert.equal(result.segunda13Venc, 1);
    assert.equal(result.adiant13FC, 500);
    assert.equal(result.segunda13FC, 500);
    for (const value of [-1, NaN, Infinity]) {
        await assert.rejects(() => calculateThirteenth({ ...params, segunda13Venc: value }), /valor bruto válido/);
    }
});

test('Achado 1: Somente 1ª e 2ª parcelas do vencimento selecionadas', async () => {
    // Vencimento = 6000 + GAJ (3000) = 9000. Metade = 4500.
    // FC = 1000. Metade = 500.
    // Seleciona APENAS primeira e segunda parcelas do vencimento (FC desmarcada).
    const params = createBaseParams({
        adiant13Venc: 1,
        segunda13Venc: 1,
        adiant13FC: 0,
        segunda13FC: 0,
        manualAdiant13: false
    });

    const result = await calculateThirteenth(params);

    // Abatimento da 1ª parcela deve ser exatamente 4500 (metade vencimento), e NUNCA 5000 (que incluiria FC)
    assert.equal(result.primeiraParcelaDesconto, 4500, 'Abatimento da 1ª parcela não deve conter FC');
    // Adiantamento do vencimento recomposto para 4500, FC deve ser 0
    assert.equal(result.adiant13Venc, 4500);
    assert.equal(result.segunda13Venc, 4500);
    assert.equal(result.adiant13FC, 0);
    assert.equal(result.segunda13FC, 0);
    // Gratificação natalina total de crédito = 4500 + 4500 = 9000
    assert.equal(result.gratNatalinaTotal, 9000);
    // PSS incide sobre vencimento integral (9000 * 10% = 900)
    assert.equal(result.pss13, 900);
});

test('Achado 1: Somente 1ª e 2ª parcelas da FC/CJ selecionadas', async () => {
    // Vencimento = 9000. FC = 1000.
    // Seleciona APENAS primeira e segunda parcelas da FC (Vencimento desmarcado).
    const params = createBaseParams({
        adiant13Venc: 0,
        segunda13Venc: 0,
        adiant13FC: 1,
        segunda13FC: 1,
        manualAdiant13: false
    });

    const result = await calculateThirteenth(params);

    // Abatimento da 1ª parcela deve ser exatamente 500 (metade FC), e NUNCA 5000 (que incluiria vencimento)
    assert.equal(result.primeiraParcelaDesconto, 500, 'Abatimento da 1ª parcela não deve conter vencimento');
    // FC recomposta para 500 + 500 = 1000, vencimento deve ser 0
    assert.equal(result.adiant13Venc, 0);
    assert.equal(result.segunda13Venc, 0);
    assert.equal(result.adiant13FC, 500);
    assert.equal(result.segunda13FC, 500);
    // Gratificação natalina total de crédito = 500 + 500 = 1000
    assert.equal(result.gratNatalinaTotal, 1000);
    // Regra 4.3.1: NÃO cobrar PSS sobre FC/CJ no 13º. Como vencimento não foi selecionado, PSS deve ser 0
    assert.equal(result.pss13, 0, 'PSS deve ser zero quando apenas FC for selecionada');
});

test('Ambos componentes selecionados (Vencimento + FC)', async () => {
    const params = createBaseParams({
        adiant13Venc: 1,
        segunda13Venc: 1,
        adiant13FC: 1,
        segunda13FC: 1,
        manualAdiant13: false
    });

    const result = await calculateThirteenth(params);

    // Abatimento = 4500 + 500 = 5000
    assert.equal(result.primeiraParcelaDesconto, 5000);
    assert.equal(result.gratNatalinaTotal, 10000);
    // PSS incide sobre 9000 (exclui FC de 1000) -> 900
    assert.equal(result.pss13, 900);
});

test('Modo manual: isolamento estrito sem recomposição indevida', async () => {
    const params = createBaseParams({
        adiant13Venc: 4000,
        segunda13Venc: 4000,
        adiant13FC: 0,
        segunda13FC: 0,
        manualAdiant13: true
    });

    const result = await calculateThirteenth(params);

    assert.equal(result.primeiraParcelaDesconto, 4000);
    assert.equal(result.gratNatalinaTotal, 8000);
    assert.equal(result.adiant13FC, 0);
    assert.equal(result.segunda13FC, 0);
});

test('Modo manual com adiantamento customizado: apura saldo automático da 2ª parcela em novembro', async () => {
    // Vencimento = 9000 (base integral). FC = 1000 (base integral).
    // Servidor informa adiantamento recebido anteriormente: 3500 para vencimento e 400 para FC.
    // Em novembro, segunda13Venc e segunda13FC não recebem valor explícito (> 1).
    const params = createBaseParams({
        tipoCalculo: 'nov',
        adiant13Venc: 3500,
        adiant13FC: 400,
        segunda13Venc: 0,
        segunda13FC: 0,
        manualAdiant13: true
    });

    const result = await calculateThirteenth(params);

    // 2ª parcela deve ser exatamente o saldo complementar para fechar 100% da base:
    // Saldo vencimento: 9000 - 3500 = 5500
    // Saldo FC: 1000 - 400 = 600
    assert.equal(result.adiant13Venc, 3500);
    assert.equal(result.segunda13Venc, 5500);
    assert.equal(result.adiant13FC, 400);
    assert.equal(result.segunda13FC, 600);

    // Abatimento da 1ª parcela deve ser exatamente o valor do adiantamento informado
    assert.equal(result.primeiraParcelaDesconto, 3900); // 3500 + 400
    // Gratificação natalina total de proventos = 3500 + 5500 + 400 + 600 = 10000
    assert.equal(result.gratNatalinaTotal, 10000);
    // PSS incide sobre 9000 integral (3500 + 5500) -> 900
    assert.equal(result.pss13, 900);
});

test('Composição dinâmica da base do 13º (estilo GAACTA): inclusão de rubrica manual e exclusão de função', async () => {
    // Vencimento = 9000. FC = 1000.
    // Rubrica manual de crédito de 500 incluída na base do 13º.
    // FC/CJ desmarcada da composição do 13º.
    const params = createBaseParams({
        tipoCalculo: 'nov',
        decimoIncideFuncao: false, // FC não integra o 13º
        decimoRubricasInclusas: { 'rub-1': true },
        rubricasExtras: [{ id: 'rub-1', tipo: 'C', descricao: 'Vantagem Extra', valor: 500 } as any],
        manualAdiant13: false
    });

    const result = await calculateThirteenth(params);

    // Base do cargo: 9000 (venc + gaj) + 500 (rubrica manual) = 9500
    // Metade da 1ª parcela = 4750. Metade da 2ª parcela = 4750.
    // FC deve ser 0 pois foi desmarcada da composição
    assert.equal(result.adiant13FC, 0);
    assert.equal(result.segunda13FC, 0);
    assert.equal(result.adiant13Venc, 4750);
    assert.equal(result.segunda13Venc, 4750);
    assert.equal(result.gratNatalinaTotal, 9500);
    assert.equal(result.primeiraParcelaDesconto, 4750);
});

test('13º Salário: abono de permanência fica selecionado por padrão e incide quando o abono é ativado', async () => {
    assert.equal(INITIAL_STATE.decimoIncideAbono, true, 'decimoIncideAbono deve ser true por padrão no INITIAL_STATE');

    // Vencimento = 9000 (6000 + 3000), FC = 1000. Abono = 800.
    const paramsComAbono = createBaseParams({
        tipoCalculo: 'nov',
        recebeAbono: true,
        abonoPermanencia: 800,
        manualAdiant13: false
        // decimoIncideAbono omitido para testar valor padrão (true)
    });

    const resComAbono = await calculateThirteenth(paramsComAbono);
    // Base remuneratória com abono no 13º: 9000 (cargo) + 800 (abono mensal na composição) = 9800. FC = 1000.
    // Metade cargo: 9800 / 2 = 4900.
    // Metade FC: 1000 / 2 = 500.
    // Créditos brutos: (4900 + 4900) + (500 + 500) = 10800.
    // Abono do 13º (devolução do PSS sobre 9800 com alíquota 10% do mock): 980.
    // Total gratificação natalina de crédito: 10800 + 980 = 11780.
    assert.equal(resComAbono.adiant13Venc, 4900);
    assert.equal(resComAbono.segunda13Venc, 4900);
    assert.equal(resComAbono.abono13, 980);
    assert.equal(resComAbono.gratNatalinaTotal, 11780);

    // Agora desmarcando explicitamente o abono na composição do 13º
    const paramsSemAbono = createBaseParams({
        ...paramsComAbono,
        decimoIncideAbono: false
    });

    const resSemAbono = await calculateThirteenth(paramsSemAbono);
    // Base remuneratória sem abono na composição do 13º: 9000 (cargo). FC = 1000.
    // Metade cargo: 9000 / 2 = 4500.
    // Metade FC: 1000 / 2 = 500.
    // Créditos brutos: 9000 + 1000 = 10000.
    // Abono do 13º (devolução do PSS sobre 9000 com alíquota 10% do mock): 900.
    // Total gratificação natalina de crédito: 10000 + 900 = 10900.
    assert.equal(resSemAbono.adiant13Venc, 4500);
    assert.equal(resSemAbono.segunda13Venc, 4500);
    assert.equal(resSemAbono.abono13, 900);
    assert.equal(resSemAbono.gratNatalinaTotal, 10900);
});

test('13º Salário: servidor efetivo aplica tabela progressiva e redutor da Lei 15.270/2025', async () => {
    const ir2026Brackets = [
        { min: 0, max: 2428.8, rate: 0, deduction: 0 },
        { min: 2428.81, max: 2826.65, rate: 0.075, deduction: 182.16 },
        { min: 2826.66, max: 3751.05, rate: 0.15, deduction: 394.16 },
        { min: 3751.06, max: 4664.68, rate: 0.225, deduction: 675.49 },
        { min: 4664.69, max: Infinity, rate: 0.275, deduction: 908.73 },
    ];
    const config2026: CourtConfig = {
        ...mockConfig,
        bases: { salario: { tecnico: { A1: 4000 } }, funcoes: { '0': 0 } },
        payrollRules: { ...mockConfig.payrollRules!, gajRate: 0.5 }, // 4000 + 2000 = 6000 bruto
        historico_ir: { '2026_jan': 908.73 },
        historico_ir_brackets: { '2026_jan': ir2026Brackets },
        historico_ir_metadata: {
            '2026_jan': {
                validFrom: '2026-01-01',
                reference: 'Tabela RFB 2026',
                payroll: {
                    simplifiedDeduction: 607.2,
                    reductionApplicable: true,
                    reduction: {
                        status: 'verified',
                        mode: 'total',
                        exemptIncome: 5000,
                        partialIncome: 7350,
                        maxReduction: 312.89,
                        intercept: 978.62,
                        slope: 0.133145,
                        reference: 'Lei nº 15.270/2025, art. 3º-A',
                    },
                },
                rra: { reductionApplicable: true, deductDependents: false, deductComplementaryPension: false },
            },
        },
    };
    const result = await calculateThirteenth(createBaseParams({
        agencyConfig: config2026,
        cargo: 'tecnico',
        padrao: 'A1',
        funcao: '0',
        tabelaIR: '2026_jan',
        tipoCalculo: 'nov',
        manualAdiant13: false,
    }));
    // Bruto 13º = 6000, PSS (10% sem teto no regime antigo) = 600, baseIR = 5400 -> antes redutor = 576.27; redutor = 978.62 - 0.133145*6000 = 179.75 -> 396.52
    assert.equal(result.pss13, 600);
    assert.equal(result.ir13, 396.52);
});

