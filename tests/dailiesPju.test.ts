import test from 'node:test';
import assert from 'node:assert/strict';
import {
    resolveRateKeyCandidates,
    resolveDailiesDailyRate,
    resolveAssistedAuthorityDailyRate,
    resolveDailiesEmbarkationAdditional,
    applyLdoCapToDailiesGross,
    resolveDailiesDiscountRules,
    summarizeDailiesPeriodMode,
    enumerateDaysInRange,
} from '../src/utils/dailiesRules';
import { calculateDailies } from '../src/services/agency/engine/modules/dailiesCalculations';
import { calculateBenefits } from '../src/services/agency/engine/modules/benefitsCalculations';
import { mapStateToAgencyParams } from '../src/services/agency/adapters/stateToParams';
import { mapEffectiveConfigToCourtConfig } from '../src/services/config/mapEffectiveConfig';
import { INITIAL_STATE, type CourtConfig, type DailiesConfig, type EffectiveConfig } from '../src/types';

test('JMU e CJF usam o auxílio-transporte após a cota-parte nas diárias e no retorno', async () => {
    for (const orgSlug of ['jmu', 'cjf']) {
        const config: CourtConfig = {
            orgSlug,
            bases: { salario: { tecnico: { A1: 5000.17 } }, funcoes: { 'FC-1': 1200, 'CJ-1': 5000 } },
            careerCatalog: { noFunctionCode: '0', noFunctionLabel: 'Sem função', cargoLabels: {} },
            payrollRules: {
                monthDayDivisor: 30, transportWorkdays: 22, transportDiscountRate: 0.06,
                gajRate: 1.4, specificGratificationRate: 0.35, vrRateOnCj1: 0.05,
                overtimeMonthHours: 200, overtimeMultipliers: { he50: 1.5, he100: 2 }, irrfTopRate: 0.275
            },
            dailies: {
                rates: { tecnico: 660.13 },
                discountRules: {
                    foodDivisor: 22, transportDivisor: 22, excludeWeekendsAndHolidays: true,
                    holidays: [], halfDailyOnBusinessReturnDay: true, halfDiscountOnBusinessReturnDay: true
                }
            }
        };
        const params = mapStateToAgencyParams({
            ...INITIAL_STATE, cargo: 'tecnico', padrao: 'A1', funcao: '0', auxTransporteGasto: 600,
            diariasQtd: 1, diariasModoDesconto: 'manual', diariasDiasDescontoTransporte: 1,
            diariasDescontarAlimentacao: false, diariasDescontarTransporte: true
        }, orgSlug, config);
        for (const funcao of ['0', 'FC-1', 'CJ-1']) {
            const benefit = await calculateBenefits({ ...params, funcao });
            assert.equal(benefit.auxTransporte, 600);
            assert.equal(benefit.auxTransporteDebito, 220.01);
        }

        const manual = await calculateDailies(params);
        assert.equal(manual.descTransp, 17.27);
        assert.equal(manual.descTranspRetorno, 0);
        assert.equal(manual.valor, 642.86);

        const period = {
            ...params, diariasModoDesconto: 'periodo' as const,
            diariasDataInicio: '2026-11-13', diariasDataFim: '2026-11-17', diariasFeriados: ['2026-11-16']
        };
        const byDate = await calculateDailies(period);
        assert.equal(byDate.diasDescontoTransp, 1.5);
        assert.equal(byDate.descTransp, 25.91);
        assert.equal(byDate.descTranspRetorno, 8.64);

        const withoutDiscount = await calculateDailies({ ...period, diariasDescontarTransporte: false });
        assert.equal(withoutDiscount.descTransp, 0);
        assert.equal(withoutDiscount.descTranspRetorno, 0);

        for (const auxTransporteGasto of [0, 100, 220.01]) {
            const input = { ...period, auxTransporteGasto };
            const benefit = await calculateBenefits(input);
            assert.equal(benefit.auxTransporte, 0);
            assert.equal(benefit.auxTransporteDebito, 0);
            const dailies = await calculateDailies(input);
            assert.equal(dailies.descTransp, 0);
            assert.equal(dailies.descTranspRetorno, 0);
        }
    }
});

test('resolveRateKeyCandidates resolve candidatos adequados para cargos efetivos, funções e magistratura', () => {
    // Analista puro
    const analista = resolveRateKeyCandidates('Analista Judiciário');
    assert.deepEqual(analista, ['analista', 'analista_judiciario']);

    // Técnico puro
    const tecnico = resolveRateKeyCandidates('Técnico Judiciário');
    assert.deepEqual(tecnico, ['tecnico', 'tecnico_judiciario']);

    // Magistrados
    const desembargador = resolveRateKeyCandidates('Desembargador Federal');
    assert.ok(desembargador.includes('desembargador') && desembargador.includes('juiz'));

    const juizTitular = resolveRateKeyCandidates('Juiz Federal');
    assert.ok(juizTitular.includes('juiz_titular') && juizTitular.includes('juiz'));

    const juizSubstituto = resolveRateKeyCandidates('Juiz Federal Substituto');
    assert.ok(juizSubstituto.includes('juiz_substituto') && juizSubstituto.includes('juiz'));

    // Analista com CJ-4
    const analistaCj4 = resolveRateKeyCandidates('Analista Judiciário', 'CJ-4');
    assert.equal(analistaCj4[0], 'cj4');
    assert.ok(analistaCj4.includes('cj'));
    assert.ok(analistaCj4.includes('analista'));

    // Técnico com CJ-1
    const tecnicoCj1 = resolveRateKeyCandidates('Técnico Judiciário', 'CJ-1');
    assert.equal(tecnicoCj1[0], 'cj1');
    assert.ok(tecnicoCj1.includes('cj'));
    assert.ok(tecnicoCj1.includes('tecnico'));
});

