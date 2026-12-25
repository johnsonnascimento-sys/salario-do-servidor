import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { mapEffectiveConfigToCourtConfig } from '../src/services/config/mapEffectiveConfig';
import { AgencyCalculationEngine } from '../src/services/agency/engine/AgencyCalculationEngine';
import { inspectSavedMilitarySnapshotConflicts } from '../src/utils/militarySnapshot';
import { militaryEffectiveConfig } from './fixtures/militaryConfig';

const read = (path: string) => readFileSync(path, 'utf8');
const rawConfig = militaryEffectiveConfig(read);
const config = mapEffectiveConfigToCourtConfig(rawConfig as any);
const engine = new AgencyCalculationEngine();

const cargoOf = (padrao: string) => {
    if (['Comandante-Geral', 'Coronel', 'Tenente-Coronel', 'Major', 'Capitão', '1º Tenente', '2º Tenente'].includes(padrao)) return 'oficial';
    if (padrao.startsWith('Aspirante') || padrao.startsWith('Aluno-Oficial')) return 'praca_especial';
    return 'praca';
};

const calc = (padrao: string, extra: Record<string, any> = {}) =>
    engine.calculateTotal({
        agencyConfig: config,
        orgSlug: 'pmesp',
        competencia: extra.competencia ?? '2026-12',
        periodo: extra.periodo ?? 1,
        tabelaIR: '2026',
        cargo: cargoOf(padrao),
        padrao,
        dependents: 0,
        discounts: 0,
        rubricasExtras: [],
        tipoCalculo: 'comum',
        manualFerias: false,
        ferias1_3: 0,
        ...extra,
    } as any);

