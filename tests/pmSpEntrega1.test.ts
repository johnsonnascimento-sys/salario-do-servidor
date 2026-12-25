import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import {
    resolveMilitaryBlockedRanks,
    resolveMilitaryRankPresentation,
    withMilitaryDefaults,
} from '../src/services/agency/adapters/militaryStateToParams';
import { mapStateToAgencyParams } from '../src/services/agency/adapters/stateToParams';
import { AgencyCalculationEngine } from '../src/services/agency/engine/AgencyCalculationEngine';
import {
    cloneMilitaryEventsForNewSimulation,
    normalizeMilitaryEvents,
    removeMilitaryEvent,
    restoreMilitaryEvent,
} from '../src/services/agency/engine/modules/militaryEvents';
import { calculateMilitaryMonthlyIncomeTax } from '../src/services/agency/engine/modules/militaryIncomeTax';
import { resolveRecognizedServiceTime } from '../src/services/agency/engine/modules/militaryServiceTime';
import { mapEffectiveConfigToCourtConfig } from '../src/services/config/mapEffectiveConfig';
import { INITIAL_STATE } from '../src/types';
import { cloneMilitarySnapshotForNewSimulation, extractSavedMilitarySnapshotView } from '../src/utils/militarySnapshot';
import { militaryEffectiveConfig } from './fixtures/militaryConfig';

const readText = (path: string) => readFileSync(path, 'utf8');
const ref = JSON.parse(readText('src/docs/pm-sp/CENARIOS_REFERENCIA.json'));
const ceilingSql = readText('supabase/migrations/20261224190000_pm_sp_abate_teto.sql');
const ceilingRules = JSON.parse(ceilingSql.match(/\$rules\$([\s\S]*?)\$rules\$/)![1]);
const ceilingActivation = JSON.parse(ceilingSql.match(/\$activation\$([\s\S]*?)\$activation\$/)![1]);

// Os cenários do documento v3.3 arredondam os centavos; o truncamento do pagador é conferido em pmSpHolerite.test.ts.
const baseEffective = militaryEffectiveConfig(readText);
delete (baseEffective as any).military_payroll_rules.cents_truncation;
const courtConfig = mapEffectiveConfigToCourtConfig({
    ...baseEffective,
    abate_teto_rules: ceilingRules,
    abate_teto_activation: ceilingActivation,
} as any);
const engine = new AgencyCalculationEngine();
const cents = (v: number) => Math.round(v * 100);

async function run(patch: Record<string, any>) {
    const state = withMilitaryDefaults({ ...INITIAL_STATE, ...patch }, courtConfig);
    const params = mapStateToAgencyParams(state, courtConfig.orgSlug!, courtConfig);
    return engine.calculateTotal(params);
}