test('resolveDailiesDailyRate calcula diárias derivadas do Ministro do STF para CJF e STM', () => {
    const configPju: DailiesConfig = {
        rates: {},
        embarkationAdditional: { completo: 0, metade: 0 },
        derivedFromMinister: {
            enabled: true,
            ministerPerDiem: 1466.95,
            ratesPercentages: {
                desembargador: 0.95,
                juiz: 0.95,
                juiz_titular: 0.95,
                juiz_substituto: 0.90,
                cj4: 0.60,
                cj3: 0.60,
                cj2: 0.60,
                cj1: 0.60,
                cj: 0.60,
                analista: 0.55,
                tecnico: 0.45,
                auxiliar: 0.35,
            },
            embarkationPercentageFull: 0.40,
            embarkationPercentageHalf: 0.20,
            assistancePercentage: 0.80,
        },
        externalGloss: { hospedagem: 0.50, alimentacao: 0.25, transporte: 0.25 },
    };

    // Magistrados
    const rateJuiz = resolveDailiesDailyRate({
        dailiesConfig: configPju,
        cargo: 'Juiz Federal',
    });
    assert.equal(rateJuiz, 1393.60); // 1466.95 * 0.95

    const rateSubstituto = resolveDailiesDailyRate({
        dailiesConfig: configPju,
        cargo: 'Juiz Federal Substituto',
    });
    assert.equal(rateSubstituto, 1320.26); // 1466.95 * 0.90

    // CJ-4 em viagem regular (60% no STM/PJU)
    const rateCj4 = resolveDailiesDailyRate({
        dailiesConfig: configPju,
        cargo: 'Analista Judiciário',
        funcao: 'CJ-4',
    });
    assert.equal(rateCj4, 880.17); // 1466.95 * 0.60

    // Assessoramento escalonado: Ministro / Membro do CJF (80% de 100% STF)
    const rateAssessoramentoMinistro = resolveDailiesDailyRate({
        dailiesConfig: configPju,
        cargo: 'Analista Judiciário',
        funcao: 'CJ-4',
        assessoramentoMagistrado: true,
        autoridadeAssistida: 'ministro_cjf',
    });
    assert.equal(rateAssessoramentoMinistro, 1173.56); // 1466.95 * 0.80

    // Assessoramento escalonado: Desembargador Federal (80% de 95% STF = 80% de 1.393,60)
    const rateAssessoramentoDesembargador = resolveDailiesDailyRate({
        dailiesConfig: configPju,
        cargo: 'Técnico Judiciário',
        assessoramentoMagistrado: true,
        autoridadeAssistida: 'desembargador_trf',
    });
    assert.equal(rateAssessoramentoDesembargador, 1114.88); // 1393.60 * 0.80

    // Assessoramento escalonado na Justiça Federal (CJF): Juiz Federal (80% de 90.25% STF = 80% de 1.323,92)
    const configCjf: DailiesConfig = {
        ...configPju,
        derivedFromMinister: {
            ...configPju.derivedFromMinister!,
            ratesPercentages: {
                ...configPju.derivedFromMinister!.ratesPercentages!,
                desembargador: 0.95,
                juiz_titular: 0.9025,
                cj4: 0.55,
                analista: 0.55,
                tecnico: 0.45,
            }
        }
    };

    const rateAssessoramentoJuizCjf = resolveDailiesDailyRate({
        dailiesConfig: configCjf,
        cargo: 'Técnico Judiciário',
        assessoramentoMagistrado: true,
        autoridadeAssistida: 'juiz_federal',
    });
    assert.equal(rateAssessoramentoJuizCjf, 1059.14); // 1323.92 * 0.80

    // CJ-4 e Analista em viagem ordinária no CJF (55% = R$ 806,82)
    const rateCj4Cjf = resolveDailiesDailyRate({
        dailiesConfig: configCjf,
        cargo: 'Analista Judiciário',
        funcao: 'CJ-4',
    });
    assert.equal(rateCj4Cjf, 806.82); // 1466.95 * 0.55

    // Magistrado com flag de assessoramento (não altera seu valor, permanece autoridade 95%)
    const rateJuizAssessoramento = resolveDailiesDailyRate({
        dailiesConfig: configPju,
        cargo: 'Juiz Federal',
        assessoramentoMagistrado: true,
    });
    assert.equal(rateJuizAssessoramento, 1393.60);

    // CJ-1 (60%)
    const rateCj1 = resolveDailiesDailyRate({
        dailiesConfig: configPju,
        cargo: 'Técnico Judiciário',
        funcao: 'CJ-1',
    });
    assert.equal(rateCj1, 880.17); // 1466.95 * 0.60

    // Analista efetivo (55%)
    const rateAnalista = resolveDailiesDailyRate({
        dailiesConfig: configPju,
        cargo: 'Analista Judiciário',
    });
    assert.equal(rateAnalista, 806.82); // 1466.95 * 0.55

    // Técnico efetivo (45%)
    const rateTecnico = resolveDailiesDailyRate({
        dailiesConfig: configPju,
        cargo: 'Técnico Judiciário',
    });
    assert.equal(rateTecnico, 660.13); // 1466.95 * 0.45
});

test('resolveDailiesEmbarkationAdditional calcula adicional de deslocamento / embarque proporcional', () => {
    // JMU / STM (40% completo e 20% metade)
    const configJmu: DailiesConfig = {
        rates: {},
        embarkationAdditional: { completo: 0, metade: 0 },
        derivedFromMinister: {
            enabled: true,
            ministerPerDiem: 1466.95,
            ratesPercentages: { analista: 0.55 },
            embarkationPercentageFull: 0.40,
            embarkationPercentageHalf: 0.20,
        },
        externalGloss: { hospedagem: 0, alimentacao: 0, transporte: 0 },
    };

    assert.equal(resolveDailiesEmbarkationAdditional({ dailiesConfig: configJmu, embarkationType: 'completo' }), 586.78);
    assert.equal(resolveDailiesEmbarkationAdditional({ dailiesConfig: configJmu, embarkationType: 'metade' }), 293.39);
    assert.equal(resolveDailiesEmbarkationAdditional({ dailiesConfig: configJmu, embarkationType: 'nenhum' }), 0);

    // Justiça Federal / CJF (80% da diária de Analista = 44% completo e 22% metade - Art. 17 Res. CJF 340/2015)
    const configCjf: DailiesConfig = {
        rates: {},
        embarkationAdditional: { completo: 645.46, metade: 322.73 },
        derivedFromMinister: {
            enabled: true,
            ministerPerDiem: 1466.95,
            ratesPercentages: { analista: 0.55 },
            embarkationPercentageFull: 0.44,
            embarkationPercentageHalf: 0.22,
        },
        externalGloss: { hospedagem: 0, alimentacao: 0, transporte: 0 },
    };

    assert.equal(resolveDailiesEmbarkationAdditional({ dailiesConfig: configCjf, embarkationType: 'completo' }), 645.46);
    assert.equal(resolveDailiesEmbarkationAdditional({ dailiesConfig: configCjf, embarkationType: 'metade' }), 322.73);
    assert.equal(resolveDailiesEmbarkationAdditional({ dailiesConfig: configCjf, embarkationType: 'nenhum' }), 0);

    // Justiça Federal / CJF por trechos do Anexo (Resolução CJF Nº 340/2015, art. 19 / Anexo):
    // 4 trechos de 25% (Afastamento 1 e 2, Retorno 1 e 2)
    assert.equal(resolveDailiesEmbarkationAdditional({
        dailiesConfig: configCjf,
        embarkationType: 'nenhum',
        trechosTransporte: []
    }), 0);

    assert.equal(resolveDailiesEmbarkationAdditional({
        dailiesConfig: configCjf,
        embarkationType: 'metade',
        trechosTransporte: ['afastamento_origem'] // 1 trecho = 25% de 645.46
    }), 161.37);

    assert.equal(resolveDailiesEmbarkationAdditional({
        dailiesConfig: configCjf,
        embarkationType: 'metade',
        trechosTransporte: ['afastamento_origem', 'afastamento_destino'] // 2 trechos = 50% = metade
    }), 322.73);

    assert.equal(resolveDailiesEmbarkationAdditional({
        dailiesConfig: configCjf,
        embarkationType: 'metade',
        trechosTransporte: ['afastamento_origem', 'afastamento_destino', 'retorno_origem'] // 3 trechos = 75%
    }), 484.10);

    assert.equal(resolveDailiesEmbarkationAdditional({
        dailiesConfig: configCjf,
        embarkationType: 'completo',
        trechosTransporte: ['afastamento_origem', 'afastamento_destino', 'retorno_origem', 'retorno_destino'] // 4 trechos = 100% = completo
    }), 645.46);

    // Validar comportamento 100% dinâmico (não hardcoded) caso a diária do Ministro do STF seja alterada
    const configReajustada: DailiesConfig = {
        ...configCjf,
        derivedFromMinister: {
            ...configCjf.derivedFromMinister!,
            ministerPerDiem: 2000.00 // Reajuste hipotético
        }
    };
    // 2000 * 0.44 = 880.00
    assert.equal(resolveDailiesEmbarkationAdditional({ dailiesConfig: configReajustada, embarkationType: 'completo' }), 880.00);
    assert.equal(resolveDailiesEmbarkationAdditional({ dailiesConfig: configReajustada, embarkationType: 'metade' }), 440.00);
    assert.equal(resolveDailiesEmbarkationAdditional({
        dailiesConfig: configReajustada,
        embarkationType: 'metade',
        trechosTransporte: ['afastamento_origem'] // 1 trecho: 880 * 0.25 = 220.00
    }), 220.00);
    assert.equal(resolveDailiesEmbarkationAdditional({
        dailiesConfig: configReajustada,
        embarkationType: 'metade',
        trechosTransporte: ['afastamento_origem', 'afastamento_destino', 'retorno_origem'] // 3 trechos: 880 * 0.75 = 660.00
    }), 660.00);
});

