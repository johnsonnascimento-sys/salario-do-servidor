import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { withMilitaryDefaults } from '../src/services/agency/adapters/militaryStateToParams';
import { mapStateToAgencyParams } from '../src/services/agency/adapters/stateToParams';
import { AgencyCalculationEngine } from '../src/services/agency/engine/AgencyCalculationEngine';
import {
    resolveFiscalUnit,
    resolveUbvForCompetence,
    resolveUfespForCompetence,
} from '../src/services/agency/engine/modules/militaryFiscalUnits';
import { mapEffectiveConfigToCourtConfig } from '../src/services/config/mapEffectiveConfig';
import { INITIAL_STATE } from '../src/types';
import { extractSavedMilitarySnapshotView } from '../src/utils/militarySnapshot';
import { militaryEffectiveConfig } from './fixtures/militaryConfig';

const readText = (path: string) => readFileSync(path, 'utf8');
const ref = JSON.parse(readText('src/docs/pm-sp/CENARIOS_REFERENCIA.json'));
const ceilingSql = readText('supabase/migrations/20261224190000_pm_sp_abate_teto.sql');
const ceilingRules = JSON.parse(ceilingSql.match(/\$rules\$([\s\S]*?)\$rules\$/)![1]);
const ceilingActivation = JSON.parse(ceilingSql.match(/\$activation\$([\s\S]*?)\$activation\$/)![1]);

const baseEffective = militaryEffectiveConfig(readText);
const courtConfig = mapEffectiveConfigToCourtConfig({
    ...baseEffective,
    abate_teto_rules: ceilingRules,
    abate_teto_activation: ceilingActivation,
} as any);
const rules = courtConfig.militaryPayroll!;
const engine = new AgencyCalculationEngine();
const cents = (v: number) => Math.round(v * 100);

async function run(patch: Record<string, any>) {
    const state = withMilitaryDefaults({ ...INITIAL_STATE, ...patch }, courtConfig);
    const params = mapStateToAgencyParams(state, courtConfig.orgSlug!, courtConfig);
    return engine.calculateTotal(params);
}

test('Entrega 2: unidades fiscais (UFESP e UBV) — mudança de ano, ausência e sobreposição', () => {
    const ufesp2026 = resolveUfespForCompetence(rules, '2026-12');
    assert.equal(ufesp2026.value, 38.42);
    assert.equal(ufesp2026.pendingCheck, false);

    const ufesp2027 = resolveUfespForCompetence(rules, '2027-01');
    assert.equal(ufesp2027.value, 40.07);
    assert.equal(ufesp2027.pendingCheck, false);
    assert.equal(ufesp2027.pendingId, undefined);

    // Não retroage valor de 2026 para 07–12/2025: valor próprio.
    for (const month of ['2025-07', '2025-12']) {
        const unit = resolveUfespForCompetence(rules, month);
        assert.deepEqual([unit.value, unit.pendingCheck], [37.02, false]);
    }
    assert.throws(() => resolveUfespForCompetence(rules, '2025-06'), /não há versão cadastrada/);

    // Valor cadastrado sem o ato lido continua sinalizado.
    const unread = resolveFiscalUnit({ label: 'UFESP', versions: [
        { valid_from: '2028-01-01', valid_to: '2028-12-31', value: 41, source: 'https://example.org/1', pending_check: true, pending_id: 'P-XX' },
    ] }, '2028-01', 'UFESP');
    assert.deepEqual([unread.pendingCheck, unread.pendingId], [true, 'P-XX']);

    // UBV versionada separadamente da UFESP desde 07/2025.
    assert.equal(resolveUbvForCompetence(rules, '2025-07').value, 126.71);
    assert.equal(resolveUbvForCompetence(rules, '2026-12').value, 126.71);
    assert.equal(resolveUbvForCompetence(rules, '2027-01').value, 126.71);
    assert.throws(() => resolveUbvForCompetence(rules, '2025-06'), /não há versão cadastrada/);

    // Sobreposição de vigências é recusada.
    assert.throws(
        () => resolveFiscalUnit(
            {
                label: 'UFESP',
                versions: [
                    { valid_from: '2026-01-01', valid_to: '2026-12-31', value: 38.42, source: 'https://example.org/1' },
                    { valid_from: '2026-06-01', valid_to: '2027-06-01', value: 40.07, source: 'https://example.org/2' },
                ],
            },
            '2026-08',
            'UFESP',
        ),
        /sobreposição de vigências/,
    );
});