test('Entrega 1: concilia os 6 cenários mensais do § 5 com e sem CBPM e sexta-parte com insalubridade por padrão', async () => {
    for (const c of ref.cenariosMensais) {
        const withCbpm = await run({
            anoRef: 2026,
            mesRef: 'DEZEMBRO',
            cargo: c.cargo,
            padrao: c.padrao,
            dependentes: 0,
            military: {
                hazardPay: true,
                hazardDegree: 'maximo',
                medicalAssistance: true,
                servicePeriods: c.quinquenios,
                serviceOnHazard: false,
                serviceSixthOnHazard: false,
                functionCode: c.funcaoProLabore ?? '',
                payMode: 'mensal',
                mealShift: '',
                mealShifts: 0,
            },
        });
        const p = c.esperadoPlanoV33;
        assert.deepEqual(
            [
                withCbpm.breakdown.ats ?? withCbpm.breakdown.quinquenios,
                withCbpm.breakdown.sextaParte,
                withCbpm.totalGross,
                withCbpm.breakdown.pss,
                withCbpm.breakdown.cbpm,
                withCbpm.breakdown.irrf,
                withCbpm.netSalary,
            ],
            [p.ats, p.sextaParte, p.bruto, p.spprev, p.cbpm, p.irrf, p.liquido],
            `${c.id} com CBPM`,
        );

        const withoutCbpm = await run({
            anoRef: 2026,
            mesRef: 'DEZEMBRO',
            cargo: c.cargo,
            padrao: c.padrao,
            dependentes: 0,
            military: {
                hazardPay: true,
                hazardDegree: 'maximo',
                medicalAssistance: false,
                servicePeriods: c.quinquenios,
                serviceOnHazard: false,
                serviceSixthOnHazard: false,
                functionCode: c.funcaoProLabore ?? '',
                payMode: 'mensal',
                mealShift: '',
                mealShifts: 0,
            },
        });
        assert.equal(withoutCbpm.breakdown.cbpm, 0, `${c.id} sem CBPM`);
        assert.equal(withoutCbpm.netSalary, c.semCbpmEsperadoV33.liquido, `${c.id} líquido sem CBPM`);
        assert.equal(withoutCbpm.breakdown.irrf, withCbpm.breakdown.irrf, `${c.id} IRRF independe de CBPM`);
    }

    // Sob padrão ativo (P-01 encerrada pelo demonstrativo de 10/2026), a sexta-parte inclui insalubridade, sem ressalva.
    const activeDefault = await run({
        anoRef: 2026,
        mesRef: 'DEZEMBRO',
        cargo: 'praca',
        padrao: '1º Sargento',
        military: {
            hazardPay: true,
            medicalAssistance: true,
            servicePeriods: 4,
            serviceOnHazard: false,
            functionCode: '',
            payMode: 'mensal',
            mealShift: '',
            mealShifts: 0,
        },
    });
    assert.equal(activeDefault.breakdown.sextaParte, 1533.94);
    assert.equal(activeDefault.breakdown.militaryPayrollMemory?.serviceTime?.sixthHazardRulePending, false);
    assert.match(activeDefault.breakdown.militaryPayrollMemory?.serviceTime?.sixthHazardPremise ?? '', /demonstrativo de pagamento conferido/);
});

test('Entrega 1: 4 combinações de insalubridade nos temporais (1º Sargento 20a) e graus mínimo/médio/máximo/ausente', async () => {
    const combo = (serviceOnHazard: boolean, serviceSixthOnHazard: boolean) => run({
        anoRef: 2026,
        mesRef: 'DEZEMBRO',
        cargo: 'praca',
        padrao: '1º Sargento',
        military: {
            hazardPay: true,
            hazardDegree: 'maximo',
            medicalAssistance: true,
            servicePeriods: 4,
            serviceOnHazard,
            serviceSixthOnHazard,
            functionCode: '',
            payMode: 'mensal',
            mealShift: '',
            mealShifts: 0,
        },
    });

    const ff = await combo(false, false);
    const ft = await combo(false, true);
    const tf = await combo(true, false);
    const tt = await combo(true, true);

    assert.equal(ff.breakdown.quinquenios, 1403.00);
    assert.equal(ff.breakdown.sextaParte, 1403.00);
    assert.equal(ff.netSalary, 7578.99);

    assert.equal(ft.breakdown.quinquenios, 1403.00);
    assert.equal(ft.breakdown.sextaParte, 1533.94);
    assert.equal(ft.netSalary, 7661.33);
    assert.equal(cents(ft.netSalary) - cents(ff.netSalary), 8234);

    // Reflexo indireto na sexta quando entra só no quinquênio.
    assert.equal(tf.breakdown.quinquenios, 1560.13);
    assert.equal(tf.breakdown.sextaParte, 1429.19);
    assert.equal(tf.breakdown.militaryPayrollMemory?.serviceTime?.indirectHazardReflectionInSixth, true);
    assert.equal(tf.breakdown.militaryPayrollMemory?.serviceTime?.hazardInSixth, false);

    // Reflexo direto + indireto.
    assert.equal(tt.breakdown.quinquenios, 1560.13);
    assert.equal(tt.breakdown.sextaParte, 1560.13);
    assert.equal(tt.breakdown.militaryPayrollMemory?.serviceTime?.hazardInSixth, true);

    // Graus de insalubridade.
    for (const [degree, expected] of [
        ['none', 0],
        ['minimo', 196.38],
        ['medio', 392.81],
        ['maximo', 785.67],
    ] as const) {
        const res = await run({
            anoRef: 2026,
            mesRef: 'DEZEMBRO',
            cargo: 'praca',
            padrao: 'Soldado',
            military: {
                hazardPay: degree !== 'none',
                hazardDegree: degree,
                medicalAssistance: true,
                servicePeriods: 0,
                serviceOnHazard: false,
                functionCode: '',
                payMode: 'mensal',
                mealShift: '',
                mealShifts: 0,
            },
        });
        assert.equal(res.breakdown.insalubridade, expected, `grau ${degree}`);
    }
});