test('applyLdoCapToDailiesGross aplica teto da LDO sem quebrar valores inferiores', () => {
    // Caso com corte: Diária alta de R$ 1.393,60 com teto LDO de R$ 1.153,37
    const resultCut = applyLdoCapToDailiesGross({
        dailiesQty: 2,
        dailiesRate: 1393.60,
        embarkationAdditional: 0,
        enabled: true,
        perDiemLimit: 1153.37,
    });
    assert.equal(resultCut.gross, 2787.20);
    assert.equal(resultCut.maxAllowed, 2306.74);
    assert.equal(resultCut.cut, 480.46);

    // Caso sem corte: Técnico com diária de R$ 660,13
    const resultNoCut = applyLdoCapToDailiesGross({
        dailiesQty: 1,
        dailiesRate: 660.13,
        embarkationAdditional: 0,
        enabled: true,
        perDiemLimit: 1153.37,
    });
    assert.equal(resultNoCut.gross, 660.13);
    assert.equal(resultNoCut.cut, 0);
});

test('mapEffectiveConfig mapeia corretamente metadados normativos e rótulo dinâmico de deslocamento', () => {
    const mockEffective: Partial<EffectiveConfig> = {
        org_slug: 'cjf',
        org_name: 'Conselho da Justiça Federal',
        power_name: 'PJU',
        dailies_rules: {
            embarkation_label: 'Adicional de transporte',
            embarkation_description: '80% sobre a diária básica de Analista Judiciário (art. 17 da Resolução CJF nº 340/2015), equivalente a 44% da diária de Ministro do STF.',
            normative_info: {
                general_rule_label: 'Resolução CNJ Nº 73/2009',
                branch_rule_label: 'Resolução CJF Nº 340/2015',
                notes: ['Nota 1', 'Nota 2'],
            },
            rates: { tecnico: 660.13 },
            embarkation_additional: { completo: 586.78, metade: 293.39 },
            external_gloss: { hospedagem: 0.5, alimentacao: 0.25, transporte: 0.25 },
        },
    };

    const courtConfig = mapEffectiveConfigToCourtConfig(mockEffective as EffectiveConfig);
    assert.ok(courtConfig.dailies);
    assert.equal(courtConfig.dailies.embarkationLabel, 'Adicional de transporte');
    assert.ok(courtConfig.dailies.embarkationDescription?.includes('80% sobre a diária básica de Analista'));
    assert.equal(courtConfig.dailies.normativeInfo?.generalRuleLabel, 'Resolução CNJ Nº 73/2009');
    assert.equal(courtConfig.dailies.normativeInfo?.branchRuleLabel, 'Resolução CJF Nº 340/2015');
    assert.deepEqual(courtConfig.dailies.normativeInfo?.notes, ['Nota 1', 'Nota 2']);
});

test('tabela nominal ativa do CJF substitui valores derivados e mantém os parâmetros de desconto', () => {
    const previous = {
        valid_from: '2023-09-21', valid_to: '2026-06-09', source: 'Tabela encerrada',
        rates: { tecnico: 660.13, analista: 806.82 },
        minister_per_diem: 1466.95, embarkation_additional: { completo: 645.46, metade: 322.73 },
        per_diem_limit: 1153.37, embarkation_description: 'Descrição anterior'
    };
    const active = {
        ...previous, valid_from: '2026-06-10', valid_to: null, source: 'Portaria CJF nº 315/2026',
        rates: { tecnico: 695.49, analista: 850.04, cj: 850.04, fc1: 695.49, juiz: 1394.84 },
        minister_per_diem: 1545.53, embarkation_additional: { completo: 680, metade: 340 }, per_diem_limit: 1165.27
    };
    const { dailies } = mapEffectiveConfigToCourtConfig({ org_slug: 'cjf', dailies_rules: {
        rates: previous.rates, embarkation_additional: previous.embarkation_additional,
        derived_from_minister: { enabled: true, minister_per_diem: 1466.95,
            rates_percentages: { tecnico: 0.45 }, assistance_percentage: 0.8, embarkation_percentage_full: 0.44 },
        tariff_versions: [previous, active],
        discount_rules: { transport_divisor: 22, return_day_half_discount_business_day: true }
    } } as EffectiveConfig);
    assert.equal(resolveDailiesDailyRate({ dailiesConfig: dailies, cargo: 'tecnico' }), 695.49);
    assert.equal(resolveDailiesDailyRate({ dailiesConfig: dailies, cargo: 'tecnico', funcao: 'CJ-4' }), 850.04);
    assert.equal(resolveDailiesDailyRate({ dailiesConfig: dailies, cargo: 'analista', funcao: 'FC-1' }), 850.04, 'a FC não reduz a diária do cargo');
    assert.equal(resolveDailiesDailyRate({ dailiesConfig: dailies, cargo: 'analista', funcao: 'FC-1', foraDaCarreira: true }), 695.49);
    assert.equal(resolveAssistedAuthorityDailyRate(dailies, 'ministro_cjf').serverRate, 1236.42);
    assert.equal(resolveDailiesEmbarkationAdditional({ dailiesConfig: dailies, embarkationType: 'completo' }), 680);
    assert.equal(dailies?.ldoCap?.perDiemLimit, 1165.27);
    assert.equal(dailies?.normativeInfo?.localRuleLabel, active.source);
    assert.equal(dailies?.discountRules?.transportDivisor, 22);
    assert.equal(dailies?.discountRules?.halfDiscountOnBusinessReturnDay, true);
});

