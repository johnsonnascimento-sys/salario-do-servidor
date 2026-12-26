import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { mapMilitaryStateToParams, resolveMilitaryRankPresentation, withMilitaryDefaults } from '../src/services/agency/adapters/militaryStateToParams';
import { AgencyCalculationEngine } from '../src/services/agency/engine/AgencyCalculationEngine';
import { mapEffectiveConfigToCourtConfig } from '../src/services/config/mapEffectiveConfig';
import { INITIAL_STATE } from '../src/types';
import type { MilitaryInputs } from '../src/types/militaryPayroll';
import { militaryEffectiveConfig } from './fixtures/militaryConfig';

/* Fase 5: valores transcritos dos anexos oficiais, comparados com o que o motor paga. */
const effective: any = militaryEffectiveConfig(path => readFileSync(path, 'utf8'));
// Sem tabela de IR de 2025 na configuração de teste: antecipar a de 2026 não afeta padrão, RETP e adicionais.
effective.ir_deduction['2026'].valid_from = '2025-07-01';
const config = mapEffectiveConfigToCourtConfig(effective);
const engine = new AgencyCalculationEngine();

/** Posto, código e valores: LC nº 1.425/2025, Anexo IX; Lei nº 18.441/2026, Anexo III. Código do 1º CFO: anexo da Lei nº 18.442/2026. */
const ANNEX: [cargo: string, padrao: string, code: string, july2025: number, april2026: number][] = [
    ['oficial', 'Comandante-Geral', 'PM 40', 10476.40, 11524.04],
    ['oficial', 'Coronel', 'PM 16', 8632.65, 9495.92],
    ['oficial', 'Tenente-Coronel', 'PM 15', 8083.82, 8892.20],
    ['oficial', 'Major', 'PM 14', 7609.89, 8370.88],
    ['oficial', 'Capitão', 'PM 13', 7192.32, 7911.55],
    ['oficial', '1º Tenente', 'PM 12', 6666.12, 7332.73],
    ['oficial', '2º Tenente', 'PM 11', 4523.37, 4975.71],
    ['praca_especial', 'Aspirante a Oficial', 'PM 29', 4333.25, 4766.58],
    ['praca_especial', 'Aluno-Oficial 4º ano', 'PM 36', 2506.79, 2757.47],
    ['praca_especial', 'Aluno-Oficial 3º ano', 'PM 35', 2420.19, 2662.21],
    ['praca_especial', 'Aluno-Oficial 2º ano', 'PM 34', 2229.40, 2452.34],
    ['praca_especial', 'Aluno-Oficial 1º ano', 'PM 33', 2124.99, 2337.49],
    ['praca', 'Subtenente', 'PM 28', 3681.94, 4050.13],
    ['praca', '1º Sargento', 'PM 27', 3188.63, 3507.49],
    ['praca', '2º Sargento', 'PM 26', 2871.62, 3158.78],
    ['praca', '3º Sargento', 'PM 25', 2520.17, 2772.19],
    ['praca', 'Cabo', 'PM 24', 2442.09, 2686.30],
    ['praca', 'Soldado', 'PM 22', 2260.10, 2486.11],
    ['praca', 'Aluno-Soldado', 'PM 23', 2134.93, 2348.42],
];

async function run(patch: Record<string, any>, military: Partial<MilitaryInputs> = {}) {
    const base = withMilitaryDefaults({ ...INITIAL_STATE, anoRef: 2026, mesRef: 'ABRIL', dependentes: 0, cargo: 'praca', padrao: 'Cabo', ...patch }, config);
    const state = { ...base, military: { ...base.military!, hazardDegree: 'none' as const, hazardPay: false, ...military } };
    const result = await engine.calculateTotal(mapMilitaryStateToParams(state, 'pmesp', config));
    return { ...result, memory: result.breakdown.militaryPayrollMemory! };
}

test('tabelas de padrões: 19 valores de 07/2025 e de 04/2026, com RETP igual ao padrão', async () => {
    assert.equal(ANNEX.length, Object.values(config.bases.salario).reduce((sum, group) => sum + Object.keys(group).length, 0));
    for (const [cargo, padrao, , july2025, april2026] of ANNEX) {
        for (const [anoRef, mesRef, expected] of [[2025, 'JULHO', july2025], [2026, 'MARÇO', july2025], [2026, 'ABRIL', april2026]] as const) {
            const { breakdown } = await run({ cargo, padrao, anoRef, mesRef });
            assert.equal(breakdown.vencimento, expected, `${padrao} ${mesRef}/${anoRef}`);
            assert.equal(breakdown.gaj, expected, `RETP ${padrao} ${mesRef}/${anoRef}`);
        }
    }
});

