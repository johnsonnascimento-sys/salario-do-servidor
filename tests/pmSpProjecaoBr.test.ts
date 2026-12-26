import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { militaryEventDescriptions, militaryEventHelp, newResultsBonus } from '../src/components/Calculator/militaryRuleTexts';
import { resolveResultsBonusRule } from '../src/services/agency/engine/modules/militaryRules';
import { AgencyCalculationEngine } from '../src/services/agency/engine/AgencyCalculationEngine';
import { mapEffectiveConfigToCourtConfig } from '../src/services/config/mapEffectiveConfig';
import { militaryEffectiveConfig } from './fixtures/militaryConfig';

const rawConfig = () => militaryEffectiveConfig(path => readFileSync(path, 'utf8')) as any;
const engine = new AgencyCalculationEngine();

/** BR depois do fim do último ato: projeta com ressalva; antes do primeiro, ou desligada, recusa. */
async function run() {
    const rules = mapEffectiveConfigToCourtConfig(rawConfig()).militaryPayroll!;
    const calc = (competencia: string, extra: object, raw = rawConfig()) => engine.calculateTotal({
        agencyConfig: mapEffectiveConfigToCourtConfig(raw), orgSlug: 'pmesp', competencia, periodo: 1, tabelaIR: '2026',
        cargo: 'oficial', padrao: 'Capitão', dependents: 0, discounts: 0, rubricasExtras: [], tipoCalculo: 'comum',
        manualFerias: false, ferias1_3: 0, ...extra,
    } as any);
    const bonus = (evaluatedYear: number, informedUbvs = 20) => ({
        militaryResultsBonuses: [{ id: 'br', evaluatedYear, bimester: 1, mode: 'ubvs', informedUbvs, effectiveDaysRatio: 1, receivesSameNatureAdvantage: false }],
    });
    const memory = (result: any) => result.breakdown.militaryPayrollMemory;
    const warned = (result: any) => (memory(result).pendingWarnings ?? []).some((warning: string) => warning.includes('Projeção'));

    // Dentro da vigência do ato: sem aviso de projeção.
    const current = await calc('2026-12', bonus(2025));
    assert.equal(memory(current).entrega3.resultsBonus.totalAmount, 2534.2);
    assert.equal(warned(current), false);

    // Depois do fim do ato: mesmas cotas, com aviso, para o exercício informado.
    for (const [competence, year] of [['2027-01', 2025], ['2027-01', 2026], ['2027-03', 2027]] as const) {
        const projected = await calc(competence, bonus(year));
        assert.equal(memory(projected).entrega3.resultsBonus.totalAmount, 2534.2, String(year));
        assert.equal(warned(projected), true);
        assert.ok(memory(projected).entrega3.resultsBonus.notes.join(' ').includes('Projeção'));
    }

    // Limites do último ato continuam valendo, e o exercício tem de ser plausível.
    await assert.rejects(calc('2027-01', bonus(2026, 21)), /cota bimestral excedida/);
    await assert.rejects(calc('2027-01', bonus(2024)), /exercício avaliado 2024/);
    await assert.rejects(calc('2027-01', bonus(2028)), /exercício avaliado 2028/);
    await assert.rejects(calc('2026-12', bonus(2026)), /sem ato vigente/);

    // Bimestre do próprio ano só depois de encerrado.
    await assert.rejects(calc('2027-01', bonus(2027)), /ainda não terminou/);
    await assert.rejects(calc('2027-02', bonus(2027)), /ainda não terminou/);

    // O teto anual é por exercício: seis cotas de 2026 convivem com uma de 2025 e com o acumulado dela.
    const quota = (id: string, evaluatedYear: number, bimester: number, previousAnnualUbvs = 0) =>
        ({ id, evaluatedYear, bimester, mode: 'ubvs', informedUbvs: 20, effectiveDaysRatio: 1, receivesSameNatureAdvantage: false, previousAnnualUbvs });
    const six = [1, 2, 3, 4, 5, 6].map(bimester => quota(`q${bimester}`, 2026, bimester));
    const mixed = await calc('2027-03', { militaryResultsBonuses: [quota('old', 2025, 6, 100), ...six] });
    assert.equal(memory(mixed).entrega3.resultsBonus.totalAmount, 17739.4);
    await assert.rejects(calc('2027-03', { militaryResultsBonuses: [...six.slice(1), quota('q1', 2026, 1, 20)] }), /teto anual excedido/);

    // Antes do primeiro ato não há projeção; desligada na configuração, também não. Um ato futuro não a retira.
    assert.equal(resolveResultsBonusRule(rules.results_bonus, '2025-07'), undefined);
    const later = { ...rules.results_bonus!.versions[0], valid_from: '2028-01-01', valid_to: '2028-12-31' };
    const withLater = { ...rules.results_bonus!, versions: [...rules.results_bonus!.versions, later] };
    assert.equal(resolveResultsBonusRule(withLater, '2027-06')?.projected, true);
    assert.equal(resolveResultsBonusRule(withLater, '2028-06')?.projected, false);
    const off = rawConfig();
    off.military_payroll_rules.results_bonus.projection_allowed = false;
    await assert.rejects(calc('2027-01', bonus(2026), off), /não há regra cadastrada/);

    assert.equal(memory(await calc('2027-01', bonus(2026))).entrega3.resultsBonus.projected, true);
    assert.equal(memory(current).entrega3.resultsBonus.projected, undefined);

    // Lançamento novo e textos.
    assert.deepEqual([newResultsBonus(rules, '2027-01', 'br').evaluatedYear, newResultsBonus(rules, '2026-12', 'br').evaluatedYear], [2026, 2025]);
    assert.match(militaryEventDescriptions(rules, '2027-01').br, /projeção com o ato do exercício 2025/);
    assert.match(militaryEventHelp(rules, '2027-01').br, /projeção/i);
    assert.doesNotMatch(militaryEventHelp(rules, '2026-12').br, /projeção/i);
    console.log('ok - PMESP: BR projetada depois do último ato, com ressalva');
}

await run();