test('summarizeDailiesPeriodMode aplica meia diária e meio desconto de benefício no dia de retorno útil', () => {
    const rules = resolveDailiesDiscountRules({
        rates: {},
        embarkationAdditional: { completo: 0, metade: 0 },
        discountRules: {
            foodDivisor: 22,
            transportDivisor: 22,
            excludeWeekendsAndHolidays: true,
            holidays: ['2026-09-07'],
            halfDailyOnBusinessReturnDay: true,
            halfDiscountOnBusinessReturnDay: true,
        },
        externalGloss: { hospedagem: 0, alimentacao: 0, transporte: 0 },
    }, 22);

    // 08/09/2026 (terça) a 10/09/2026 (quinta) = 3 dias úteis
    const summary = summarizeDailiesPeriodMode('2026-09-08', '2026-09-10', rules);
    assert.ok(summary);
    assert.equal(summary.totalDays, 3);
    assert.equal(summary.returnDateIsBusinessDay, true);
    assert.equal(summary.halfDailyApplied, true);
    assert.equal(summary.payableDays, 2.5);
    assert.equal(summary.discountDays, 2.5);
});

test('calculateDailies calcula com precisão para servidor da Justiça Federal (CJF com CJ-4 e corte de teto LDO)', async () => {
    const dailiesConfig: DailiesConfig = {
        rates: {},
        embarkationAdditional: { completo: 645.46, metade: 322.73 },
        embarkationLabel: 'Adicional de transporte',
        derivedFromMinister: {
            enabled: true,
            ministerPerDiem: 1466.95,
            ratesPercentages: {
                cj4: 0.55,
                analista: 0.55,
                tecnico: 0.45,
            },
            embarkationPercentageFull: 0.44,
            embarkationPercentageHalf: 0.22,
            assistancePercentage: 0.80,
        },
        externalGloss: { hospedagem: 0.50, alimentacao: 0.25, transporte: 0.25 },
        ldoCap: {
            enabled: true,
            perDiemLimit: 1153.37,
        },
        discountRules: {
            foodDivisor: 22,
            transportDivisor: 22,
            excludeWeekendsAndHolidays: true,
            holidays: [],
        },
    };

    const mockAgencyConfig = {
        dailies: dailiesConfig,
        payrollRules: {
            transportWorkdays: 22,
        },
    } as any;

    const result = await calculateDailies({
        cargo: 'Analista Judiciário',
        funcao: 'CJ-4',
        diariasAssessoramentoMagistrado: true,
        diariasAutoridadeAssistida: 'ministro_cjf',
        diariasQtd: 2,
        diariasEmbarque: 'completo',
        diariasModoDesconto: 'manual',
        diariasDiasDescontoAlimentacao: 2,
        diariasDiasDescontoTransporte: 0,
        diariasDescontarAlimentacao: true,
        diariasDescontarTransporte: false,
        auxAlimentacao: 1860.51,
        auxTransporteValor: 0,
        agencyConfig: mockAgencyConfig,
    } as any);

    // Diária unitária do CJ-4 em assessoramento a Ministro = 1466.95 * 0.8 = 1173.56
    // Bruto com adicional completo de deslocamento (645.46) = 2 * 1173.56 + 645.46 = 2992.58
    // Teto LDO: corte de R$ 40,38 na parcela de diárias (2347.12 -> 2306.74) + adicional de R$ 645,46
    assert.equal(result.bruto, 2992.58);
    assert.equal(result.corteLdo, 40.38);
    // Dedução alimentação: (1860.51 / 22) * 2 = 169.14
    assert.equal(result.descAlim, 169.14);
    // Líquido esperado: 2992.58 - 40.38 - 169.14 = 2783.06
    assert.equal(result.valor, 2783.06);
});

test('enumerateDaysInRange identifica dias úteis, finais de semana e formatações', () => {
    // 09/11/2026 (Segunda) até 15/11/2026 (Domingo) = 7 dias
    const days = enumerateDaysInRange('2026-11-09', '2026-11-15');
    assert.equal(days.length, 7);

    const weekdays = days.filter(d => !d.isWeekend);
    const weekends = days.filter(d => d.isWeekend);
    assert.equal(weekdays.length, 5);
    assert.equal(weekends.length, 2);

    assert.equal(days[0].isoDate, '2026-11-09');
    assert.equal(days[0].weekdayLabel, 'Seg');
    assert.equal(days[0].formattedDate, '09/11');
    assert.equal(days[0].isWeekend, false);

    assert.equal(days[5].isoDate, '2026-11-14');
    assert.equal(days[5].weekdayLabel, 'Sáb');
    assert.equal(days[5].isWeekend, true);
});

test('calculateDailies no modo período aplica feriados manuais informados pelo usuário', async () => {
    const dailiesConfig: DailiesConfig = {
        rates: { tecnico: 660.13 },
        embarkationAdditional: { completo: 0, metade: 0 },
        discountRules: {
            foodDivisor: 22,
            transportDivisor: 22,
            excludeWeekendsAndHolidays: true,
            holidays: [], // Sem feriado prévio na base
            halfDailyOnBusinessReturnDay: true,
            halfDiscountOnBusinessReturnDay: true,
        },
    };

    const mockAgencyConfig = {
        dailies: dailiesConfig,
        payrollRules: { transportWorkdays: 22 },
    } as any;

    // Viagem de 10/11/2026 (Terça) a 13/11/2026 (Sexta) = 4 dias
    // Sem marcar feriados: 4 dias úteis, retorno em dia útil -> 3.5 diárias pagas e 3.5 dias de desconto
    const resSemFeriado = await calculateDailies({
        cargo: 'Técnico Judiciário',
        diariasModoDesconto: 'periodo',
        diariasDataInicio: '2026-11-10',
        diariasDataFim: '2026-11-13',
        diariasFeriados: [],
        diariasEmbarque: 'nenhum',
        diariasDescontarAlimentacao: true,
        diariasDescontarTransporte: false,
        auxAlimentacao: 1860.51,
        auxTransporteValor: 0,
        agencyConfig: mockAgencyConfig,
    } as any);

    assert.equal(resSemFeriado.diasDescontoAlim, 3.5);

    // Agora marcando 11/11/2026 (Quarta) como feriado/ponto facultativo manual
    const resComFeriado = await calculateDailies({
        cargo: 'Técnico Judiciário',
        diariasModoDesconto: 'periodo',
        diariasDataInicio: '2026-11-10',
        diariasDataFim: '2026-11-13',
        diariasFeriados: ['2026-11-11'],
        diariasEmbarque: 'nenhum',
        diariasDescontarAlimentacao: true,
        diariasDescontarTransporte: false,
        auxAlimentacao: 1860.51,
        auxTransporteValor: 0,
        agencyConfig: mockAgencyConfig,
    } as any);

    // Diárias pagas permanecem 3.5 (recebe a diária completa do dia de feriado no meio da viagem)
    // Mas o desconto de auxílio-alimentação cai de 3.5 para 2.5 dias (não desconta auxílio em dia de feriado)!
    assert.equal(resComFeriado.diasDescontoAlim, 2.5);
    const expectedDesc = Math.round((1860.51 / 22) * 2.5 * 100) / 100;
    assert.equal(resComFeriado.descAlim, expectedDesc);
});

