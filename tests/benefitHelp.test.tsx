import assert from 'node:assert/strict';
import test from 'node:test';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { BenefitHelp, type BenefitHelpKind } from '../src/components/Calculator/BenefitHelp';
import { INITIAL_STATE, type CourtConfig } from '../src/types';

function renderHelp(kind: BenefitHelpKind, normativeProfile: 'mpu' | 'stm' | 'cjf') {
    const courtConfig = { capabilities: { benefits: { normativeProfile } } } as CourtConfig;
    return renderToStaticMarkup(
        <BenefitHelp kind={kind} state={INITIAL_STATE} courtConfig={courtConfig} calculationReady={false} />,
    );
}

test('ajuda de transporte do MPU aponta Portarias 350/2010, 151/2024 e 93/2022 e explica a cota-parte', () => {
    const html = renderHelp('transport', 'mpu');
    assert.match(html, /6% do vencimento básico proporcional a 22 dias/);
    assert.match(html, /retribuição do cargo em comissão proporcional a 22 dias/);
    assert.match(html, /R\$ 179,24/);
    assert.match(html, /R\$ 120,76/);
    assert.match(html, /dias de trabalho presencial/);
    assert.match(html, /Portaria PGR\/MPU nº 350\/2010/);
    assert.match(html, /Portaria PGR\/MPU nº 151\/2024/);
    assert.match(html, /Portaria PGR\/MPU nº 93\/2022.*revogou apenas atos anteriores/);
    assert.match(html, /Portaria CNMP-PRESI nº 197\/2013/);
    assert.doesNotMatch(html, /pendente de conferência/);
});

test('ajuda de alimentação e pré-escolar do MPU detalha sucessão normativa de 2026 e Portaria 629/2011', () => {
    const courtConfig = { capabilities: { benefits: { normativeProfile: 'mpu' } } } as CourtConfig;
    const preschoolHtml = renderToStaticMarkup(
        <BenefitHelp kind="preschool" state={{ ...INITIAL_STATE, anoRef: 2026, mesRef: 'JULHO' }} courtConfig={courtConfig} calculationReady={false} />,
    );
    assert.match(preschoolHtml, /Portaria PGR\/MPU nº 629\/2011 consolidada/);
    assert.match(preschoolHtml, /31 de dezembro/);
    assert.match(preschoolHtml, /Portaria PGR\/MPU nº 33\/2026/);
    assert.match(preschoolHtml, /06\/02 a 30\/04\/2026/);
    assert.doesNotMatch(preschoolHtml, /pendente de conferência/);

    const foodHtml = renderToStaticMarkup(
        <BenefitHelp kind="food" state={{ ...INITIAL_STATE, anoRef: 2026, mesRef: 'JULHO' }} courtConfig={courtConfig} calculationReady={false} />,
    );
    assert.match(foodHtml, /Portarias PGR\/MPU nº 30 e nº 32\/2026/);
    assert.doesNotMatch(foodHtml, /pendente de conferência/);
});

test('o exemplo do MPU não aparece em outros órgãos ou benefícios', () => {
    assert.doesNotMatch(renderHelp('food', 'mpu'), /R\$ 120,76/);
    assert.doesNotMatch(renderHelp('transport', 'stm'), /Portaria PGR\/MPU nº 350\/2010/);
    const cjf = renderHelp('transport', 'cjf');
    assert.doesNotMatch(cjf, /Portaria CNMP-PRESI nº 197\/2013/);
    assert.match(cjf, /Resolução CJF nº 4\/2008/);
});