test('Entrega 1: postos e cursos (§ 1.1) — 19 chaves, Cadete 1º CFO = PM 33, PM 39 bloqueado e sem promoção automática', async () => {
    const totalKeys = Object.values(courtConfig.bases.salario).reduce((acc, g) => acc + Object.keys(g).length, 0);
    assert.equal(totalKeys, 19);

    // Antes de 12/2026 mantém denominação histórica; a partir de 12/2026 resolve Cadete 1º CFO = PM 33.
    assert.deepEqual(
        resolveMilitaryRankPresentation(courtConfig, 'Aluno-Oficial 1º ano', '2026-04'),
        {
            key: 'Aluno-Oficial 1º ano',
            label: 'Aluno-Oficial 1º ano',
            standardCode: 'PM 33',
            note: 'Anexo III da Lei nº 18.441/2026 grafou PM 35 por erro tipográfico; valor preservado em R$ 2.337,49 (Lei nº 18.442/2026 usa PM 33).',
        },
    );
    const cadete = resolveMilitaryRankPresentation(courtConfig, 'Aluno-Oficial 1º ano', '2026-12');
    assert.equal(cadete.label, 'Cadete 1º CFO');
    assert.equal(cadete.standardCode, 'PM 33');

    const cadeteResult = await run({
        anoRef: 2026,
        mesRef: 'DEZEMBRO',
        cargo: 'praca_especial',
        padrao: 'Aluno-Oficial 1º ano',
    });
    assert.equal(cadeteResult.breakdown.vencimento, 2337.49);
    assert.equal(cadeteResult.breakdown.militaryPayrollMemory?.padraoDisplay?.label, 'Cadete 1º CFO');

    // Troca de tabela (03/2026 -> 04/2026) separada da troca de denominações (11/2026 -> 12/2026).
    const march = await run({ anoRef: 2026, mesRef: 'MARÇO', cargo: 'praca_especial', padrao: 'Aluno-Oficial 1º ano' });
    const april = await run({ anoRef: 2026, mesRef: 'ABRIL', cargo: 'praca_especial', padrao: 'Aluno-Oficial 1º ano' });
    assert.equal(march.breakdown.vencimento, 2124.99);
    assert.equal(april.breakdown.vencimento, 2337.49);
    assert.equal(april.breakdown.militaryPayrollMemory?.padraoDisplay?.label, 'Aluno-Oficial 1º ano');

    // PM 39 (Subcomandante PM) bloqueado como NC.
    assert.ok(resolveMilitaryBlockedRanks(courtConfig, '2026-12').some(item => item.standardCode === 'PM 39' && item.status === 'NC'));
    await assert.rejects(
        engine.calculateTotal({
            agencyConfig: courtConfig,
            orgSlug: 'pmesp',
            competencia: '2026-12',
            periodo: 1,
            tabelaIR: '2026',
            cargo: 'oficial',
            padrao: 'Subcomandante PM',
            dependents: 0,
            discounts: 0,
        } as any),
        /PM 39.*NC/,
    );

    // Soldado não é promovido automaticamente a Cabo em 12/2026.
    const soldado = await run({ anoRef: 2026, mesRef: 'DEZEMBRO', cargo: 'praca', padrao: 'Soldado' });
    assert.equal(soldado.breakdown.vencimento, 2486.11);
    assert.equal(soldado.breakdown.militaryPayrollMemory?.padraoDisplay?.label, 'Soldado');
});