test('calculateDailies diferencia viagem regular de CJ-4 (60%) e viagem em assessoramento direto (80%)', async () => {
    const dailiesConfig: DailiesConfig = {
        rates: {},
        embarkationAdditional: { completo: 0, metade: 0 },
        derivedFromMinister: {
            enabled: true,
            ministerPerDiem: 1466.95,
            ratesPercentages: {
                cj4: 0.60,
                analista: 0.55,
                tecnico: 0.45,
            },
            assistancePercentage: 0.80,
            embarkationPercentageFull: 0.40,
        },
        externalGloss: { hospedagem: 0, alimentacao: 0, transporte: 0 },
        ldoCap: { enabled: true, perDiemLimit: 1153.37 },
        discountRules: { foodDivisor: 22, transportDivisor: 22, excludeWeekendsAndHolidays: true, holidays: [] },
    };

    const mockAgencyConfig = { dailies: dailiesConfig, payrollRules: { transportWorkdays: 22 } } as any;

    // Viagem regular: CJ-4 recebe 60% = R$ 880,17 por diária (sem corte LDO)
    const resComum = await calculateDailies({
        cargo: 'Analista Judiciário',
        funcao: 'CJ-4',
        diariasAssessoramentoMagistrado: false,
        diariasQtd: 1,
        diariasEmbarque: 'nenhum',
        diariasModoDesconto: 'manual',
        diariasDescontarAlimentacao: false,
        diariasDescontarTransporte: false,
        auxAlimentacao: 0,
        auxTransporteValor: 0,
        agencyConfig: mockAgencyConfig,
    } as any);

    assert.equal(resComum.bruto, 880.17);
    assert.equal(resComum.corteLdo, 0);
    assert.equal(resComum.valor, 880.17);

    // Viagem em assessoramento direto: CJ-4 recebe 80% = R$ 1.173,56 por diária (com corte LDO de R$ 20,19 para o teto de 1.153,37)
    const resAssessoramento = await calculateDailies({
        cargo: 'Analista Judiciário',
        funcao: 'CJ-4',
        diariasAssessoramentoMagistrado: true,
        diariasAutoridadeAssistida: 'ministro_cjf',
        diariasQtd: 1,
        diariasEmbarque: 'nenhum',
        diariasModoDesconto: 'manual',
        diariasDescontarAlimentacao: false,
        diariasDescontarTransporte: false,
        auxAlimentacao: 0,
        auxTransporteValor: 0,
        agencyConfig: mockAgencyConfig,
    } as any);

    assert.equal(resAssessoramento.bruto, 1173.56);
    assert.equal(resAssessoramento.corteLdo, 20.19); // 1173.56 - 1153.37
    assert.equal(resAssessoramento.valor, 1153.37);
});

test('resolveAssistedAuthorityDailyRate calcula escalonamento correto e segregado por órgão (CJF vs STM)', () => {
    const configCjf: DailiesConfig = {
        rates: {},
        embarkationAdditional: { completo: 0, metade: 0 },
        normativeInfo: { branchRuleLabel: 'Resolução CJF Nº 340/2015' },
        derivedFromMinister: {
            enabled: true,
            ministerPerDiem: 1466.95,
            ratesPercentages: {
                desembargador: 0.95,
                juiz_titular: 0.9025,
                cj4: 0.55,
                analista: 0.55,
                tecnico: 0.45,
            },
            assistancePercentage: 0.80,
        },
    };

    // CJF: 1) Desembargador Federal (95% STF): autoridade = 1.393,60, servidor (80%) = 1.114,88
    const desTrf = resolveAssistedAuthorityDailyRate(configCjf, 'desembargador_trf');
    assert.equal(desTrf.authorityRate, 1393.60);
    assert.equal(desTrf.serverRate, 1114.88);
    assert.equal(desTrf.authorityLabel, 'Desembargador Federal / Membro do TRF');

    // CJF: 2) Juiz Federal (95% de 95% = 90.25% STF): autoridade = 1.323,92, servidor (80%) = 1.059,14
    const jfCjf = resolveAssistedAuthorityDailyRate(configCjf, 'juiz_federal');
    assert.equal(jfCjf.authorityRate, 1323.92);
    assert.equal(jfCjf.serverRate, 1059.14);
    assert.equal(jfCjf.authorityLabel, 'Juiz Federal / Juiz Federal Substituto');

    // CJF: 3) Ministro / Membro do CJF (100% STF): autoridade = 1.466,95, servidor (80%) = 1.173,56
    const minCjf = resolveAssistedAuthorityDailyRate(configCjf, 'ministro_cjf');
    assert.equal(minCjf.authorityRate, 1466.95);
    assert.equal(minCjf.serverRate, 1173.56);
    assert.equal(minCjf.authorityLabel, 'Ministro / Membro do CJF');

    // STM / JMU
    const configStm: DailiesConfig = {
        rates: {},
        embarkationAdditional: { completo: 0, metade: 0 },
        normProfile: 'stm',
        normativeInfo: { branchRuleLabel: 'Ato Normativo STM Nº 799/2024' },
        derivedFromMinister: {
            enabled: true,
            ministerPerDiem: 1466.95,
            ratesPercentages: {
                desembargador: 0.95,
                juiz_titular: 0.95, // STM art. 3º e Anexo I: 95% do Ministro
                cj4: 0.60,
                analista: 0.55,
                tecnico: 0.45,
            },
            assistancePercentage: 0.80,
        },
    };

    // STM: 1) Ministro do STM (100% STF): autoridade = 1.466,95, servidor (80%) = 1.173,56
    const minStm = resolveAssistedAuthorityDailyRate(configStm, 'ministro_stm');
    assert.equal(minStm.authorityRate, 1466.95);
    assert.equal(minStm.serverRate, 1173.56);
    assert.equal(minStm.authorityLabel, 'Ministro do STM');

    // STM: 2) Juiz Federal da Justiça Militar (95% do Ministro STM): autoridade = 1.393,60, servidor (80%) = 1.114,88
    const jfStm = resolveAssistedAuthorityDailyRate(configStm, 'juiz_federal');
    assert.equal(jfStm.authorityRate, 1393.60);
    assert.equal(jfStm.serverRate, 1114.88);
    assert.equal(jfStm.authorityLabel, 'Juiz Federal da Justiça Militar / Substituto');

    // Achado 2 da Auditoria: JMU com estrutura real do banco (localRuleLabel, branchId e chave 'juiz')
    const configJmuReal: DailiesConfig = {
        branchId: 'jmu',
        normProfile: 'stm',
        rates: {},
        embarkationAdditional: { completo: 0, metade: 0 },
        normativeInfo: {
            generalRuleLabel: 'Resolução CNJ Nº 73/2009',
            localRuleLabel: 'Ato Normativo STM Nº 799/2024'
        },
        derivedFromMinister: {
            enabled: true,
            ministerPerDiem: 1466.95,
            ratesPercentages: {
                juiz: 0.95,
                cj: 0.60,
                analista: 0.55,
                tecnico: 0.45
            },
            assistancePercentage: 0.80
        }
    };
    const jfJmuReal = resolveAssistedAuthorityDailyRate(configJmuReal, 'juiz_federal');
    assert.equal(jfJmuReal.authorityRate, 1393.60, 'Autoridade assistida da JMU deve ser 1.393,60 (95% STF)');
    assert.equal(jfJmuReal.serverRate, 1114.88, 'Diária do servidor em assessoramento a Juiz da JMU deve ser 1.114,88 (80%) e não 1.059,14');
    assert.equal(jfJmuReal.authorityLabel, 'Juiz Federal da Justiça Militar / Substituto');

    // Ministro do STM nunca pode receber rótulo de Ministro do CJF
    const minJmuReal = resolveAssistedAuthorityDailyRate(configJmuReal, 'ministro_stm');
    assert.equal(minJmuReal.authorityLabel, 'Ministro do STM', 'Ministro do STM não pode ser rotulado como Membro do CJF');
    assert.equal(minJmuReal.serverRate, 1173.56);

    const minStmIsolated = resolveAssistedAuthorityDailyRate(undefined, 'ministro_stm');
    assert.equal(minStmIsolated.authorityLabel, 'Ministro do STM');
});


