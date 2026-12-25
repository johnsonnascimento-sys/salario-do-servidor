import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import test from 'node:test';
import {
    renderIncidenceMatrix,
    validateRubricDictionary,
} from '../scripts/generate-pm-sp-matrix.mjs';
import { withMilitaryDefaults } from '../src/services/agency/adapters/militaryStateToParams';
import { mapStateToAgencyParams } from '../src/services/agency/adapters/stateToParams';
import { AgencyCalculationEngine } from '../src/services/agency/engine/AgencyCalculationEngine';
import { mapEffectiveConfigToCourtConfig } from '../src/services/config/mapEffectiveConfig';
import { INITIAL_STATE } from '../src/types';
import { buildCalculatorResultRows } from '../src/utils/calculatorResultRows';
import { hydrateCalculatorState } from '../src/utils/calculatorState';
import { militaryAuditRows } from '../src/utils/militaryPayslip';
import { extractSavedMilitarySnapshotView } from '../src/utils/militarySnapshot';
import { militaryEffectiveConfig } from './fixtures/militaryConfig';

const readText = (path: string) => readFileSync(path, 'utf8');
const readJson = (path: string) => JSON.parse(readText(path));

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

/** 10,5% de R$ 2.610,42, a 1ª parte do holerite congelado. */
const LEGACY_ADVANCE_PENSION = 274.09;

/**
 * Entrega 4: o terço também compara o desconto simplificado. Coronel: terço de R$ 10.502,26,
 * base 9.895,06 × 27,5% − 908,73 = 1.812,41 (antes, 1.979,39). O holerite salvo não muda, só o recálculo.
 */
const RECALCULATED: Record<string, { totalDeductions: number; netSalary: number }> = {
    snapshot_ferias_coronel_30: { totalDeductions: 12596.63, netSalary: 29412.40 },
};

const cents = (value: number) => Math.round((value + Number.EPSILON) * 100);

async function runMilitary(patch: Record<string, any>, configOverride = courtConfig) {
    const state = withMilitaryDefaults({ ...INITIAL_STATE, ...patch }, configOverride);
    const params = mapStateToAgencyParams(state, configOverride.orgSlug!, configOverride);
    return engine.calculateTotal(params);
}

test('Entrega 0: artefatos em src/docs/pm-sp/ existem, dicionário é válido e matriz não diverge', () => {
    const requiredFiles = [
        'src/docs/pm-sp/FONTES_NORMATIVAS.md',
        'src/docs/pm-sp/DICIONARIO_RUBRICAS.json',
        'src/docs/pm-sp/MATRIZ_INCIDENCIAS.md',
        'src/docs/pm-sp/CENARIOS_REFERENCIA.json',
        'src/docs/pm-sp/PENDENCIAS_HOMOLOGACAO.md',
    ];
    for (const file of requiredFiles) {
        assert.ok(existsSync(file), `Arquivo obrigatório ausente: ${file}`);
    }

    const dictionary = readJson('src/docs/pm-sp/DICIONARIO_RUBRICAS.json');
    const validation = validateRubricDictionary(dictionary);
    assert.equal(validation.valid, true, validation.errors.join('\n'));
    assert.equal(dictionary.baseCommit, 'e5748dd');

    const matrixOnDisk = readText('src/docs/pm-sp/MATRIZ_INCIDENCIAS.md').replace(/\r\n/g, '\n');
    const rendered = renderIncidenceMatrix(dictionary);
    assert.equal(matrixOnDisk, rendered, 'MATRIZ_INCIDENCIAS.md divergiu do dicionário.');

    const byId = new Map<string, any>(dictionary.rubrics.map((r: any) => [r.identificacao.id, r]));
    // Bancas e comissões não herdam incidências de aulas.
    for (const id of ['BANCAS_EXAMINADORAS', 'COMISSOES_EXAMINADORAS']) {
        const rubric = byId.get(id);
        assert.ok(rubric);
        for (const key of ['decimoTerceiro', 'tercoFerias', 'spprev', 'cbpm', 'teto']) {
            assert.equal(rubric.incidencias[key].status, 'NC', `${id}.${key} deve permanecer NC.`);
        }
    }
    // Representações excluem CBPM.
    assert.equal(byId.get('GRAT_REPRESENTACAO_EXECUTIVO').incidencias.cbpm.status, 'negativa');
    assert.equal(byId.get('GRAT_REPRESENTACAO_MPSP').incidencias.cbpm.status, 'negativa');
    // Fase 2: CBPM no 13º e no terço pela norma; terço fora da previdência; bancas e comissões no IRRF e sem reflexos.
    assert.equal(byId.get('DECIMO_TERCEIRO_SALARIO').incidencias.cbpm.status, 'condicional');
    assert.equal(byId.get('TERCO_FERIAS').incidencias.spprev.status, 'negativa');
    assert.equal(byId.get('TERCO_FERIAS').incidencias.cbpm.status, 'condicional');
    for (const id of ['BANCAS_EXAMINADORAS', 'COMISSOES_EXAMINADORAS']) {
        assert.equal(byId.get(id).incidencias.irrf.status, 'afirmativa');
        assert.equal(byId.get(id).incidencias.ats.status, 'negativa');
        assert.equal(byId.get(id).incidencias.sextaParte.status, 'negativa');
        assert.equal(byId.get(id).incorporacao.status, 'negativa');
    }

    // Pendências obrigatórias P-01 a P-09 presentes.
    const pendencias = readText('src/docs/pm-sp/PENDENCIAS_HOMOLOGACAO.md');
    for (let i = 1; i <= 9; i += 1) {
        assert.match(pendencias, new RegExp(`\`P-0${i}\``));
    }
});