test('Entrega 1: RETP, pro labore (§§ 1.2 e 2.1) e sensibilidade contributiva do Coronel (§ 7.2.1)', async () => {
    const noFunc = await run({ anoRef: 2026, mesRef: 'DEZEMBRO', cargo: 'oficial', padrao: 'Coronel', military: { hazardPay: true, medicalAssistance: true, servicePeriods: 6, serviceOnHazard: false, serviceSixthOnHazard: false, functionCode: '', payMode: 'mensal', mealShift: '', mealShifts: 0 } });
    assert.equal(noFunc.breakdown.proLabore, 0);

    for (const [code, rate] of [
        ['batalhao_centro', 0.083],
        ['diretoria_cpa', 0.116],
        ['assistencia_subcomando', 0.124],
        ['casa_militar', 0.165],
    ] as const) {
        const res = await run({ anoRef: 2026, mesRef: 'DEZEMBRO', cargo: 'oficial', padrao: 'Coronel', military: { hazardPay: true, medicalAssistance: true, servicePeriods: 0, serviceOnHazard: false, functionCode: code, payMode: 'mensal', mealShift: '', mealShifts: 0 } });
        assert.equal(res.breakdown.proLabore, Math.round(9495.92 * rate * 100) / 100, code);
    }

    await assert.rejects(
        engine.calculateTotal({
            agencyConfig: courtConfig,
            orgSlug: 'pmesp',
            competencia: '2026-12',
            periodo: 1,
            tabelaIR: '2026',
            cargo: 'oficial',
            padrao: 'Capitão',
            militaryFunction: 'comando_companhia',
            dependents: 0,
            discounts: 0,
        } as any),
        /art\. 6º/,
    );

    // Sensibilidade do Coronel § 7.2.1: excluir pro labore da SPPREV -> SPPREV -123,64, IRRF +34,01, líquido +89,63.
    const withPl = await run({ anoRef: 2026, mesRef: 'DEZEMBRO', cargo: 'oficial', padrao: 'Coronel', military: { hazardPay: true, medicalAssistance: true, servicePeriods: 6, serviceOnHazard: false, serviceSixthOnHazard: false, proLaboreInPension: true, functionCode: 'assistencia_subcomando', payMode: 'mensal', mealShift: '', mealShifts: 0 } });
    const withoutPl = await run({ anoRef: 2026, mesRef: 'DEZEMBRO', cargo: 'oficial', padrao: 'Coronel', military: { hazardPay: true, medicalAssistance: true, servicePeriods: 6, serviceOnHazard: false, serviceSixthOnHazard: false, proLaboreInPension: false, functionCode: 'assistencia_subcomando', payMode: 'mensal', mealShift: '', mealShifts: 0 } });
    assert.equal(cents(withoutPl.breakdown.pss) - cents(withPl.breakdown.pss), -12364);
    assert.equal(cents(withoutPl.breakdown.irrf) - cents(withPl.breakdown.irrf), 3401);
    assert.equal(cents(withoutPl.netSalary) - cents(withPl.netSalary), 8963);
    assert.equal(withoutPl.breakdown.cbpm, 627.52);
});

test('Entrega 1: temporais (§ 1.2) — 3, 4 e >9 quinquênios e datas de aquisição com interrupção', async () => {
    for (const periods of [3, 4, 10, 12]) {
        const res = await run({ anoRef: 2026, mesRef: 'DEZEMBRO', cargo: 'praca', padrao: '1º Sargento', military: { hazardPay: true, medicalAssistance: true, servicePeriods: periods, serviceOnHazard: false, serviceSixthOnHazard: false, functionCode: '', payMode: 'mensal', mealShift: '', mealShifts: 0 } });
        assert.equal(res.breakdown.militaryPayrollMemory?.serviceTime?.periods, periods);
        assert.equal(res.breakdown.sextaParte > 0, periods >= 4);
    }

    // 5º ano (0/1/1) e 20º ano (3/4/4) sem interrupção.
    const a5 = [
        resolveRecognizedServiceTime({ admissionDate: '2020-03-10', referenceDate: '2025-03-09' }),
        resolveRecognizedServiceTime({ admissionDate: '2020-03-10', referenceDate: '2025-03-10' }),
        resolveRecognizedServiceTime({ admissionDate: '2020-03-10', referenceDate: '2025-03-11' }),
    ];
    assert.deepEqual(a5.map(x => x.periods), [0, 1, 1]);

    const a20 = [
        resolveRecognizedServiceTime({ admissionDate: '2005-03-10', referenceDate: '2025-03-09' }),
        resolveRecognizedServiceTime({ admissionDate: '2005-03-10', referenceDate: '2025-03-10' }),
        resolveRecognizedServiceTime({ admissionDate: '2005-03-10', referenceDate: '2025-03-11' }),
    ];
    assert.deepEqual(a20.map(x => [x.periods, x.hasSixthPart]), [[3, false], [4, true], [4, true]]);

    // Com interrupção de 10 dias deslocando a data de aquisição.
    const shifted = [
        resolveRecognizedServiceTime({ admissionDate: '2005-03-10', referenceDate: '2025-03-19', interruptionDays: 10 }),
        resolveRecognizedServiceTime({ admissionDate: '2005-03-10', referenceDate: '2025-03-20', interruptionDays: 10 }),
    ];
    assert.deepEqual(shifted.map(x => [x.periods, x.hasSixthPart]), [[3, false], [4, true]]);
    assert.equal(shifted[0].pandemicDaysDuplicated, false);
    assert.equal(shifted[0].automaticRetroactiveGenerated, false);
});