test('rótulo do adicional de deslocamento/embarque é dinâmico conforme configuração do órgão', () => {
    // Para Justiça Federal (CJF e TRFs)
    const labelCjf = 'Adicional de deslocamento';
    const upperCjf = labelCjf.toUpperCase();
    assert.equal(`DIÁRIAS (SEM ${upperCjf})`, 'DIÁRIAS (SEM ADICIONAL DE DESLOCAMENTO)');
    assert.equal(`${upperCjf} (DIÁRIAS)`, 'ADICIONAL DE DESLOCAMENTO (DIÁRIAS)');

    // Para JMU
    const labelJmu = 'Adicional de embarque e desembarque';
    const upperJmu = labelJmu.toUpperCase();
    assert.equal(`DIÁRIAS (SEM ${upperJmu})`, 'DIÁRIAS (SEM ADICIONAL DE EMBARQUE E DESEMBARQUE)');
    assert.equal(`${upperJmu} (DIÁRIAS)`, 'ADICIONAL DE EMBARQUE E DESEMBARQUE (DIÁRIAS)');
});

test('resolveDailiesDailyRate calcula equipe de trabalho corretamente para JMU e JF (Ato STM 799/2024 art. 8º e CNJ 73/2009 art. 6º, § 2º)', () => {
    const configJmu: DailiesConfig = {
        rates: {
            tecnico: 660.13,
            analista: 806.82,
            cj: 880.17
        },
        embarkationAdditional: { completo: 586.78, metade: 293.39 },
        derivedFromMinister: {
            enabled: true,
            ministerPerDiem: 1466.95,
            ratesPercentages: {
                juiz: 0.95,
                cj: 0.60,
                analista: 0.55,
                tecnico: 0.45
            },
            embarkationPercentageFull: 0.40,
            assistancePercentage: 0.80,
            fullTimeAccompanimentPercentage: 0.90
        },
        externalGloss: { hospedagem: 0.55, alimentacao: 0.25, transporte: 0.20 }
    };

    // 1. Técnico Judiciário (regular 45% = R$ 660,13) em equipe com Analista Judiciário (55% = R$ 806,82)
    const rateTecnicoComAnalista = resolveDailiesDailyRate({
        dailiesConfig: configJmu,
        cargo: 'Técnico Judiciário',
        equipeTrabalho: true,
        equipeTrabalhoMaiorCargo: 'analista'
    });
    assert.equal(rateTecnicoComAnalista, 806.82, 'Técnico com Analista deve receber a diária de Analista (R$ 806,82)');

    // 2. Técnico Judiciário em equipe com Cargo em Comissão (CJ) (60% = R$ 880,17)
    const rateTecnicoComCj = resolveDailiesDailyRate({
        dailiesConfig: configJmu,
        cargo: 'Técnico Judiciário',
        equipeTrabalho: true,
        equipeTrabalhoMaiorCargo: 'cj'
    });
    assert.equal(rateTecnicoComCj, 880.17, 'Técnico com CJ deve receber a diária de CJ (R$ 880,17)');

    // 3. Analista Judiciário (regular 55% = R$ 806,82) em equipe com CJ (60% = R$ 880,17)
    const rateAnalistaComCj = resolveDailiesDailyRate({
        dailiesConfig: configJmu,
        cargo: 'Analista Judiciário',
        equipeTrabalho: true,
        equipeTrabalhoMaiorCargo: 'cj'
    });
    assert.equal(rateAnalistaComCj, 880.17, 'Analista com CJ deve receber a diária de CJ (R$ 880,17)');

    // 4. Analista Judiciário em equipe com Técnico Judiciário (não pode receber menos que o próprio cargo)
    const rateAnalistaComTecnico = resolveDailiesDailyRate({
        dailiesConfig: configJmu,
        cargo: 'Analista Judiciário',
        equipeTrabalho: true,
        equipeTrabalhoMaiorCargo: 'tecnico'
    });
    assert.equal(rateAnalistaComTecnico, 806.82, 'Analista nunca deve receber menos que sua própria diária regular');

    // 5. Servidor ocupante de CJ-4 em equipe de trabalho
    const rateCjEquipe = resolveDailiesDailyRate({
        dailiesConfig: configJmu,
        cargo: 'Analista Judiciário',
        funcao: 'CJ-4',
        equipeTrabalho: true,
        equipeTrabalhoMaiorCargo: 'analista'
    });
    assert.equal(rateCjEquipe, 880.17, 'Ocupante de CJ mantém a maior diária (R$ 880,17)');

    // 6. Magistrado em deslocamento: equipe de trabalho entre servidores não se aplica
    const rateJuiz = resolveDailiesDailyRate({
        dailiesConfig: configJmu,
        cargo: 'Juiz Federal',
        equipeTrabalho: true,
        equipeTrabalhoMaiorCargo: 'cj'
    });
    assert.equal(rateJuiz, 1393.60, 'Magistrado mantém diária de magistrado');
});