test('Entrega 0: validador do dicionário rejeita ficha incompleta, sobreposição, condicional sem dado e NC convertido', () => {
    const dictionary = readJson('src/docs/pm-sp/DICIONARIO_RUBRICAS.json');
    const clone = () => structuredClone(dictionary);

    const missingField = clone();
    delete missingField.rubrics[0].calculo.formula;
    assert.equal(validateRubricDictionary(missingField).valid, false);

    const overlap = clone();
    overlap.rubrics[1].periodo.vigenciaInicial = '2026-01-01';
    assert.equal(validateRubricDictionary(overlap).valid, false);

    const badConditional = clone();
    delete badConditional.rubrics.find((r: any) => r.identificacao.id === 'PRO_LABORE').incidencias.spprev.dadoDecisorio;
    assert.equal(validateRubricDictionary(badConditional).valid, false);

    const badNcAsZero = clone();
    badNcAsZero.rubrics.find((r: any) => r.identificacao.id === 'BANCAS_EXAMINADORAS').incidencias.cbpm.status = 0;
    assert.equal(validateRubricDictionary(badNcAsZero).valid, false);

    const badNcNoEvidence = clone();
    delete badNcNoEvidence.rubrics.find((r: any) => r.identificacao.id === 'BANCAS_EXAMINADORAS').incidencias.cbpm.evidenciaFaltante;
    assert.equal(validateRubricDictionary(badNcNoEvidence).valid, false);
});

test('Entrega 0: consistência aritmética dos 6 cenários mensais (§ 5) e 6 cenários de DEJEM (§ 8.2)', () => {
    const ref = readJson('src/docs/pm-sp/CENARIOS_REFERENCIA.json');
    assert.equal(ref.cenariosMensais.length, 6);
    assert.equal(ref.cenariosDejem.length, 6);

    for (const c of ref.cenariosMensais) {
        const p = c.esperadoPlanoV33;
        assert.equal(
            cents(p.padraoMaisRetp) + cents(p.proLabore) + cents(p.ats) + cents(p.sextaParte) + cents(p.insalubridade),
            cents(p.bruto),
            `bruto v3.3 ${c.id}`,
        );
        assert.equal(
            cents(p.bruto) - cents(p.spprev) - cents(p.cbpm) - cents(p.irrf),
            cents(p.liquido),
            `líquido v3.3 ${c.id}`,
        );
        assert.equal(cents(p.liquido) + cents(p.cbpm), cents(c.semCbpmEsperadoV33.liquido), `sem CBPM ${c.id}`);
        assert.equal(cents(c.motorAtualBaseline.liquido) - cents(p.liquido), cents(c.divergenciaLiquido), `divergência ${c.id}`);
    }

    const coronel = ref.cenariosMensais.find((c: any) => c.id === 'coronel_30');
    assert.equal(cents(ref.premissasComuns.subtetoEstadual2026) - cents(coronel.esperadoPlanoV33.bruto), cents(4925.71));

    const dejem0 = ref.cenariosDejem[0].esperadoPlanoV33;
    for (const d of ref.cenariosDejem) {
        const e = d.esperadoPlanoV33;
        assert.equal(cents(dejem0.brutoTotal) + cents(e.extraBruto), cents(e.brutoTotal), `bruto DEJEM ${d.id}`);
        assert.equal(cents(e.irrf) - cents(dejem0.irrf), cents(e.deltaIrrf), `delta IRRF DEJEM ${d.id}`);
        assert.equal(cents(e.liquido) - cents(dejem0.liquido), cents(e.deltaLiquido), `delta líquido DEJEM ${d.id}`);
        assert.equal(cents(e.brutoTotal) - cents(e.spprev) - cents(e.cbpm) - cents(e.irrf), cents(e.liquido), `líquido DEJEM ${d.id}`);
    }
});

