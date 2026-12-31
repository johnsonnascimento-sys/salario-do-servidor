import assert from 'node:assert/strict';
import React from 'react';
import TestRenderer, { act } from 'react-test-renderer';
import {
    computeLastChangeEffect,
    formatLastChangeTexts,
    useLastChangeEffect,
    type UseLastChangeEffectArgs,
} from '../src/components/Calculator/hooks/useLastChangeEffect';

const norm = (text: string) => text.replace(/\u00a0/g, ' ');

// 1. Funções puras: aumento, redução, sem efeito e só diárias.
{
    const inc = computeLastChangeEffect(
        { netCents: 1773491, dailiesCents: 0 },
        { netCents: 1894566, dailiesCents: 0 },
    );
    assert.deepEqual(inc, {
        kind: 'increase',
        beforeCents: 1773491,
        afterCents: 1894566,
        diffCents: 121075,
        hasDailies: false,
        beforeDailiesCents: 0,
        afterDailiesCents: 0,
        diffDailiesCents: 0,
    });
    const incTexts = formatLastChangeTexts(inc);
    assert.equal(norm(incTexts.headline), 'Última mudança: + R$ 1.210,75');
    assert.equal(norm(incTexts.detail ?? ''), 'De R$ 17.734,91 para R$ 18.945,66');
    assert.equal(incTexts.dailiesDetail, null);
    assert.equal(norm(incTexts.announcement), 'Última mudança: aumento de R$ 1.210,75. De R$ 17.734,91 para R$ 18.945,66.');

    const dec = computeLastChangeEffect(
        { netCents: 1894566, dailiesCents: 0 },
        { netCents: 1773491, dailiesCents: 0 },
    );
    assert.deepEqual(dec, {
        kind: 'decrease',
        beforeCents: 1894566,
        afterCents: 1773491,
        diffCents: -121075,
        hasDailies: false,
        beforeDailiesCents: 0,
        afterDailiesCents: 0,
        diffDailiesCents: 0,
    });
    assert.equal(norm(formatLastChangeTexts(dec).headline), 'Última mudança: - R$ 1.210,75');

    const dep = computeLastChangeEffect(
        { netCents: 1773491, dailiesCents: 0 },
        { netCents: 1789133, dailiesCents: 0 },
    );
    assert.equal(norm(formatLastChangeTexts(dep).headline), 'Última mudança: + R$ 156,42');
    assert.equal(norm(formatLastChangeTexts(dep).detail ?? ''), 'De R$ 17.734,91 para R$ 17.891,33');

    const unchanged = computeLastChangeEffect(
        { netCents: 1773491, dailiesCents: 0 },
        { netCents: 1773491, dailiesCents: 0 },
    );
    assert.equal(unchanged.kind, 'unchanged');
    assert.equal(formatLastChangeTexts(unchanged).headline, 'Última mudança: sem efeito no líquido');
    assert.equal(formatLastChangeTexts(unchanged).detail, null);
    assert.equal(formatLastChangeTexts(unchanged).dailiesDetail, null);

    const dailiesUp = computeLastChangeEffect(
        { netCents: 1773491, dailiesCents: 0 },
        { netCents: 1773491, dailiesCents: 120050 },
    );
    assert.deepEqual(dailiesUp, { kind: 'dailies_only', beforeDailiesCents: 0, afterDailiesCents: 120050, diffDailiesCents: 120050 });
    assert.equal(norm(formatLastChangeTexts(dailiesUp).headline), 'Última mudança: só nas diárias (+ R$ 1.200,50)');
    assert.equal(norm(formatLastChangeTexts(dailiesUp).detail ?? ''), 'Diárias (à parte do contracheque): de R$ 0,00 para R$ 1.200,50');
    assert.equal(formatLastChangeTexts(dailiesUp).dailiesDetail, null);

    // Líquido muda com diárias inalteradas: especifica "Líquido do holerite".
    const netWithSameDailies = computeLastChangeEffect(
        { netCents: 1773491, dailiesCents: 170008 },
        { netCents: 1894566, dailiesCents: 170008 },
    );
    assert.deepEqual(netWithSameDailies, {
        kind: 'increase',
        beforeCents: 1773491,
        afterCents: 1894566,
        diffCents: 121075,
        hasDailies: true,
        beforeDailiesCents: 170008,
        afterDailiesCents: 170008,
        diffDailiesCents: 0,
    });
    const sameDailiesTexts = formatLastChangeTexts(netWithSameDailies);
    assert.equal(norm(sameDailiesTexts.headline), 'Última mudança: + R$ 1.210,75');
    assert.equal(norm(sameDailiesTexts.detail ?? ''), 'Líquido do contracheque: de R$ 17.734,91 para R$ 18.945,66');
    assert.equal(sameDailiesTexts.dailiesDetail, null);
    assert.equal(
        norm(sameDailiesTexts.announcement),
        'Última mudança: aumento de R$ 1.210,75. Líquido do contracheque: de R$ 17.734,91 para R$ 18.945,66.',
    );

    // Líquido e diárias mudam na mesma ação (ex.: troca de cargo com diárias lançadas).
    const bothChanged = computeLastChangeEffect(
        { netCents: 1773491, dailiesCents: 170008 },
        { netCents: 1204106, dailiesCents: 141673 },
    );
    assert.deepEqual(bothChanged, {
        kind: 'decrease',
        beforeCents: 1773491,
        afterCents: 1204106,
        diffCents: -569385,
        hasDailies: true,
        beforeDailiesCents: 170008,
        afterDailiesCents: 141673,
        diffDailiesCents: -28335,
    });
    const bothTexts = formatLastChangeTexts(bothChanged);
    assert.equal(norm(bothTexts.headline), 'Última mudança: - R$ 5.693,85');
    assert.equal(norm(bothTexts.detail ?? ''), 'Líquido do contracheque: de R$ 17.734,91 para R$ 12.041,06');
    assert.equal(norm(bothTexts.dailiesDetail ?? ''), 'Diárias: - R$ 283,35 (de R$ 1.700,08 para R$ 1.416,73)');
    assert.equal(
        norm(bothTexts.announcement),
        'Última mudança: redução de R$ 5.693,85. Líquido do contracheque: de R$ 17.734,91 para R$ 12.041,06. Diárias: redução de R$ 283,35 (de R$ 1.700,08 para R$ 1.416,73).',
    );
}