test('Entrega 1: independência das bases (SPPREV, CBPM, IRRF) com +R$ 1.000,00 de representação', async () => {
    const baseSoldado = await run({ anoRef: 2026, mesRef: 'DEZEMBRO', cargo: 'praca', padrao: 'Soldado', military: { hazardPay: true, medicalAssistance: true, servicePeriods: 1, serviceOnHazard: false, functionCode: '', payMode: 'mensal', mealShift: '', mealShifts: 0, manualRubrics: [] } });
    const withRep = await run({
        anoRef: 2026,
        mesRef: 'DEZEMBRO',
        cargo: 'praca',
        padrao: 'Soldado',
        military: {
            hazardPay: true,
            medicalAssistance: true,
            servicePeriods: 1,
            serviceOnHazard: false,
            functionCode: '',
            payMode: 'mensal',
            mealShift: '',
            mealShifts: 0,
            manualRubrics: [{
                id: 'rep-1',
                tipo: 'C',
                descricao: 'Representação gabinete',
                valor: 1000,
                categoria: 'representacao_nao_incorporada',
                incideIR: true,
                incidePrevidencia: false,
                incideAssistenciaMedica: true, // Deve ser ignorado por lei para representações!
            }],
        },
    });
    assert.equal(withRep.breakdown.cbpm, 120.13);
    assert.equal(cents(withRep.incomeTaxMemory!.mensal!.rendimentosTributaveis) - cents(baseSoldado.incomeTaxMemory!.mensal!.rendimentosTributaveis), 100000);
    assert.equal(withRep.breakdown.gaj, baseSoldado.breakdown.gaj);
    assert.equal(withRep.breakdown.quinquenios, baseSoldado.breakdown.quinquenios);
    assert.equal(withRep.breakdown.sextaParte, baseSoldado.breakdown.sextaParte);
});

test('Entrega 1: IRRF militar — simplificado vs legal, empate, isenção, dependentes e fronteiras R$ 5.000,00 / R$ 7.350,00', () => {
    const baseParams: any = {
        agencyConfig: courtConfig,
        orgSlug: 'pmesp',
        competencia: '2026-12',
        periodo: 1,
        tabelaIR: '2026',
        cargo: 'praca',
        padrao: 'Soldado',
        dependents: 0,
        discounts: 0,
    };

    // Vitória simplificado (575,66 < 607,20).
    const simp = calculateMilitaryMonthlyIncomeTax(baseParams, 548251, 57566, 0);
    assert.equal(simp.memory.deducoes.metodoAplicado, 'simplificado');
    assert.equal(simp.memory.impostoRetido, 183.33);

    // Empate exato (607,20 === 607,20).
    const tie = calculateMilitaryMonthlyIncomeTax(baseParams, 600000, 60720, 0);
    assert.equal(tie.memory.deducoes.empateDeducoes, true);
    assert.equal(tie.memory.deducoes.metodoAplicado, 'legal');

    // Dependentes virando o jogo para deduções legais (500,00 + 189,59 = 689,59 > 607,20).
    const dep = calculateMilitaryMonthlyIncomeTax(baseParams, 600000, 50000, 18959);
    assert.equal(dep.memory.deducoes.metodoAplicado, 'legal');
    assert.equal(dep.memory.deducoes.total, 689.59);

    // Fronteiras R$ 5.000,00 (± R$ 0,01): redutor máximo 312,89 zera até 5.000,00; em 5.000,01 aplica faixa parcial (978,62 - 0,133145 × renda).
    const b4999 = calculateMilitaryMonthlyIncomeTax(baseParams, 499999, 0, 0);
    const b5000 = calculateMilitaryMonthlyIncomeTax(baseParams, 500000, 0, 0);
    const b5001 = calculateMilitaryMonthlyIncomeTax(baseParams, 500001, 0, 0);
    assert.equal(b4999.memory.impostoRetido, 0);
    assert.equal(b5000.memory.impostoRetido, 0);
    assert.equal(b5001.memory.redutorValor, 312.89);

    // Fronteiras R$ 7.350,00 (± R$ 0,01).
    const b7349 = calculateMilitaryMonthlyIncomeTax(baseParams, 734999, 0, 0);
    const b7350 = calculateMilitaryMonthlyIncomeTax(baseParams, 735000, 0, 0);
    const b7351 = calculateMilitaryMonthlyIncomeTax(baseParams, 735001, 0, 0);
    assert.equal(b7349.memory.redutorValor, 0.01);
    assert.equal(b7350.memory.redutorValor, 0);
    assert.equal(b7351.memory.redutorValor, 0);
});