test('resolveAssistedAuthorityDailyRate calcula acompanhamento em tempo integral a 90% (Ato STM 799/2024 art. 9º, § 1º e CNJ 73/2009 art. 6º, § 5º)', () => {
    const configJmu: DailiesConfig = {
        rates: {},
        embarkationAdditional: { completo: 0, metade: 0 },
        derivedFromMinister: {
            enabled: true,
            ministerPerDiem: 1466.95,
            ratesPercentages: {
                juiz: 0.95,
                cj: 0.60,
                analista: 0.55,
                tecnico: 0.45
            },
            assistancePercentage: 0.80,
            fullTimeAccompanimentPercentage: 0.90
        },
        externalGloss: { hospedagem: 0.55, alimentacao: 0.25, transporte: 0.20 }
    };

    // JMU - Ministro do STM: 80% (R$ 1.173,56) vs 90% (R$ 1.320,26)
    const minRegular = resolveAssistedAuthorityDailyRate(configJmu, 'ministro_stm', false);
    assert.equal(minRegular.authorityRate, 1466.95);
    assert.equal(minRegular.serverRate, 1173.56);
    assert.equal(minRegular.percentage, 0.80);

    const minIntegral = resolveAssistedAuthorityDailyRate(configJmu, 'ministro_stm', true);
    assert.equal(minIntegral.authorityRate, 1466.95);
    assert.equal(minIntegral.serverRate, 1320.26, '90% de 1.466,95 deve ser R$ 1.320,26');
    assert.equal(minIntegral.percentage, 0.90);

    // JMU - Juiz Federal da JMU (base 95% do STM = R$ 1.393,60): 80% (R$ 1.114,88) vs 90% (R$ 1.254,24)
    const juizRegular = resolveAssistedAuthorityDailyRate(configJmu, 'juiz_federal', false);
    assert.equal(juizRegular.authorityRate, 1393.60);
    assert.equal(juizRegular.serverRate, 1114.88);
    assert.equal(juizRegular.percentage, 0.80);

    const juizIntegral = resolveAssistedAuthorityDailyRate(configJmu, 'juiz_federal', true);
    assert.equal(juizIntegral.authorityRate, 1393.60);
    assert.equal(juizIntegral.serverRate, 1254.24, '90% de 1.393,60 deve ser R$ 1.254,24');
    assert.equal(juizIntegral.percentage, 0.90);

    // JF / CJF - Desembargador de TRF (95% STF = R$ 1.393,60): 90% (R$ 1.254,24)
    const configCjf: DailiesConfig = {
        ...configJmu,
        derivedFromMinister: {
            ...configJmu.derivedFromMinister!,
            ratesPercentages: {
                desembargador: 0.95,
                juiz_titular: 0.9025
            }
        }
    };
    const trfIntegral = resolveAssistedAuthorityDailyRate(configCjf, 'desembargador_trf', true);
    assert.equal(trfIntegral.serverRate, 1254.24);

    // JF / CJF - Juiz Federal (90,25% STF = R$ 1.323,92): 90% (R$ 1.191,53)
    const jfIntegral = resolveAssistedAuthorityDailyRate(configCjf, 'juiz_federal', true);
    assert.equal(jfIntegral.authorityRate, 1323.92);
    assert.equal(jfIntegral.serverRate, 1191.53, '90% de 1.323,92 deve ser R$ 1.191,53');
});

test('calculateDailies processa equipe de trabalho e acompanhamento integral no motor de agência da JMU', async () => {
    const agencyConfig: any = {
        dailies: {
            rates: {
                tecnico: 660.13,
                analista: 806.82,
                cj: 880.17
            },
            embarkationAdditional: { completo: 586.78, metade: 293.39 },
            derivedFromMinister: {
                enabled: true,
                ministerPerDiem: 1466.95,
                ratesPercentages: {
                    juiz: 0.95,
                    cj: 0.60,
                    analista: 0.55,
                    tecnico: 0.45
                },
                embarkationPercentageFull: 0.40,
                assistancePercentage: 0.80,
                fullTimeAccompanimentPercentage: 0.90
            },
            externalGloss: { hospedagem: 0.55, alimentacao: 0.25, transporte: 0.20 },
            ldoCap: { enabled: true, perDiemLimit: 1153.37 }
        },
        payrollRules: { transportWorkdays: 22 }
    };

    // Caso 1: Técnico em equipe com Analista (3 diárias completas, sem embarque)
    const resultEquipeAnalista = await calculateDailies({
        cargo: 'Técnico Judiciário',
        padrao: 'C13',
        lotacao: 'STM',
        funcao: '',
        agencyConfig,
        diariasQtd: 3,
        diariasEmbarque: 'nenhum',
        diariasModoDesconto: 'manual',
        diariasDataInicio: '',
        diariasDataFim: '',
        diariasDiasDescontoAlimentacao: 0,
        diariasDiasDescontoTransporte: 0,
        diariasExtHospedagem: false,
        diariasExtAlimentacao: false,
        diariasExtTransporte: false,
        diariasDescontarAlimentacao: false,
        diariasDescontarTransporte: false,
        diariasEquipeTrabalho: true,
        diariasEquipeTrabalhoMaiorCargo: 'analista',
        licencaDias: 0,
        baseLicenca: 'auto',
        incluirAbonoLicenca: false
    });

    // 3 * 806,82 = 2.420,46
    assert.equal(resultEquipeAnalista.bruto, 2420.46);
    assert.equal(resultEquipeAnalista.valor, 2420.46);

    // Caso 2: Técnico em equipe com CJ (3 diárias completas, sem embarque)
    const resultEquipeCj = await calculateDailies({
        cargo: 'Técnico Judiciário',
        padrao: 'C13',
        lotacao: 'STM',
        funcao: '',
        agencyConfig,
        diariasQtd: 3,
        diariasEmbarque: 'nenhum',
        diariasModoDesconto: 'manual',
        diariasDataInicio: '',
        diariasDataFim: '',
        diariasDiasDescontoAlimentacao: 0,
        diariasDiasDescontoTransporte: 0,
        diariasExtHospedagem: false,
        diariasExtAlimentacao: false,
        diariasExtTransporte: false,
        diariasDescontarAlimentacao: false,
        diariasDescontarTransporte: false,
        diariasEquipeTrabalho: true,
        diariasEquipeTrabalhoMaiorCargo: 'cj',
        licencaDias: 0,
        baseLicenca: 'auto',
        incluirAbonoLicenca: false
    });

    // 3 * 880,17 = 2.640,51
    assert.equal(resultEquipeCj.bruto, 2640.51);
    assert.equal(resultEquipeCj.valor, 2640.51);

    // Caso 3: Servidor em acompanhamento integral de Ministro do STM (2 diárias, com corte de teto LDO)
    const resultIntegral = await calculateDailies({
        cargo: 'Analista Judiciário',
        padrao: 'C13',
        lotacao: 'STM',
        funcao: '',
        agencyConfig,
        diariasQtd: 2,
        diariasEmbarque: 'nenhum',
        diariasModoDesconto: 'manual',
        diariasDataInicio: '',
        diariasDataFim: '',
        diariasDiasDescontoAlimentacao: 0,
        diariasDiasDescontoTransporte: 0,
        diariasExtHospedagem: false,
        diariasExtAlimentacao: false,
        diariasExtTransporte: false,
        diariasDescontarAlimentacao: false,
        diariasDescontarTransporte: false,
        diariasAssessoramentoMagistrado: true,
        diariasAcompanhamentoIntegral: true,
        diariasAutoridadeAssistida: 'ministro_stm',
        licencaDias: 0,
        baseLicenca: 'auto',
        incluirAbonoLicenca: false
    });

    // Diária unitária: R$ 1.320,26. Bruto: 2 * 1.320,26 = 2.640,52
    // Teto LDO diário = 1.153,37 -> Teto total para 2 dias = 2.306,74
    // Corte LDO = 2.640,52 - 2.306,74 = 333,78
    assert.equal(resultIntegral.bruto, 2640.52);
    assert.equal(resultIntegral.corteLdo, 333.78);
    assert.equal(resultIntegral.valor, 2306.74);
});