// 2. Hook: ciclo de vida, baseline, ação discreta, pendência, resetKey e enabled=false.
function renderHook(initial: UseLastChangeEffectArgs) {
    let latest: ReturnType<typeof useLastChangeEffect> | undefined;
    const Probe = (props: UseLastChangeEffectArgs) => {
        latest = useLastChangeEffect(props);
        return null;
    };
    let renderer: TestRenderer.ReactTestRenderer;
    act(() => {
        renderer = TestRenderer.create(React.createElement(Probe, initial));
    });
    return {
        get current() { return latest!; },
        update(next: UseLastChangeEffectArgs) {
            act(() => {
                renderer.update(React.createElement(Probe, next));
            });
        },
        unmount() {
            act(() => {
                renderer.unmount();
            });
        },
    };
}

{
    const tokenA = { id: 1 };
    const tokenB = { id: 2 };
    const tokenC = { id: 3 };
    const baseArgs: UseLastChangeEffectArgs = {
        enabled: true,
        resetKey: 'tst|0|k1||0|0',
        calculationValid: true,
        netValue: 17734.91,
        dailiesNetValue: 0,
        inputToken: tokenA,
    };

    const hook = renderHook(baseArgs);
    assert.equal(hook.current.effect, null, 'Primeiro líquido pronto vira baseline sem mensagem');
    assert.equal(hook.current.announcement, '');

    // Mesmo token (ex.: observações): não cria mudança nem apaga anterior.
    hook.update({ ...baseArgs, inputToken: tokenA });
    assert.equal(hook.current.effect, null);

    // Ação discreta: altera líquido e anuncia uma vez.
    hook.update({ ...baseArgs, netValue: 18945.66, inputToken: tokenB });
    assert.equal(hook.current.effect?.kind, 'increase');
    assert.equal(norm(hook.current.announcement), 'Última mudança: aumento de R$ 1.210,75. De R$ 17.734,91 para R$ 18.945,66.');

    // Novo render sem mudança de token (ex.: observações/etapa): efeito anterior permanece.
    hook.update({ ...baseArgs, netValue: 18945.66, inputToken: tokenB });
    assert.equal(hook.current.effect?.kind, 'increase');

    // Cálculo inválido / pendência: oculta efeito, sem corromper baseline (18945.66).
    hook.update({ ...baseArgs, calculationValid: false, netValue: 0, inputToken: tokenC });
    assert.equal(hook.current.effect, null);

    // Volta a ficar válido: compara com o último líquido válido (18945.66 -> 17734.91).
    hook.update({ ...baseArgs, calculationValid: true, netValue: 17734.91, inputToken: tokenC });
    assert.equal(hook.current.effect?.kind, 'decrease');
    assert.equal(norm(formatLastChangeTexts(hook.current.effect!).headline), 'Última mudança: - R$ 1.210,75');

    // resetKey muda (Limpar / troca de órgão / troca de conta): apaga efeito e define novo baseline.
    hook.update({ ...baseArgs, resetKey: 'tst|1|k1||0|0', netValue: 9004.21, inputToken: { id: 4 } });
    assert.equal(hook.current.effect, null);
    assert.equal(hook.current.announcement, '');

    // enabled: false (folha estadual): nunca retorna efeito.
    hook.update({ ...baseArgs, enabled: false, resetKey: 'pmesp|0|k2||0|0', netValue: 5000, inputToken: { id: 5 } });
    assert.equal(hook.current.effect, null);
    hook.update({ ...baseArgs, enabled: false, resetKey: 'pmesp|0|k2||0|0', netValue: 6500, inputToken: { id: 6 } });
    assert.equal(hook.current.effect, null);

    hook.unmount();
}

console.log('lastChangeEffect.test.ts passed');