async function main() {
    // --- 3A · Compensação Orgânica / Aviação Policial (CAvPM) ---
    // Inacumulável com insalubridade (inclusive com grau mínimo/médio/máximo)
    await assert.rejects(
        calc('Soldado', {
            militaryHazardDegree: 'minimo',
            militaryOrganicCompensation: {
                active: true, role: 'piloto', phase: 'aquisicao_inicial',
                grantAct: 'BG 10/2026', annualCycle: '2026-01/2026-12', currentCycleHours: 50,
            },
        }),
        /inacumulável/,
    );
    // Soldado 40% (R$ 1.988,89) e 20% (R$ 994,44), sem insalubridade
    const sol40 = await calc('Soldado', {
        militaryHazardDegree: 'none',
        militaryServicePeriods: 1,
        militaryOrganicCompensation: {
            active: true, role: 'piloto', phase: 'aquisicao_inicial',
            grantAct: 'BG 10/2026', annualCycle: '2026-01/2026-12', currentCycleHours: 50,
        },
    });
    const solBase = await calc('Soldado', { militaryHazardDegree: 'none', militaryServicePeriods: 1 });
    assert.equal(sol40.breakdown.militaryPayrollMemory.entrega3.organicCompensation.amount, 1988.89);
    // Sem reflexo em ATS e sexta-parte
    assert.equal(sol40.breakdown.quinquenios, solBase.breakdown.quinquenios);
    assert.equal(sol40.breakdown.sextaParte, solBase.breakdown.sextaParte);
    // Integra SPPREV, CBPM e IRRF
    assert.equal(sol40.breakdown.pss, Math.round((solBase.totalGross + 1988.89) * 0.105 * 100) / 100);
    assert.equal(sol40.breakdown.cbpm, Math.round((solBase.totalGross + 1988.89) * 0.02 * 100) / 100);
    assert.ok(sol40.breakdown.irrf > solBase.breakdown.irrf);
    assert.equal(sol40.breakdown.militaryPayrollMemory.entrega3.organicCompensation.eligibleForThirteenthVariable, true);
    assert.equal(sol40.breakdown.militaryPayrollMemory.entrega3.organicCompensation.incorporationGenerated, false);

    const sol20 = await calc('Soldado', {
        militaryHazardDegree: 'none',
        militaryOrganicCompensation: {
            active: true, role: 'aprendizagem', phase: 'aquisicao_inicial',
            grantAct: 'BG 11/2026', annualCycle: '2026-01/2026-12', currentCycleHours: 30,
        },
    });
    assert.equal(sol20.breakdown.militaryPayrollMemory.entrega3.organicCompensation.amount, 994.44);

    // 3 momentos do ciclo anual: aquisição < 50h, manutenção com ciclo anterior cumprido, cessação
    const notAcquired = await calc('Soldado', {
        militaryHazardDegree: 'none',
        militaryOrganicCompensation: {
            active: true, role: 'piloto', phase: 'aquisicao_inicial',
            grantAct: 'BG 10/2026', annualCycle: '2026-01/2026-12', currentCycleHours: 49,
        },
    });
    assert.equal(notAcquired.breakdown.militaryPayrollMemory.entrega3.organicCompensation.status, 'not_acquired');
    assert.equal(notAcquired.breakdown.militaryPayrollMemory.entrega3.organicCompensation.amount, 0);

    await assert.rejects(
        calc('Soldado', {
            militaryHazardDegree: 'none',
            militaryOrganicCompensation: {
                active: true, role: 'piloto', phase: 'aquisicao_inicial',
                grantAct: '', annualCycle: '2026-01/2026-12', currentCycleHours: 60,
            },
        }),
        /ato oficial/,
    );

    const maintenance = await calc('Soldado', {
        militaryHazardDegree: 'none',
        militaryOrganicCompensation: {
            active: true, role: 'piloto', phase: 'manutencao',
            grantAct: 'BG 10/2025', annualCycle: '2026-01/2026-12', previousCycleHours: 52, currentCycleHours: 5,
        },
    });
    assert.equal(maintenance.breakdown.militaryPayrollMemory.entrega3.organicCompensation.status, 'active');
    assert.equal(maintenance.breakdown.militaryPayrollMemory.entrega3.organicCompensation.amount, 1988.89);

    const ceased = await calc('Soldado', {
        competencia: '2027-01',
        militaryHazardDegree: 'none',
        militaryOrganicCompensation: {
            active: true, role: 'piloto', phase: 'cessacao',
            grantAct: 'BG 10/2025', annualCycle: '2026-01/2026-12', nextCycleStart: '2027-01', previousCycleHours: 35,
        },
    });
    assert.equal(ceased.breakdown.militaryPayrollMemory.entrega3.organicCompensation.status, 'ceased');
    assert.equal(ceased.breakdown.militaryPayrollMemory.entrega3.organicCompensation.amount, 0);
    assert.equal(ceased.breakdown.insalubridade, 0);

    // Conflito na reabertura sem apagar dados
    const reopenedConflicts = inspectSavedMilitarySnapshotConflicts({
        military: {
            hazardPay: true, hazardDegree: 'maximo', medicalAssistance: true, servicePeriods: 0,
            serviceOnHazard: false, functionCode: '', payMode: 'mensal', mealShift: '', mealShifts: 0,
            organicCompensation: {
                active: true, role: 'piloto', phase: 'manutencao',
                grantAct: 'BG 10/2025', annualCycle: '2026-01/2026-12', previousCycleHours: 60,
            },
        },
    });
    assert.equal(reopenedConflicts.length, 1);
    assert.equal(reopenedConflicts[0].code, 'AVIATION_HAZARD_CONFLICT');
    console.log('3A · Compensação Orgânica (CAvPM) OK.');

    // --- 3B · Gratificações de Representação ---
    const execRep = await calc('Soldado', {
        militaryServicePeriods: 1,
        militaryRepresentations: [
            { id: 'r1', organ: 'executivo', kind: 'funcao_atual', act: 'DOE 01/2026', periodStart: '2026-01-01', mode: 'automatic', executiveGroup: 'III', spprevIncluded: false },
            { id: 'r2', organ: 'executivo', kind: 'funcao_atual', act: 'DOE 02/2026', periodStart: '2026-01-01', mode: 'automatic', executiveGroup: 'VII', spprevIncluded: false },
            { id: 'r3', organ: 'executivo', kind: 'funcao_atual', act: 'DOE 03/2026', periodStart: '2026-01-01', mode: 'automatic', executiveGroup: 'VIII', spprevIncluded: false },
        ],
    });
    const repItems = execRep.breakdown.militaryPayrollMemory.entrega3.representation.items;
    assert.deepEqual(repItems.map((i: any) => i.amount), [1634.56, 1054.23, 843.89]);
    // Nunca incide RETP e sempre exclui da CBPM
    const sol5 = await calc('Soldado', { militaryServicePeriods: 1 });
    assert.equal(execRep.breakdown.gaj, sol5.breakdown.gaj);
    assert.equal(execRep.breakdown.cbpm, sol5.breakdown.cbpm);
    assert.equal(execRep.breakdown.quinquenios, sol5.breakdown.quinquenios);
    assert.equal(execRep.breakdown.pss, sol5.breakdown.pss);

    // GRI incorporada até 13/11/2019 reflete em ATS, mas continua excluída da CBPM
    const gri = await calc('Soldado', {
        militaryServicePeriods: 1,
        militaryRepresentations: [
            { id: 'g1', organ: 'executivo', kind: 'decimos_incorporados', act: 'DOE 2018', periodStart: '2018-01-01', mode: 'informed', informedAmount: 1000, tenths: 5, incorporationDate: '2018-10-01', spprevIncluded: true },
        ],
    });
    assert.equal(gri.breakdown.quinquenios, Math.round((sol5.breakdown.vencimento + sol5.breakdown.gaj + 1000) * 0.05 * 100) / 100);
    assert.equal(gri.breakdown.cbpm, Math.round((sol5.breakdown.vencimento + sol5.breakdown.gaj + sol5.breakdown.insalubridade + gri.breakdown.quinquenios) * 0.02 * 100) / 100);

    // Bloqueio de novas incorporações pós-nov/2019
    await assert.rejects(
        calc('Soldado', {
            militaryRepresentations: [
                { id: 'g2', organ: 'executivo', kind: 'decimos_incorporados', act: 'DOE 2024', periodStart: '2024-01-01', mode: 'informed', informedAmount: 500, tenths: 1, incorporationDate: '2024-05-01', spprevIncluded: true },
            ],
        }),
        /2019-11-13/,
    );

    // MPSP: automático só desde 08/2026 (Fase 2, encerra a P-02); antes disso, valor informado
    await assert.rejects(
        calc('Capitão', {
            competencia: '2026-07',
            militaryRepresentations: [
                { id: 'm1', organ: 'mpsp', kind: 'funcao_atual', act: 'PGJ 2026', periodStart: '2026-07-01', mode: 'automatic', spprevIncluded: false },
            ],
        }),
        /sem tabela cadastrada para 2026-07/,
    );
    const mpspOk = await calc('Capitão', {
        militaryRepresentations: [
            { id: 'm2', organ: 'mpsp', kind: 'funcao_atual', act: 'PGJ 2026', periodStart: '2026-08-01', mode: 'informed', informedAmount: 7598.80, spprevIncluded: false },
        ],
    });
    assert.equal(mpspOk.breakdown.militaryPayrollMemory.entrega3.representation.items[0].pendingId, undefined);
    assert.equal(mpspOk.breakdown.cbpm, (await calc('Capitão')).breakdown.cbpm);

    // GAM Prefeitura SP: 2026-05 ok, 2026-11+ bloqueada (P-03), Aluno-Soldado não presumido
    const gamMay = await calc('Capitão', {
        competencia: '2026-05',
        militaryRepresentations: [
            { id: 'gam1', organ: 'gam_pmsp', kind: 'funcao_atual', act: 'PMSP 2026', periodStart: '2026-05-01', mode: 'automatic' },
        ],
    });
    assert.equal(gamMay.breakdown.militaryPayrollMemory.entrega3.representation.items[0].amount, 8703.98);
    assert.equal(gamMay.breakdown.militaryPayrollMemory.entrega3.representation.items[0].inCbpm, 'NC');

    await assert.rejects(
        calc('Capitão', {
            competencia: '2026-11',
            militaryRepresentations: [
                { id: 'gam2', organ: 'gam_pmsp', kind: 'funcao_atual', act: 'PMSP 2026', periodStart: '2026-11-01', mode: 'automatic' },
            ],
        }),
        /P-03/,
    );
    await assert.rejects(
        calc('Aluno-Soldado', {
            competencia: '2026-05',
            militaryRepresentations: [
                { id: 'gam3', organ: 'gam_pmsp', kind: 'funcao_atual', act: 'PMSP 2026', periodStart: '2026-05-01', mode: 'automatic' },
            ],
        }),
        /não presumida/,
    );
    console.log('3B · Gratificações de Representação OK.');

    // --- 3C · Aulas, Bancas e Comissões (P-04) ---
    const cspMar = await calc('Soldado', {
        competencia: '2026-03', periodo: 0,
        militaryTeachingClasses: [{ id: 'a1', date: '2026-03-10', courseName: 'CSP', level: 'csp', hours: 1, designationAct: 'BG 01/2026' }],
    });
    assert.equal(cspMar.breakdown.militaryPayrollMemory.entrega3.teachingAndExams.classes.items[0].amount, 323.65);

    const cspApr = await calc('Soldado', {
        competencia: '2026-04', periodo: 1,
        militaryTeachingClasses: [{ id: 'a2', date: '2026-04-10', courseName: 'CSP', level: 'csp', hours: 1, designationAct: 'BG 02/2026' }],
    });
    assert.equal(cspApr.breakdown.militaryPayrollMemory.entrega3.teachingAndExams.classes.items[0].amount, 356.02);

    // 10 h/a de 1% sobre R$ 7.911,55 = R$ 791,16 (política decimal exata)
    const tenHours = await calc('Soldado', {
        competencia: '2026-04', periodo: 1,
        militaryTeachingClasses: [{ id: 'a3', date: '2026-04-15', courseName: 'CFSD', level: 'cfsd', hours: 10, designationAct: 'BG 03/2026' }],
    });
    assert.equal(tenHours.breakdown.militaryPayrollMemory.entrega3.teachingAndExams.classes.totalAmount, 791.16);

    // Soma semanal: 6 + 5 na mesma semana deve falhar; 5 semanas distintas de 10 h/a passam (sem teto mensal artificial de 40 h/a)
    await assert.rejects(
        calc('Soldado', {
            militaryTeachingClasses: [
                { id: 'w1', date: '2026-12-07', courseName: 'CFSD', level: 'cfsd', hours: 6, designationAct: 'BG 1' },
                { id: 'w2', date: '2026-12-09', courseName: 'CFSD', level: 'cfsd', hours: 5, designationAct: 'BG 2' },
            ],
        }),
        /semanal/,
    );
    const fiveWeeks = await calc('Soldado', {
        militaryTeachingClasses: [
            { id: 's1', date: '2026-11-30', courseName: 'CFSD', level: 'cfsd', hours: 10, designationAct: 'BG 1' },
            { id: 's2', date: '2026-12-07', courseName: 'CFSD', level: 'cfsd', hours: 10, designationAct: 'BG 2' },
            { id: 's3', date: '2026-12-14', courseName: 'CFSD', level: 'cfsd', hours: 10, designationAct: 'BG 3' },
            { id: 's4', date: '2026-12-21', courseName: 'CFSD', level: 'cfsd', hours: 10, designationAct: 'BG 4' },
            { id: 's5', date: '2026-12-28', courseName: 'CFSD', level: 'cfsd', hours: 10, designationAct: 'BG 5' },
        ],
    });
    assert.equal(fiveWeeks.breakdown.militaryPayrollMemory.entrega3.teachingAndExams.classes.totalHours, 50);

    // Bancas e comissões: exigem designação do Comandante-Geral, 10 vs 11 h/a, bloqueio de duplicação e isolamento de incidências
    await assert.rejects(
        calc('Capitão', {
            militaryExamBoards: [{ id: 'b1', date: '2026-12-10', examName: 'CFO', designationId: 'D1', commanderGeneralDesignation: '', level: 'csp', hours: 10 }],
        }),
        /Comandante-Geral/,
    );
    await assert.rejects(
        calc('Capitão', {
            militaryExamBoards: [{ id: 'b2', date: '2026-12-10', examName: 'CFO', designationId: 'D1', commanderGeneralDesignation: 'BG 99', level: 'csp', hours: 11 }],
        }),
        /10 h\/a/,
    );
    await assert.rejects(
        calc('Capitão', {
            militaryExamBoards: [{ id: 'b3', date: '2026-12-10', examName: 'CFO', designationId: 'D1', commanderGeneralDesignation: 'BG 99', level: 'csp', hours: 5, activitySlotKey: 'manha-1' }],
            militaryExamCommissions: [{ id: 'c1', date: '2026-12-10', examName: 'CFO', designationId: 'D2', commanderGeneralDesignation: 'BG 99', activity: 'aplicacao', level: 'csp', hours: 5, activitySlotKey: 'manha-1' }],
        }),
        /Duplicação/,
    );
    const threeTypes = await calc('Soldado', {
        militaryTeachingClasses: [{ id: 'a4', date: '2026-12-07', courseName: 'CFSD', level: 'cfsd', hours: 10, designationAct: 'BG 1' }],
        militaryExamBoards: [{ id: 'b4', date: '2026-12-10', examName: 'CFO', designationId: 'D1', commanderGeneralDesignation: 'BG 99', level: 'csp', hours: 10, activitySlotKey: 'banca-1' }],
        militaryExamCommissions: [{ id: 'c2', date: '2026-12-11', examName: 'CFO', designationId: 'D2', commanderGeneralDesignation: 'BG 99', activity: 'correcao', level: 'csp', hours: 10, activitySlotKey: 'com-1' }],
    });
    // SPPREV e CBPM de aulas NÃO se propagam para bancas e comissões; o IRRF entra pela Lei nº 7.713/1988 (Fase 2)
    const te = threeTypes.breakdown.militaryPayrollMemory.entrega3.teachingAndExams;
    assert.equal(te.classes.spprevBase, 791.16);
    assert.equal(te.boards.pendingId, 'P-04');
    assert.equal(te.commissions.pendingId, 'P-04');
    assert.equal(threeTypes.breakdown.pss, tenHours.breakdown.pss);
    assert.equal(threeTypes.breakdown.cbpm, tenHours.breakdown.cbpm);
    assert.ok(threeTypes.breakdown.irrf > tenHours.breakdown.irrf);
    console.log('3C · Aulas, Bancas e Comissões OK.');

    // --- 3D · Bonificação por Resultados (BR) ---
    const br20 = await calc('Soldado', {
        militaryResultsBonuses: [{ id: 'br1', evaluatedYear: 2025, bimester: 1, mode: 'ubvs', informedUbvs: 20, effectiveDaysRatio: 1 }],
    });
    assert.equal(br20.breakdown.militaryPayrollMemory.entrega3.resultsBonus.totalAmount, 2534.20);
    // Tributável no IRRF, sem SPPREV
    const solPlain = await calc('Soldado');
    assert.equal(br20.breakdown.pss, solPlain.breakdown.pss);
    assert.ok(br20.breakdown.irrf > solPlain.breakdown.irrf);

    const br30 = await calc('Soldado', {
        militaryResultsBonuses: [{ id: 'br2', evaluatedYear: 2025, bimester: 1, mode: 'ubvs', informedUbvs: 30, effectiveDaysRatio: 1, additionalRegimeConfirmed: true }],
    });
    assert.equal(br30.breakdown.militaryPayrollMemory.entrega3.resultsBonus.totalAmount, 3801.30);

    // Excesso anual e exercício sem ato
    await assert.rejects(
        calc('Soldado', {
            militaryResultsBonuses: [{ id: 'br3', evaluatedYear: 2025, bimester: 6, mode: 'ubvs', informedUbvs: 20, effectiveDaysRatio: 1, previousAnnualUbvs: 110 }],
        }),
        /teto anual/,
    );
    await assert.rejects(
        calc('Soldado', {
            militaryResultsBonuses: [{ id: 'br4', evaluatedYear: 2024, bimester: 1, mode: 'ubvs', informedUbvs: 20, effectiveDaysRatio: 1 }],
        }),
        /sem ato vigente/,
    );
    // Participação < 2/3 e exceção de licença-saúde policial
    const brLow = await calc('Soldado', {
        militaryResultsBonuses: [{ id: 'br5', evaluatedYear: 2025, bimester: 1, mode: 'ubvs', informedUbvs: 20, effectiveDaysRatio: 0.5 }],
    });
    assert.equal(brLow.breakdown.militaryPayrollMemory.entrega3.resultsBonus.totalAmount, 0);
    const brLeave = await calc('Soldado', {
        militaryResultsBonuses: [{ id: 'br6', evaluatedYear: 2025, bimester: 1, mode: 'ubvs', informedUbvs: 20, effectiveDaysRatio: 0.5, policeActivityHealthLeave: true }],
    });
    assert.equal(brLeave.breakdown.militaryPayrollMemory.entrega3.resultsBonus.totalAmount, 2534.20);
    // GRI isolada em 3B NÃO prova lotação em assessoria (BR continua elegível)
    const brWithGri = await calc('Soldado', {
        militaryRepresentations: [{ id: 'gri1', organ: 'executivo', kind: 'decimos_incorporados', act: 'DOE 2018', periodStart: '2018-01-01', mode: 'informed', informedAmount: 500, tenths: 5, incorporationDate: '2018-05-01', spprevIncluded: false }],
        militaryResultsBonuses: [{ id: 'br7', evaluatedYear: 2025, bimester: 1, mode: 'ubvs', informedUbvs: 20, effectiveDaysRatio: 1 }],
    });
    assert.equal(brWithGri.breakdown.militaryPayrollMemory.entrega3.resultsBonus.totalAmount, 2534.20);
    console.log('3D · Bonificação por Resultados (BR) OK.');

    // --- 3E · Diárias de Viagem Nacional ---
    const dfOficial = await calc('Capitão', {
        militaryTravelDailies: [{ id: 'v1', destination: 'Brasília-DF', destinationTier: 'df_manaus', overnights: 1 }],
    });
    assert.equal(dfOficial.breakdown.militaryPayrollMemory.entrega3.travelDailies.items[0].fullDailyValue, 691.56);

    const dfPraca = await calc('Soldado', {
        militaryTravelDailies: [{ id: 'v2', destination: 'Brasília-DF', destinationTier: 'df_manaus', overnights: 1 }],
    });
    assert.equal(dfPraca.breakdown.militaryPayrollMemory.entrega3.travelDailies.items[0].fullDailyValue, 537.88);

    const dfApoio = await calc('Capitão', {
        militaryTravelDailies: [{ id: 'v3', destination: 'Brasília-DF', destinationTier: 'df_manaus', overnights: 1, governorOrViceSupport: true }],
    });
    assert.equal(dfApoio.breakdown.militaryPayrollMemory.entrega3.travelDailies.items[0].fullDailyValue, 864.45);

    // Faixa 50% exige pop >= 200k E dist >= 70km
    const cityFail = await calc('Capitão', {
        militaryTravelDailies: [{ id: 'v4', destination: 'Cidade', destinationTier: 'municipio_grande_50', destinationPopulation: 250000, distanceKm: 60, overnights: 1 }],
    });
    assert.equal(cityFail.breakdown.militaryPayrollMemory.entrega3.travelDailies.items[0].destinationRateApplied, 0);

    // Sem pernoite (5h59→0%, 6h→20%, 12h→40%) e regresso (12h59→0%, 13h→20%, 19h→40%)
    const noOver = await calc('Capitão', {
        militaryTravelDailies: [
            { id: 'n1', destination: 'DF', destinationTier: 'df_manaus', overnights: 0, durationMinutesNoOvernight: 359 },
            { id: 'n2', destination: 'DF', destinationTier: 'df_manaus', overnights: 0, durationMinutesNoOvernight: 360 },
            { id: 'n3', destination: 'DF', destinationTier: 'df_manaus', overnights: 0, durationMinutesNoOvernight: 720 },
        ],
    });
    assert.deepEqual(
        noOver.breakdown.militaryPayrollMemory.entrega3.travelDailies.items.map((i: any) => i.returnFraction),
        [0, 0.2, 0.4],
    );
    const regresso = await calc('Capitão', {
        militaryTravelDailies: [
            { id: 'rg1', destination: 'DF', destinationTier: 'df_manaus', overnights: 1, returnDayMinutes: 779 },
            { id: 'rg2', destination: 'DF', destinationTier: 'df_manaus', overnights: 1, returnDayMinutes: 780 },
            { id: 'rg3', destination: 'DF', destinationTier: 'df_manaus', overnights: 1, returnDayMinutes: 1140 },
        ],
    });
    assert.deepEqual(
        regresso.breakdown.militaryPayrollMemory.entrega3.travelDailies.items.map((i: any) => i.returnFraction),
        [0, 0.2, 0.4],
    );

    // Zeramento e teto de 30 antecipadas
    const zeroed = await calc('Capitão', {
        militaryTravelDailies: [{ id: 'z1', destination: 'DF', destinationTier: 'df_manaus', overnights: 2, publicLodging: true, publicMeals: true }],
    });
    assert.equal(zeroed.breakdown.militaryPayrollMemory.entrega3.travelDailies.totalAmount, 0);
    await assert.rejects(
        calc('Capitão', {
            militaryTravelDailies: [{ id: 'a1', destination: 'DF', destinationTier: 'df_manaus', overnights: 1, anticipatedDailiesCount: 31 }],
        }),
        /30 diárias antecipadas/,
    );
    // Agregação mensal >50% exige autorização; >100% bloqueado mesmo com autorização
    await assert.rejects(
        calc('Soldado', {
            militaryTravelDailies: [{ id: 't1', destination: 'DF', destinationTier: 'df_manaus', overnights: 6 }],
        }),
        /50%/,
    );
    await assert.rejects(
        calc('Soldado', {
            militaryTravelDailies: [{
                id: 't2', destination: 'DF', destinationTier: 'df_manaus', overnights: 12,
                exceptionalAuthorization: { granted: true, act: 'Aut 01', date: '2026-12-01' },
            }],
        }),
        /100%/,
    );
    // Conflito por turno com diária/auxílio-alimentação
    await assert.rejects(
        calc('Soldado', {
            militaryTravelDailies: [{ id: 'tv1', destination: 'DF', destinationTier: 'df_manaus', overnights: 1 }],
            militaryShiftRecords: [
                { id: 's-tv', date: '2026-12-10', shift: 'diurno', kind: 'diaria_viagem' },
                { id: 's-food', date: '2026-12-10', shift: 'diurno', kind: 'auxilio_alimentacao' },
            ],
        }),
        /auxílio-alimentação/,
    );
    console.log('3E · Diárias de Viagem Nacional OK.');
    console.log('PMESP Entrega 3 (3A–3E): todos os cenários validados.');
}

main().catch(err => {
    console.error(err);
    process.exit(1);
});