test('Entrega 2: DEJEM — 0/1/2/4/8/10/11 turnos, precisão decimal, afastamentos e 6 cenários § 8.2', async () => {
    // Conciliação exata dos 6 cenários de DEJEM do § 8.2 (Soldado 5a, 2026-12, sem dependentes).
    for (const d of ref.cenariosDejem) {
        const res = await run({
            anoRef: 2026,
            mesRef: 'DEZEMBRO',
            cargo: 'praca',
            padrao: 'Soldado',
            dependentes: 0,
            military: {
                hazardPay: true,
                hazardDegree: 'maximo',
                medicalAssistance: true,
                servicePeriods: 1,
                serviceOnHazard: false,
                functionCode: '',
                payMode: 'mensal',
                dutyShifts: d.turnos,
                mealShift: '',
                mealShifts: 0,
            },
        });
        const e = d.esperadoPlanoV33;
        assert.deepEqual(
            [
                res.totalGross,
                res.breakdown.pss,
                res.breakdown.cbpm,
                res.breakdown.irrf,
                res.netSalary,
            ],
            [e.brutoTotal, e.spprev, e.cbpm, e.irrf, e.liquido],
            `DEJEM § 8.2 divergiu em ${d.id}`,
        );
        if (d.turnos > 0) {
            const impact = res.incomeTaxMemory?.mensal?.dejemImpact;
            assert.ok(impact, `dejemImpact ausente em ${d.id}`);
            assert.equal(impact!.acrescimoIrrf, e.deltaIrrf);
            assert.equal(impact!.ganhoLiquidoIncremental, e.deltaLiquido);
            // Sem segundo desconto: totalDeductions = spprev + cbpm + irrf mensal.
            assert.equal(
                cents(res.totalDeductions),
                cents(res.breakdown.pss!) + cents(res.breakdown.cbpm!) + cents(res.breakdown.irrf!),
                `desconto duplicado em ${d.id}`,
            );
        }
    }

    // 10 turnos de oficial = R$ 3.688,32 (arredondamento exato no fechamento do período).
    const officer10 = await run({
        anoRef: 2026,
        mesRef: 'DEZEMBRO',
        cargo: 'oficial',
        padrao: 'Coronel',
        military: {
            hazardPay: true,
            medicalAssistance: true,
            servicePeriods: 0,
            serviceOnHazard: false,
            functionCode: '',
            payMode: 'mensal',
            dutyShifts: 10,
            mealShift: '',
            mealShifts: 0,
        },
    });
    assert.equal(officer10.breakdown.militaryPayrollMemory?.duty?.dejemGrossAmount, 3688.32);

    // 11 turnos recusado.
    await assert.rejects(
        run({
            anoRef: 2026,
            mesRef: 'DEZEMBRO',
            cargo: 'praca',
            padrao: 'Soldado',
            military: { hazardPay: true, medicalAssistance: true, servicePeriods: 1, serviceOnHazard: false, functionCode: '', payMode: 'mensal', dutyShifts: 11, mealShift: '', mealShifts: 0 },
        }),
        /até 10/,
    );

    // Afastamento comum veda DEJEM; licença-prêmio permite.
    await assert.rejects(
        run({
            anoRef: 2026,
            mesRef: 'DEZEMBRO',
            cargo: 'praca',
            padrao: 'Soldado',
            military: { hazardPay: true, medicalAssistance: true, servicePeriods: 1, serviceOnHazard: false, functionCode: '', payMode: 'mensal', dutyShifts: 1, dutyLeaveStatus: 'outro_afastamento', mealShift: '', mealShifts: 0 },
        }),
        /licença-prêmio/,
    );
    const premio = await run({
        anoRef: 2026,
        mesRef: 'DEZEMBRO',
        cargo: 'praca',
        padrao: 'Soldado',
        military: { hazardPay: true, medicalAssistance: true, servicePeriods: 1, serviceOnHazard: false, functionCode: '', payMode: 'mensal', dutyShifts: 1, dutyLeaveStatus: 'licenca_premio', mealShift: '', mealShifts: 0 },
    });
    assert.equal(premio.breakdown.militaryPayrollMemory?.duty?.dejemGrossAmount, 307.36);

    // Janela de pagamento até o 2º mês seguinte ao serviço.
    const validLag = await run({
        anoRef: 2026,
        mesRef: 'DEZEMBRO',
        cargo: 'praca',
        padrao: 'Soldado',
        military: { hazardPay: true, medicalAssistance: true, servicePeriods: 1, serviceOnHazard: false, functionCode: '', payMode: 'mensal', dutyShifts: 1, dutyServiceCompetence: '2026-10', mealShift: '', mealShifts: 0 },
    });
    assert.equal(validLag.breakdown.militaryPayrollMemory?.duty?.dejemServiceCompetence, '2026-10');
    await assert.rejects(
        run({
            anoRef: 2026,
            mesRef: 'DEZEMBRO',
            cargo: 'praca',
            padrao: 'Soldado',
            military: { hazardPay: true, medicalAssistance: true, servicePeriods: 1, serviceOnHazard: false, functionCode: '', payMode: 'mensal', dutyShifts: 1, dutyServiceCompetence: '2026-09', mealShift: '', mealShifts: 0 },
        }),
        /janela de crédito excedida/,
    );

    // Exceção individual judicial afasta IRRF e sinaliza no resultado.
    const exempt = await run({
        anoRef: 2026,
        mesRef: 'DEZEMBRO',
        cargo: 'praca',
        padrao: 'Soldado',
        military: { hazardPay: true, medicalAssistance: true, servicePeriods: 1, serviceOnHazard: false, functionCode: '', payMode: 'mensal', dutyShifts: 10, dutyTaxExemptJudicial: true, mealShift: '', mealShifts: 0 },
    });
    assert.equal(exempt.breakdown.irrf, 390.74);
    assert.equal(exempt.incomeTaxMemory?.mensal?.dejemImpact?.excecaoJudicial, true);
    assert.equal(exempt.netSalary, 7938.55);

    // Reabertura de snapshot salvo antes da Entrega 2 preserva valores sem recálculo automático.
    const fixture = JSON.parse(readText('tests/fixtures/pm-sp-anonymized-snapshots.json'));
    const legacyDejem = fixture.snapshots.find((s: any) => s.id === 'snapshot_natalina2_dejem_soldado_5');
    const view = extractSavedMilitarySnapshotView(legacyDejem.snapshot, legacyDejem.resultRows, {
        liquido: legacyDejem.expectedSummary.netSalary,
        totalBruto: legacyDejem.expectedSummary.totalGross,
        totalDescontos: legacyDejem.expectedSummary.totalDeductions,
    });
    assert.equal(view.totals.liquido, legacyDejem.expectedSummary.netSalary);
});

