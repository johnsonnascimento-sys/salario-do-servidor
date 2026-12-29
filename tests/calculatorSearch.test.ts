import assert from 'node:assert/strict';
import test from 'node:test';
import type { CourtConfig } from '../src/types';
import { buildCalculatorSearchIndex, searchCalculator } from '../src/components/Calculator/calculatorSearchIndex';
import { CALCULATOR_SECTIONS, CALCULATOR_STEP } from '../src/components/Calculator/calculatorSections';
import { PRESET_CATALOG } from '../src/components/Calculator/dynamicPayrollForm.helpers';

test('busca geral encontra o abono e o serviço extraordinário por nome, sigla ou sinônimo', () => {
    const index = buildCalculatorSearchIndex({});
    for (const query of ['abono de permanência', '  ABONO   de permanencia  ', 'abono perman']) {
        assert.deepEqual(searchCalculator(index, query)[0]?.destination, {
            kind: 'element', step: CALCULATOR_STEP.pension, elementId: 'abono-permanencia'
        });
    }
    for (const query of ['hora extra', 'Horas extras', 'serviço extraordinário', 'SERVICO EXTRAORDINARIO', 'HE']) {
        assert.deepEqual(searchCalculator(index, query)[0]?.destination, {
            kind: 'preset', step: CALCULATOR_STEP.credits, presetId: 'hora_extra'
        });
    }
    assert.equal(searchCalculator(index, 'previdência e abono')[0]?.id, `step-${CALCULATOR_STEP.pension}`);
    assert.equal(searchCalculator(index, 'FC/CJ')[0]?.id, 'dados-principais');
    assert.deepEqual(searchCalculator(index, '    '), []);
    assert.deepEqual(searchCalculator(index, 'opção inexistente'), []);
});

test('Competência antecede Dados básicos e a busca separa período de cargo', () => {
    const index = buildCalculatorSearchIndex({});
    assert.deepEqual(CALCULATOR_SECTIONS.slice(0, 2).map(section => section.label), ['Competência', 'Dados básicos']);
    for (const query of ['mês', 'ano', 'enquadramento normativo']) {
        assert.deepEqual(searchCalculator(index, query)[0]?.destination, {
            kind: 'element', step: CALCULATOR_STEP.competence, elementId: 'competencia'
        });
    }
    assert.deepEqual(searchCalculator(index, 'cargo')[0]?.destination, {
        kind: 'element', step: CALCULATOR_STEP.basic, elementId: 'dados-principais'
    });
});

test('índice cobre as etapas e o catálogo e respeita a disponibilidade por órgão', () => {
    const dailies: NonNullable<CourtConfig['dailies']> = {
        enabled: true,
        rates: {},
        embarkationAdditional: { completo: 0, metade: 0 },
        externalGloss: { hospedagem: 0, alimentacao: 0, transporte: 0 }
    };
    const enabled = buildCalculatorSearchIndex({
        dailies,
        previdenciaComplementar: { enabled: true } as CourtConfig['previdenciaComplementar'],
        transportIndemnity: { enabled: true } as CourtConfig['transportIndemnity'],
        birthAllowance: { enabled: true, versions: [] },
        healthPlan: { enabled: true, planName: 'Plan-Assiste (MPU)', versions: [] },
        housingAllowance: { enabled: true, versions: [] },
        gecc: { enabled: true, versions: [] },
        federalOccupationalPay: { versions: [{}] } as CourtConfig['federalOccupationalPay'],
        federalDangerPay: { versions: [{}] } as CourtConfig['federalDangerPay'],
        dangerPayEnabled: true,
        federalHardshipPay: { versions: [{}] } as CourtConfig['federalHardshipPay'],
        hardshipPayEnabled: true,
        nightShift: { enabled: true, rate: 0.25, reducedHourMinutes: 52.5, blockForCommissioned: true, applyToOvertime: true }
    });
    assert.equal(enabled.filter(entry => entry.destination.kind === 'step').length, CALCULATOR_SECTIONS.length);
    assert.deepEqual(enabled.filter(entry => entry.destination.kind === 'preset').map(entry => entry.id), PRESET_CATALOG.map(item => item.id));
    for (const [query, id] of Object.entries({
        'décimo terceiro': 'decimo', 'plano de saúde': 'plano_saude', consignado: 'add-payroll-discount',
        sindicato: 'add-payroll-discount', quintos: 'vantagem-vpni',
        'pós-graduação': `step-${CALCULATOR_STEP.qualification}`, INSS: 'regime-previdenciario',
    })) {
        assert.equal(searchCalculator(enabled, query)[0]?.id, id, query);
    }
    assert.equal(searchCalculator(enabled, 'gecc')[0]?.id, 'gecc');
    assert.equal(searchCalculator(enabled, 'raio x')[0]?.id, 'insalubridade');
    assert.equal(searchCalculator(enabled, 'atividade perigosa')[0]?.id, 'periculosidade');
    assert.equal(searchCalculator(enabled, 'penosidade')[0]?.id, 'penosidade');
    assert.equal(searchCalculator(enabled, 'adicional noturno')[0]?.id, 'adicional_noturno');
    assert(!buildCalculatorSearchIndex({}).some(entry => entry.id === 'insalubridade'));
    assert.equal(searchCalculator(enabled, 'funpresp')[0]?.id, 'funpresp-settings');
    assert.equal(searchCalculator(enabled, 'indenização de transporte')[0]?.id, 'indenizacao_transporte');
    assert.equal(searchCalculator(enabled, 'auxílio natalidade')[0]?.id, 'auxilio_natalidade');
    assert.equal(searchCalculator(enabled, 'plan-assiste')[0]?.id, 'plano_saude');
    assert.equal(searchCalculator(enabled, 'auxílio-moradia')[0]?.id, 'auxilio_moradia');
    assert.deepEqual(searchCalculator(enabled, 'pensão alimentícia')[0]?.destination, {
        kind: 'preset', step: CALCULATOR_STEP.discounts, presetId: 'pensao'
    });

    assert.equal(searchCalculator(enabled, 'diárias')[0]?.id, 'diarias');
    const disabled = buildCalculatorSearchIndex({});
    assert.deepEqual(searchCalculator(disabled, 'diárias'), []);
    const blocked = buildCalculatorSearchIndex({ dailies, capabilities: { dailies: { enabled: false } } });
    assert.deepEqual(searchCalculator(blocked, 'diárias'), []);
    assert.deepEqual(searchCalculator(disabled, 'gecc'), []);
    assert.deepEqual(searchCalculator(disabled, 'periculosidade'), []);
    assert.deepEqual(searchCalculator(disabled, 'penosidade'), []);
    assert.deepEqual(searchCalculator(disabled, 'adicional noturno'), []);
    assert.deepEqual(searchCalculator(disabled, 'funpresp'), []);
    assert.deepEqual(searchCalculator(disabled, 'indenização de transporte'), []);
    assert.deepEqual(searchCalculator(disabled, 'auxílio natalidade'), []);
    assert.deepEqual(searchCalculator(disabled, 'plan-assiste'), []);
    assert.deepEqual(searchCalculator(disabled, 'auxílio-moradia'), []);
});
