import assert from 'node:assert/strict';
import test from 'node:test';
import { readFileSync } from 'node:fs';
import { calculateComparison } from '../src/services/compare/careerComparison';
import { mapEffectiveConfigToCourtConfig } from '../src/services/config/mapEffectiveConfig';
import { deepMergeMultiple } from '../src/services/config/mergeConfig';
import { NET_BASELINE } from './fixtures/tstNetBaseline';

const read = (path: string) => JSON.parse(readFileSync(new URL(`../${path}`, import.meta.url), 'utf8'));
const frozen = read('tests/fixtures/pju-config-2026-12-29.json');
const sheet = read('supabase/catalogs/pju/tst.json');
const config = mapEffectiveConfigToCourtConfig({
    ...deepMergeMultiple<any>(frozen.global_config, frozen.power_config, sheet.configuration),
    org_slug: sheet.org_slug, org_name: sheet.org_name, power_name: sheet.power_name,
    org_sphere: sheet.sphere, org_branch: sheet.branch, org_status: sheet.status,
} as any);

for (const { nome, cargo, padrao, liquido } of NET_BASELINE) {
    test(`Líquido de referência: ${nome}, Justiça do Trabalho, dezembro de 2026`, async () => {
        for (const regimePrev of ['antigo', 'rpc'] as const) {
            const result = await calculateComparison('tst', config, { cargo, padrao, funcao: '0' },
                { regimePrev, dependentes: 0 }, '2026-12-29');
            assert.ok(result, `${nome} ${regimePrev}: o motor não fechou o cálculo`);
            assert.equal(result.liquido, liquido[regimePrev], `${nome} ${regimePrev}`);
            assert.deepEqual([result.funcao, result.aqTitulo, result.aqTreino, result.funpresp], [0, 0, 0, 0]);
        }
    });
}