test('Entrega 1: contrato de eventos simultâneos, remoção/desfazer, clonagem e reabertura sem recálculo', async () => {
    const simultaneous = normalizeMilitaryEvents('natalina_2', '2026-12', [
        { id: 'folha-2026-12', kind: 'folha_mensal', exerciseYear: 2026, referencePeriod: '2026-12', paymentDate: '2026-12-01', sourcePayer: 'estado_sp' },
        { id: 'folha-dup', kind: 'folha_mensal', exerciseYear: 2026, referencePeriod: '2026-12', paymentDate: '2026-12-01', sourcePayer: 'estado_sp' },
        { id: '13-acerto-2026', kind: 'decimo_acerto', exerciseYear: 2026, referencePeriod: '2026-12', paymentDate: '2026-12-20', sourcePayer: 'estado_sp', links: [{ targetEventId: '13-adiant-2026', relation: 'adiantamento_vinculado', amountPaid: 2500 }] },
        { id: 'ferias-2026-12', kind: 'ferias_terco', exerciseYear: 2026, referencePeriod: '2026-12', paymentDate: '2026-12-10', sourcePayer: 'estado_sp', links: [{ targetEventId: 'folha-2026-12', relation: 'referencia_base' }] },
    ]);
    assert.equal(simultaneous.filter(e => e.kind === 'folha_mensal').length, 1);
    assert.equal(simultaneous.length, 3);

    const removed = removeMilitaryEvent(simultaneous, 'ferias-2026-12');
    assert.equal(removed.length, 2);
    const restored = restoreMilitaryEvent(removed, simultaneous[2], 2);
    assert.equal(restored.length, 3);

    const clonedEvents = cloneMilitaryEventsForNewSimulation([...simultaneous, simultaneous[0]]);
    assert.equal(clonedEvents.length, 3);

    const res = await run({
        anoRef: 2026,
        mesRef: 'DEZEMBRO',
        cargo: 'praca',
        padrao: 'Soldado',
        military: {
            hazardPay: true,
            medicalAssistance: true,
            servicePeriods: 1,
            serviceOnHazard: false,
            functionCode: '',
            payMode: 'natalina_2',
            events: simultaneous,
            mealShift: '',
            mealShifts: 0,
        },
    });
    const eventsMemory = res.breakdown.militaryPayrollMemory?.events ?? [];
    assert.equal(eventsMemory.length, 3);
    assert.equal(eventsMemory.find(e => e.kind === 'folha_mensal')?.status, 'calculated');
    assert.equal(eventsMemory.find(e => e.kind === 'decimo_acerto')?.status, 'calculated');
    assert.equal(eventsMemory.find(e => e.kind === 'ferias_terco')?.status, 'not_calculated'); // Sem escolha de férias, fica sem valor.

    // Reabertura das 3 amostras anonimizadas preserva valores salvos sem recálculo automático.
    const fixture = JSON.parse(readText('tests/fixtures/pm-sp-anonymized-snapshots.json'));
    for (const item of fixture.snapshots) {
        const view = extractSavedMilitarySnapshotView(item.snapshot, item.resultRows, {
            liquido: item.expectedSummary.netSalary,
            totalBruto: item.expectedSummary.totalGross,
            totalDescontos: item.expectedSummary.totalDeductions,
        });
        assert.equal(view.totals.liquido, item.expectedSummary.netSalary);
        assert.equal(view.resultRows.length, item.resultRows.length);
        const clonedState = cloneMilitarySnapshotForNewSimulation(view.state, '2026-12');
        assert.ok(clonedState.military?.events?.length);
    }
});
