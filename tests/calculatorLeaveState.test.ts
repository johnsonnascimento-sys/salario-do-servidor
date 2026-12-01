import test from 'node:test';
import assert from 'node:assert/strict';
import { INITIAL_STATE } from '../src/types';
import { hydrateCalculatorState, stripCalculatedFieldsFromCalculatorState } from '../src/utils/calculatorState';
import { splitCompensatoryLeaveInputs } from '../src/types/licenca';

test('snapshot com Bagé no seletor antigo migra sem apagar GAACTA nem duplicar a licença', () => {
    const original = { ...INITIAL_STATE, gaactaAtivo: true, licencaModalidade: 'lotacao_bage',
        licencaDias: 7.25, baseLicenca: 'cj3', incluirAbonoLicenca: false, licencaResidenciaConfirmada: true,
        licencaBageValor: undefined, licencaComplementoBase: 300, licencaComposicaoBase: { parcelas: { funcao: false } }, licencaValor: 999 };
    const state = hydrateCalculatorState(original);
    assert.equal(state.gaactaAtivo, true);
    assert.equal(state.licencaDias, 0);
    assert.equal(state.licencaValor, 0);
    assert.equal(state.licencaBageValor, 999);
    assert.equal(state.licencaBage?.dias, 7.25);
    // O regime atual obtém a função dos dados principais e não usa complemento legado.
    assert.equal(state.licencaBage?.baseLicenca, undefined);
    assert.equal(state.licencaBage?.complementoBase, undefined);
    assert.equal(state.licencaBage?.composicaoBase?.parcelas?.funcao, false);
    assert.deepEqual(hydrateCalculatorState(state), state);
    assert.equal(original.licencaDias, 7.25);
});

test('entradas das três verbas sobrevivem ao salvamento sem resultados derivados', () => {
    const state = { ...INITIAL_STATE, gaactaAtivo: true, licencaDias: 4,
        licencaComposicaoBase: { parcelas: { gaj: false } }, licencaValor: 100,
        licencaBage: { dias: 7.25, baseLicenca: 'auto', incluirAbono: false,
            residenciaConfirmada: true, composicaoBase: { parcelas: { funcao: false } } }, licencaBageValor: 300 };
    const saved = stripCalculatedFieldsFromCalculatorState(state);
    assert.equal(saved.licencaBageValor, undefined);
    assert.equal(saved.licencaValor, undefined);
    const restored = hydrateCalculatorState(saved);
    assert.equal(restored.gaactaAtivo, true);
    assert.equal(restored.licencaDias, 4);
    assert.equal(restored.licencaBage?.dias, 7.25);
    assert.equal(restored.licencaComposicaoBase?.parcelas?.gaj, false);
    assert.equal(restored.licencaBage?.composicaoBase?.parcelas?.funcao, false);
});

test('migração é idempotente e entradas Bagé novas explícitas prevalecem sobre o legado', () => {
    const input = { licencaModalidade: 'lotacao_bage', licencaDias: 7,
        licencaBage: { dias: 0, baseLicenca: 'auto', incluirAbono: false } };
    const migrated = splitCompensatoryLeaveInputs(input);
    assert.equal(migrated.licencaBage.dias, 0);
    assert.equal(migrated.licencaDias, 0);
    assert.deepEqual(splitCompensatoryLeaveInputs(migrated), migrated);
});