test('Entrega 0: congela comportamento atual de militaryPayroll, militaryExtraPay, militaryExtraDuty e militaryCeiling', async () => {
    const ref = readJson('src/docs/pm-sp/CENARIOS_REFERENCIA.json');
    assert.deepEqual(ceilingActivation.versions.map((v: any) => v.enabled), [false]);

    for (const c of ref.cenariosMensais) {
        const result = await runMilitary({
            anoRef: 2026,
            mesRef: 'DEZEMBRO',
            cargo: c.cargo,
            padrao: c.padrao,
            dependentes: 0,
            military: {
                hazardPay: true,
                medicalAssistance: true,
                servicePeriods: c.quinquenios,
                serviceOnHazard: false,
                functionCode: c.funcaoProLabore ?? '',
                payMode: 'mensal',
                dutyShifts: 0,
                delegatedActivity: 0,
                mealShift: '',
                mealShifts: 0,
                otherDiscounts: 0,
                manualRubrics: [],
            },
        });
        const m = c.id === 'aluno_soldado_0' ? c.esperadoPlanoV33 : c.motorAtualBaseline;
        assert.deepEqual(
            [
                result.breakdown.quinquenios,
                result.breakdown.sextaParte,
                result.totalGross,
                result.breakdown.pss,
                result.breakdown.cbpm,
                result.breakdown.irrf,
                result.netSalary,
            ],
            [m.ats, m.sextaParte, m.bruto, m.spprev, m.cbpm, m.irrf, m.liquido],
            `baseline atual divergiu para ${c.id}`,
        );
    }

    // DEJEM (Entrega 2): tributada no IRRF mensal ordinário (PUIL 022/TJSP), sem SPPREV/CBPM.
    for (const d of ref.cenariosDejem) {
        const result = await runMilitary({
            anoRef: 2026,
            mesRef: 'DEZEMBRO',
            cargo: 'praca',
            padrao: 'Soldado',
            dependentes: 0,
            military: {
                hazardPay: true,
                medicalAssistance: true,
                servicePeriods: 1,
                serviceOnHazard: false,
                functionCode: '',
                payMode: 'mensal',
                dutyShifts: d.turnos,
                delegatedActivity: 0,
                mealShift: '',
                mealShifts: 0,
                otherDiscounts: 0,
                manualRubrics: [],
            },
        });
        const m = d.esperadoPlanoV33;
        assert.deepEqual(
            [result.totalGross, result.breakdown.irrf, result.netSalary],
            [m.brutoTotal, m.irrf, m.liquido],
            `DEJEM Entrega 2 divergiu para ${d.id}`,
        );
    }

    // 10 turnos de oficial na política decimal exata (Entrega 2): R$ 3.688,32.
    const officerDejem = await runMilitary({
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
            delegatedActivity: 0,
            mealShift: '',
            mealShifts: 0,
            otherDiscounts: 0,
            manualRubrics: [],
        },
    });
    assert.equal(officerDejem.breakdown.militaryPayrollMemory?.duty?.lines[0].credit, 3688.32);

    // militaryExtraPay na Entrega 1: Soldado 0a recebe desconto simplificado mensal (R$ 607,20, +R$ 0,72 no líquido).
    assert.equal((await runMilitary({
        anoRef: 2026, mesRef: 'DEZEMBRO', cargo: 'praca', padrao: 'Soldado',
        military: { hazardPay: true, medicalAssistance: true, servicePeriods: 0, serviceOnHazard: false, functionCode: '', payMode: 'natalina_1', dutyShifts: 0, delegatedActivity: 0, mealShift: '', mealShifts: 0, otherDiscounts: 0, manualRubrics: [] },
    })).netSalary, 7228.54); // Entrega 4: em 2026, sem previdência na 1ª parte (antes, 6.967,50).
    assert.equal((await runMilitary({
        anoRef: 2026, mesRef: 'DEZEMBRO', cargo: 'praca', padrao: 'Soldado',
        military: { hazardPay: true, medicalAssistance: true, servicePeriods: 0, serviceOnHazard: false, functionCode: '', payMode: 'natalina_2', dutyShifts: 0, delegatedActivity: 0, mealShift: '', mealShifts: 0, otherDiscounts: 0, manualRubrics: [] },
    })).netSalary, 6998.75); // Fase 2: CBPM de 115,16 no 13º (antes, 7.113,91).
    assert.equal((await runMilitary({
        anoRef: 2026, mesRef: 'DEZEMBRO', cargo: 'praca', padrao: 'Soldado',
        military: { hazardPay: true, medicalAssistance: true, servicePeriods: 0, serviceOnHazard: false, functionCode: '', payMode: 'ferias', dutyShifts: 0, delegatedActivity: 0, mealShift: '', mealShifts: 0, otherDiscounts: 0, manualRubrics: [] },
    })).netSalary, 6661.73); // Demonstrativo de 10/2026: terço sem CBPM por padrão (na Fase 2, 6.623,34).

    // militaryCeiling desligado em produção.
    const topOff = await runMilitary({
        anoRef: 2026, mesRef: 'DEZEMBRO', cargo: 'oficial', padrao: 'Comandante-Geral',
        military: { hazardPay: true, medicalAssistance: true, servicePeriods: 9, serviceOnHazard: false, functionCode: 'casa_militar', payMode: 'mensal', dutyShifts: 0, delegatedActivity: 0, mealShift: '', mealShifts: 0, otherDiscounts: 0, manualRubrics: [] },
    });
    assert.equal(topOff.breakdown.abateTeto, 0);
    assert.equal(topOff.breakdown.militaryPayrollMemory?.ceiling, undefined);
});