test('Entrega 2: Atividade Delegada — valor informado, limites 8h/80h (12h/96h local) e Capital SP', async () => {
    // Capital SP — 80 h UFESP 2026: praça (3.073,60 / 3.688,32 / 3.995,68 / 4.610,40)
    // e oficial (3.688,32 / 4.425,98 / 4.794,82 / 5.532,48).
    const cases: Array<['praca' | 'oficial', 'comum' | 'noturna' | 'estrategica' | 'simultanea', number]> = [
        ['praca', 'comum', 3073.60],
        ['praca', 'noturna', 3688.32],
        ['praca', 'estrategica', 3995.68],
        ['praca', 'simultanea', 4610.40],
        ['oficial', 'comum', 3688.32],
        ['oficial', 'noturna', 4425.98],
        ['oficial', 'estrategica', 4794.82],
        ['oficial', 'simultanea', 5532.48],
    ];
    for (const [cargo, kind, expected] of cases) {
        const res = await run({
            anoRef: 2026,
            mesRef: 'DEZEMBRO',
            cargo,
            padrao: cargo === 'oficial' ? 'Capitão' : 'Soldado',
            military: {
                hazardPay: true,
                medicalAssistance: true,
                servicePeriods: 0,
                serviceOnHazard: false,
                functionCode: '',
                payMode: 'mensal',
                mealShift: '',
                mealShifts: 0,
                delegatedAgreements: [{
                    municipality: 'São Paulo (Capital)',
                    municipalityCode: '3550308',
                    sourcePayer: 'Prefeitura SP',
                    mode: 'capital_sp',
                    capitalHours: { [kind]: 80 },
                }],
            },
        });
        assert.equal(res.breakdown.militaryPayrollMemory?.duty?.delegatedSummary?.totalCredit, expected, `${cargo} ${kind}`);
    }

    // Impede aplicação da tabela da Capital SP a outro município.
    await assert.rejects(
        run({
            anoRef: 2026,
            mesRef: 'DEZEMBRO',
            cargo: 'praca',
            padrao: 'Soldado',
            military: {
                hazardPay: true, medicalAssistance: true, servicePeriods: 0, serviceOnHazard: false, functionCode: '', payMode: 'mensal', mealShift: '', mealShifts: 0,
                delegatedAgreements: [{ municipality: 'Campinas', municipalityCode: '3509502', mode: 'capital_sp', capitalHours: { comum: 10 } }],
            },
        }),
        /não pode ser aplicada a outro município/,
    );

    // Soma de horas entre convênios: 8h/dia e 80h/mês; 12h/96h só com regra local confirmada.
    await assert.rejects(
        run({
            anoRef: 2026,
            mesRef: 'DEZEMBRO',
            cargo: 'praca',
            padrao: 'Soldado',
            military: {
                hazardPay: true, medicalAssistance: true, servicePeriods: 0, serviceOnHazard: false, functionCode: '', payMode: 'mensal', mealShift: '', mealShifts: 0,
                delegatedAgreements: [
                    { municipality: 'Município A', mode: 'informed', informedAmount: 1000, dailyHours: 8, monthlyHours: 50 },
                    { municipality: 'Município B', mode: 'informed', informedAmount: 800, dailyHours: 8, monthlyHours: 40 },
                ],
            },
        }),
        /80 h\/mês/,
    );
    const extended = await run({
        anoRef: 2026,
        mesRef: 'DEZEMBRO',
        cargo: 'praca',
        padrao: 'Soldado',
        military: {
            hazardPay: true, medicalAssistance: true, servicePeriods: 0, serviceOnHazard: false, functionCode: '', payMode: 'mensal', mealShift: '', mealShifts: 0,
            delegatedAgreements: [
                { municipality: 'Município A', mode: 'informed', informedAmount: 1000, dailyHours: 12, monthlyHours: 50, localRuleExtendedConfirmed: true },
                { municipality: 'Município B', mode: 'informed', informedAmount: 800, dailyHours: 12, monthlyHours: 46, localRuleExtendedConfirmed: true },
            ],
        },
    });
    assert.equal(extended.breakdown.militaryPayrollMemory?.duty?.delegatedSummary?.totalMonthlyHours, 96);
    assert.equal(extended.breakdown.militaryPayrollMemory?.duty?.delegatedSummary?.totalCredit, 1800);
});