test('códigos de padrão iguais aos anexos, antes e depois da Lei nº 18.442/2026', () => {
    for (const competencia of ['2025-07', '2026-04', '2026-12']) {
        for (const [, padrao, code] of ANNEX) {
            assert.equal(resolveMilitaryRankPresentation(config, padrao, competencia).standardCode, code, `${padrao} ${competencia}`);
        }
    }
});

test('pro labore: percentuais do art. 6º da LC nº 731/1993 sobre o padrão', async () => {
    for (const [functionCode, expected] of [['casa_militar', 1566.83], ['assistencia_subcomando', 1177.49], ['diretoria_cpa', 1101.53], ['batalhao_centro', 788.16]] as const) {
        const withFunction = await run({ cargo: 'oficial', padrao: 'Coronel' }, { functionCode });
        const without = await run({ cargo: 'oficial', padrao: 'Coronel' });
        assert.equal(Math.round((withFunction.breakdown.proLabore - without.breakdown.proLabore) * 100), Math.round(expected * 100), functionCode);
    }
});

test('tempo de serviço: quinquênio sem efeito cascata e sexta-parte só a partir do 4º', async () => {
    // Padrão + RETP do Cabo: 5.372,60. Cada quinquênio vale 5% dessa soma.
    for (const [servicePeriods, quinquenios] of [[1, 268.63], [3, 805.89], [4, 1074.52], [6, 1611.78]] as const) {
        const { memory } = await run({}, { servicePeriods, serviceOnHazard: false });
        assert.equal(memory.serviceTime!.amount, quinquenios);
        // Sexta-parte truncada: (5.372,60 + quinquênios) ÷ 6.
        assert.equal(memory.serviceTime!.sixthAmount, servicePeriods < 4 ? 0 : Math.trunc((5372.60 + quinquenios) / 6 * 100) / 100);
    }
});

test('previdência da ativa: 10,5% da remuneração', async () => {
    const { memory } = await run({});
    assert.equal(memory.pension.amount, 564.12); // 5.372,60 × 10,5% = 564,123
});

test('subteto: subsídio do Governador de 07/2025 a 12/2026, 2027 a conferir e abate desligado', () => {
    const versions = effective.constitutional_ceiling_subcap.versions;
    assert.deepEqual(versions.map((item: any) => [item.valid_from, item.valid_to, item.amount, Boolean(item.pending_check)]), [
        ['2025-07-01', '2025-12-31', 36301.53, false], ['2026-01-01', '2026-12-31', 36301.53, false], ['2027-01-01', null, 36301.53, true],
    ]);
    assert.equal(effective.abate_teto_activation.versions.some((item: any) => item.enabled), false);
});

test('homologação: vínculo implementado traz evidência que existe, e rubrica implementada não tem incidência em aberto', () => {
    const sql = readFileSync('supabase/migrations/20261226100000_pmesp_fase5_links_and_rank_codes.sql', 'utf8');
    const links: { id: string; status: string; impact: string; evidence: string }[] = JSON.parse(sql.split('$links$')[1]);
    assert.equal(links.filter(link => link.status === 'implemented').length, 9);
    for (const link of links) {
        assert.ok(link.impact, link.id);
        for (const path of link.evidence.split('; ')) readFileSync(path);
        if (link.status === 'review') assert.match(link.impact, /[Ff]alta/, link.id);
    }
    const stillOpen = new Set(links.filter(link => link.status === 'review').map(link => link.id));
    for (const rubric of JSON.parse(readFileSync('src/docs/pm-sp/DICIONARIO_RUBRICAS.json', 'utf8')).rubrics) {
        if (rubric.evidencia.situacaoCatalogo !== 'Implementado') continue;
        const id = rubric.identificacao.id;
        assert.ok(rubric.evidencia.catalogoNormativoIds.length, id);
        assert.ok(!rubric.evidencia.catalogoNormativoIds.some((link: string) => stillOpen.has(link)), id);
        assert.ok(!Object.values<any>(rubric.incidencias).some(item => item.status === 'NC'), id);
    }
});