test('resolveDailiesDailyRate e calculateDailies para Justiça Federal (CJF / TRF) com Equipe de Trabalho (art. 10, § 1º) e Acompanhamento Integral a 90% (art. 6º, § 5º CNJ)', async () => {
    const configJf: DailiesConfig = {
        rates: {
            tecnico: 660.13,
            analista: 806.82,
            cj: 806.82
        },
        embarkationAdditional: { completo: 645.46, metade: 322.73 },
        embarkationLabel: 'Adicional de transporte',
        derivedFromMinister: {
            enabled: true,
            ministerPerDiem: 1466.95,
            ratesPercentages: {
                desembargador: 0.95,
                juiz: 0.9025,
                juiz_titular: 0.9025,
                juiz_substituto: 0.9025,
                cj4: 0.55,
                cj3: 0.55,
                cj2: 0.55,
                cj1: 0.55,
                cj: 0.55,
                analista: 0.55,
                tecnico: 0.45,
                auxiliar: 0.45
            },
            embarkationPercentageFull: 0.44,
            embarkationPercentageHalf: 0.22,
            assistancePercentage: 0.80,
            fullTimeAccompanimentPercentage: 0.90
        },
        externalGloss: { hospedagem: 0.50, alimentacao: 0.25, transporte: 0.25 },
        ldoCap: { enabled: true, perDiemLimit: 1153.37 }
    };

    // 1. Técnico da JF (regular 45% = R$ 660,13) em equipe com Analista (55% = R$ 806,82)
    const rateTecnicoComAnalistaJf = resolveDailiesDailyRate({
        dailiesConfig: configJf,
        cargo: 'Técnico Judiciário',
        equipeTrabalho: true,
        equipeTrabalhoMaiorCargo: 'analista'
    });
    assert.equal(rateTecnicoComAnalistaJf, 806.82);

    // 2. Técnico da JF em equipe com ocupante de CJ-1 a CJ-4 (55% = R$ 806,82)
    const rateTecnicoComCjJf = resolveDailiesDailyRate({
        dailiesConfig: configJf,
        cargo: 'Técnico Judiciário',
        equipeTrabalho: true,
        equipeTrabalhoMaiorCargo: 'cj'
    });
    assert.equal(rateTecnicoComCjJf, 806.82);

    // 3. Analista da JF em equipe de trabalho
    const rateAnalistaEquipeJf = resolveDailiesDailyRate({
        dailiesConfig: configJf,
        cargo: 'Analista Judiciário',
        equipeTrabalho: true,
        equipeTrabalhoMaiorCargo: 'cj'
    });
    assert.equal(rateAnalistaEquipeJf, 806.82);

    // 4. Assessoramento na JF a Ministro / Membro do CJF (100% STF = R$ 1.466,95): 80% vs 90%
    const minCjfRegular = resolveAssistedAuthorityDailyRate(configJf, 'ministro_cjf', false);
    assert.equal(minCjfRegular.serverRate, 1173.56);
    const minCjfIntegral = resolveAssistedAuthorityDailyRate(configJf, 'ministro_cjf', true);
    assert.equal(minCjfIntegral.serverRate, 1320.26);

    // 5. Assessoramento na JF a Desembargador Federal (95% STF = R$ 1.393,60): 80% vs 90%
    const trfRegular = resolveAssistedAuthorityDailyRate(configJf, 'desembargador_trf', false);
    assert.equal(trfRegular.serverRate, 1114.88);
    const trfIntegral = resolveAssistedAuthorityDailyRate(configJf, 'desembargador_trf', true);
    assert.equal(trfIntegral.serverRate, 1254.24);

    // 6. Assessoramento na JF a Juiz Federal (90,25% STF = R$ 1.323,92): 80% vs 90%
    const jfRegular = resolveAssistedAuthorityDailyRate(configJf, 'juiz_federal', false);
    assert.equal(jfRegular.serverRate, 1059.14);
    const jfIntegral = resolveAssistedAuthorityDailyRate(configJf, 'juiz_federal', true);
    assert.equal(jfIntegral.serverRate, 1191.53);

    // 7. Simulação completa no motor para Técnico da JF em Equipe com Analista e 2 trechos de transporte (50%)
    const resultJfEquipe = await calculateDailies({
        cargo: 'Técnico Judiciário',
        padrao: 'C13',
        lotacao: 'TRF1',
        funcao: '',
        agencyConfig: { dailies: configJf, payrollRules: { transportWorkdays: 22 } },
        diariasQtd: 2,
        diariasEmbarque: 'nenhum',
        diariasTrechosTransporte: ['ida_origem', 'volta_destino'], // 2 trechos = 50% = R$ 322,73
        diariasModoDesconto: 'manual',
        diariasDataInicio: '',
        diariasDataFim: '',
        diariasDiasDescontoAlimentacao: 0,
        diariasDiasDescontoTransporte: 0,
        diariasExtHospedagem: false,
        diariasExtAlimentacao: false,
        diariasExtTransporte: false,
        diariasDescontarAlimentacao: false,
        diariasDescontarTransporte: false,
        diariasEquipeTrabalho: true,
        diariasEquipeTrabalhoMaiorCargo: 'analista',
        licencaDias: 0,
        baseLicenca: 'auto',
        incluirAbonoLicenca: false
    });
    // Diária = R$ 806,82 * 2 = 1.613,64 + Adicional de transporte (50% = 322,73) = 1.936,37
    assert.equal(resultJfEquipe.bruto, 1936.37);
    assert.equal(resultJfEquipe.valor, 1936.37);
});

test('assessoramento sem percentual cadastrado avisa em vez de presumir 80% ou 90%', async () => {
    const dailies = { enabled: true, rates: { tecnico: 660.13 }, embarkationAdditional: { completo: 0, metade: 0 },
        externalGloss: { hospedagem: 0, alimentacao: 0, transporte: 0 }, normProfile: 'stm',
        derivedFromMinister: { enabled: true, ministerPerDiem: 1466.95, ratesPercentages: { juiz: 0.95 }, embarkationPercentageFull: 0.4 } } as any;
    const { calculateDailies: calculate } = await import('../src/services/agency/engine/modules/dailiesCalculations');
    const params = (derived: object) => ({ cargo: 'tecnico', funcao: '0', competencia: '2026-12', diariasQtd: 1, diariasModoDesconto: 'manual',
        diariasEmbarque: 'nenhum', diariasAssessoramentoMagistrado: true, diariasAutoridadeAssistida: 'ministro_stm',
        agencyConfig: { payrollRules: { transportWorkdays: 22, monthDayDivisor: 30 }, benefits: {},
            dailies: { ...dailies, derivedFromMinister: { ...dailies.derivedFromMinister, ...derived } } } }) as any;
    await assert.rejects(calculate(params({})), /percentual de assessoramento não está cadastrado/);
});