test('Entrega 2: auxílio-alimentação, diária combinada (≤ 30 UFESPs) e conflitos por turno', async () => {
    // Auxílio-alimentação: R$ 9.220,80 passa; R$ 9.220,81 não passa; desconhecido fica pendente; 21 × 12 = 252,00.
    const eligible = await run({
        anoRef: 2026,
        mesRef: 'DEZEMBRO',
        cargo: 'oficial',
        padrao: 'Coronel', // Não bloqueia pelo posto!
        military: {
            hazardPay: true, medicalAssistance: true, servicePeriods: 0, serviceOnHazard: false, functionCode: '', payMode: 'mensal', mealShift: '', mealShifts: 0,
            foodAllowanceDays: 21,
            foodAllowancePriorMonthGross: 9220.80,
        },
    });
    assert.equal(eligible.breakdown.militaryPayrollMemory?.duty?.foodAllowance?.status, 'eligible');
    assert.equal(eligible.breakdown.militaryPayrollMemory?.duty?.foodAllowance?.credit, 252.00);
    assert.equal(eligible.totalBenefits, 252.00);

    const ineligible = await run({
        anoRef: 2026,
        mesRef: 'DEZEMBRO',
        cargo: 'praca',
        padrao: 'Soldado',
        military: {
            hazardPay: true, medicalAssistance: true, servicePeriods: 0, serviceOnHazard: false, functionCode: '', payMode: 'mensal', mealShift: '', mealShifts: 0,
            foodAllowanceDays: 21,
            foodAllowancePriorMonthGross: 9220.81,
        },
    });
    assert.equal(ineligible.breakdown.militaryPayrollMemory?.duty?.foodAllowance?.status, 'ineligible_income');
    assert.equal(ineligible.breakdown.militaryPayrollMemory?.duty?.foodAllowance?.credit, 0);

    const pending = await run({
        anoRef: 2026,
        mesRef: 'DEZEMBRO',
        cargo: 'praca',
        padrao: 'Soldado',
        military: {
            hazardPay: true, medicalAssistance: true, servicePeriods: 0, serviceOnHazard: false, functionCode: '', payMode: 'mensal', mealShift: '', mealShifts: 0,
            foodAllowanceDays: 21,
            foodAllowancePriorMonthGross: null,
        },
    });
    assert.equal(pending.breakdown.militaryPayrollMemory?.duty?.foodAllowance?.status, 'pending_income');
    assert.equal(pending.breakdown.militaryPayrollMemory?.duty?.foodAllowance?.credit, 0);

    // 0 dias não gera crédito.
    const zeroDays = await run({
        anoRef: 2026,
        mesRef: 'DEZEMBRO',
        cargo: 'praca',
        padrao: 'Soldado',
        military: {
            hazardPay: true, medicalAssistance: true, servicePeriods: 0, serviceOnHazard: false, functionCode: '', payMode: 'mensal', mealShift: '', mealShifts: 0,
            foodAllowanceDays: 0,
            foodAllowancePriorMonthGross: 5000,
        },
    });
    assert.equal(zeroDays.breakdown.militaryPayrollMemory?.duty?.foodAllowance, undefined);

    // Diária de alimentação: múltiplas faixas respeitando 30 UFESPs/mês (1.152,60 em 2026).
    const combined2026 = await run({
        anoRef: 2026,
        mesRef: 'DEZEMBRO',
        cargo: 'praca',
        padrao: 'Soldado',
        military: {
            hazardPay: true, medicalAssistance: true, servicePeriods: 0, serviceOnHazard: false, functionCode: '', payMode: 'mensal', mealShift: '', mealShifts: 0,
            mealShiftCounts: { '8-12': 10, '12-18': 4, '18-24': 4 }, // 10 + 8 + 12 = 30 UFESPs
        },
    });
    assert.equal(combined2026.breakdown.militaryPayrollMemory?.duty?.mealSummary?.totalUnits, 30);
    assert.equal(combined2026.totalBenefits, 1152.60);

    await assert.rejects(
        run({
            anoRef: 2026,
            mesRef: 'DEZEMBRO',
            cargo: 'praca',
            padrao: 'Soldado',
            military: {
                hazardPay: true, medicalAssistance: true, servicePeriods: 0, serviceOnHazard: false, functionCode: '', payMode: 'mensal', mealShift: '', mealShifts: 0,
                mealShiftCounts: { '8-12': 11, '12-18': 4, '18-24': 4 }, // 31 UFESPs
            },
        }),
        /teto combinado mensal excedido/,
    );

    // Vedações: alimentação fornecida e diária de diligência.
    await assert.rejects(
        run({
            anoRef: 2026, mesRef: 'DEZEMBRO', cargo: 'praca', padrao: 'Soldado',
            military: { hazardPay: true, medicalAssistance: true, servicePeriods: 0, serviceOnHazard: false, functionCode: '', payMode: 'mensal', mealShift: '', mealShifts: 0, mealShiftCounts: { '8-12': 1 }, mealProvided: true },
        }),
        /alimentação fornecida/,
    );
    await assert.rejects(
        run({
            anoRef: 2026, mesRef: 'DEZEMBRO', cargo: 'praca', padrao: 'Soldado',
            military: { hazardPay: true, medicalAssistance: true, servicePeriods: 0, serviceOnHazard: false, functionCode: '', payMode: 'mensal', mealShift: '', mealShifts: 0, mealShiftCounts: { '8-12': 1 }, mealTravelAllowanceConflict: true },
        }),
        /diária de diligência/,
    );

    // Conflito por turno: DEJEM + alimentação no mesmo (data, turno) bloqueado; distintos permitidos.
    await assert.rejects(
        run({
            anoRef: 2026, mesRef: 'DEZEMBRO', cargo: 'praca', padrao: 'Soldado',
            military: {
                hazardPay: true, medicalAssistance: true, servicePeriods: 0, serviceOnHazard: false, functionCode: '', payMode: 'mensal', mealShift: '', mealShifts: 0,
                dutyShifts: 1,
                mealShiftCounts: { '8-12': 1 },
                shiftRecords: [
                    { id: 'r1', date: '2026-12-05', shift: 'diurno', kind: 'dejem' },
                    { id: 'r2', date: '2026-12-05', shift: 'diurno', kind: 'diaria_alimentacao' },
                ],
            },
        }),
        /Conflito de turno/,
    );
    const distinct = await run({
        anoRef: 2026, mesRef: 'DEZEMBRO', cargo: 'praca', padrao: 'Soldado',
        military: {
            hazardPay: true, medicalAssistance: true, servicePeriods: 0, serviceOnHazard: false, functionCode: '', payMode: 'mensal', mealShift: '', mealShifts: 0,
            dutyShifts: 1,
            mealShiftCounts: { '8-12': 1 },
            shiftRecords: [
                { id: 'r1', date: '2026-12-05', shift: 'diurno', kind: 'dejem' },
                { id: 'r2', date: '2026-12-06', shift: 'diurno', kind: 'diaria_alimentacao' },
            ],
        },
    });
    assert.equal(distinct.breakdown.militaryPayrollMemory?.duty?.shiftConflicts?.status, 'ok');

    // Apenas totais agregados: exige discriminação.
    const aggregate = await run({
        anoRef: 2026, mesRef: 'DEZEMBRO', cargo: 'praca', padrao: 'Soldado',
        military: {
            hazardPay: true, medicalAssistance: true, servicePeriods: 0, serviceOnHazard: false, functionCode: '', payMode: 'mensal', mealShift: '', mealShifts: 0,
            dutyShifts: 2,
            mealShiftCounts: { '8-12': 2 },
        },
    });
    assert.equal(aggregate.breakdown.militaryPayrollMemory?.duty?.shiftConflicts?.status, 'requires_discrimination');
});