test('Entrega 0: reabertura e conciliação das amostras anonimizadas', async () => {
    const fixture = readJson('tests/fixtures/pm-sp-anonymized-snapshots.json');
    assert.equal(fixture.snapshots.length, 3);

    for (const item of fixture.snapshots) {
        // Reabertura congelada preserva os valores salvos sem recálculo automático.
        const view = extractSavedMilitarySnapshotView(item.snapshot, item.resultRows, {
            liquido: item.expectedSummary.netSalary,
            totalBruto: item.expectedSummary.totalGross,
            totalDescontos: item.expectedSummary.totalDeductions,
        });
        assert.equal(view.totals.liquido, item.expectedSummary.netSalary, `reabertura congelada ${item.id}`);

        const restored = hydrateCalculatorState(structuredClone(item.snapshot));
        const normalized = withMilitaryDefaults(restored, courtConfig);
        assert.deepEqual(normalized.military, item.snapshot.military, `military state ${item.id}`);

        // Snapshot salvo antes da Entrega 2 com DEJEM sem IRRF: recálculo histórico via exceção judicial.
        // Antes da Entrega 4, o motor supunha a previdência da 1ª parte já descontada; informá-la reproduz o holerite.
        const runInput = item.id === 'snapshot_natalina2_dejem_soldado_5'
            ? { ...normalized, military: {
                ...normalized.military!,
                dutyTaxExemptJudicial: true,
                thirteenth: { part: 'acerto' as const, advancePensionWithheld: LEGACY_ADVANCE_PENSION, medicalIncluded: false },
            } }
            // Antes da Fase 2, o terço saía sem CBPM.
            : normalized.military?.payMode === 'ferias' || normalized.military?.vacation
                ? { ...normalized, military: { ...normalized.military!, vacation: { days: 30, ...normalized.military!.vacation, medicalIncluded: false } } }
                : normalized;
        const result = await runMilitary(runInput);
        const expected = { ...item.expectedSummary, ...RECALCULATED[item.id] };
        assert.deepEqual(
            [
                result.totalGross,
                result.totalDeductions,
                result.totalBenefits,
                result.netSalary,
                result.breakdown.pss,
                result.breakdown.cbpm,
                result.breakdown.irrf,
                result.breakdown.abateTeto ?? 0,
            ],
            [
                expected.totalGross,
                expected.totalDeductions,
                expected.totalBenefits,
                expected.netSalary,
                expected.pss,
                expected.cbpm,
                expected.irrf,
                expected.abateTeto,
            ],
            `reabertura divergiu para ${item.id}`,
        );

        const effectiveState = {
            ...normalized,
            vencimento: result.breakdown.vencimento ?? 0,
            gaj: result.breakdown.gaj ?? 0,
            pss: result.breakdown.pss ?? 0,
            irMensal: result.breakdown.irrf ?? 0,
            liquido: result.netSalary,
            totalBruto: result.totalGross,
            totalDescontos: result.totalDeductions,
            totalBeneficios: result.totalBenefits,
            incomeTaxMemory: result.incomeTaxMemory,
            militaryMemory: result.breakdown.militaryPayrollMemory,
        };
        const { resultRows } = buildCalculatorResultRows(effectiveState, courtConfig, courtConfig.orgSlug);
        const sum = (type: 'C' | 'D') =>
            resultRows.filter(row => row.type === type).reduce((acc, row) => acc + cents(row.value), 0);
        assert.equal(sum('C'), cents(result.totalGross), `créditos ${item.id}`);
        assert.equal(sum('D'), cents(result.totalDeductions), `débitos ${item.id}`);
        assert.equal(sum('C') - sum('D'), cents(result.netSalary), `líquido ${item.id}`);
        assert.ok(militaryAuditRows(effectiveState).length >= 4, `auditoria ${item.id}`);
    }
});
