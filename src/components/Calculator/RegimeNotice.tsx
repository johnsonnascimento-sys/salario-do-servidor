import React from 'react';
import type { RegimeNet } from '../../hooks/calculator/useRegimeNets';
import { formatCurrency } from '../../utils/calculations';
import { FUNPRESP_EXCLUDED_TEXT, PENSION_REGIME_LABEL, pensionRegimeShortText, pensionRegimeText, type PensionRegimeStatus } from '../../utils/pensionRegimeStatus';

export interface RegimeNoticeData {
    status: PensionRegimeStatus;
    /** Só com a resposta "Não sei" e o cálculo dos dois regimes concluído. */
    nets: RegimeNet[] | null;
    /** Leva à pergunta em "Dados básicos". */
    onConfirm: () => void;
}

const TONES = {
    dark: {
        text: 'text-neutral-200', pending: 'text-warning-200',
        button: 'text-white decoration-white/50 focus-visible:outline-brand-sky',
        box: 'border-white/15 bg-white/5 dark:bg-neutral-800/80', value: 'text-white',
    },
    light: {
        text: 'text-neutral-600 dark:text-neutral-300', pending: 'text-warning-800 dark:text-warning-200',
        button: 'text-brand-blue decoration-brand-blue/40 focus-visible:outline-brand-blue dark:text-brand-sky dark:focus-visible:outline-brand-sky',
        box: 'border-neutral-200 bg-neutral-50 dark:border-neutral-700 dark:bg-neutral-800', value: 'text-brand-ink dark:text-white',
    },
} as const;

/** O líquido do holerite nos dois regimes, lado a lado. */
export const RegimeNets: React.FC<{ nets: RegimeNet[]; tone: keyof typeof TONES }> = ({ nets, tone }) => (
    <dl aria-label="Líquido do contracheque nos dois regimes" className="grid grid-cols-1 gap-2 min-[360px]:grid-cols-2">
        {nets.map(({ group, net, inUse, funprespExcluded }) => (
            <div key={group} className={`min-w-0 rounded-xl border px-3 py-2 ${TONES[tone].box}`}>
                <dt className={`text-body-xs ${TONES[tone].text}`}>
                    {PENSION_REGIME_LABEL[group].replace(/^./, letter => letter.toUpperCase())}{inUse && ' (em uso)'}
                </dt>
                <dd className={`mt-0.5 font-mono text-body font-bold tabular-nums ${TONES[tone].value}`}>{formatCurrency(net)}</dd>
                {funprespExcluded && <dd className={`text-body-xs ${TONES[tone].text}`}>{FUNPRESP_EXCLUDED_TEXT}</dd>}
            </div>
        ))}
    </dl>
);

/** Acompanha todo líquido da calculadora: diz o regime usado e se ele foi confirmado. */
export const RegimeNotice: React.FC<{
    notice?: RegimeNoticeData | null;
    tone: keyof typeof TONES;
    showNets?: boolean;
    /** Texto curto, com "Confirmar" sempre ao lado: barra do celular. */
    compact?: boolean;
    className?: string;
}> = ({ notice, tone, showNets = false, compact = false, className = '' }) => {
    if (!notice) return null;
    const pending = notice.status.confirmation === 'nao_confirmado';
    return (
        <div data-regime-previdenciario className={`space-y-2 ${className}`}>
            <div className={`flex items-center ${compact ? 'justify-between gap-x-2' : 'flex-wrap gap-x-3'}`}>
                <p className={`min-w-0 text-body-xs ${pending ? TONES[tone].pending : TONES[tone].text}`}>
                    {compact ? <><span className="sr-only">Regime: </span>{pensionRegimeShortText(notice.status)}</> : pensionRegimeText(notice.status)}
                </p>
                {pending && (
                    <button type="button" aria-label="Confirmar regime previdenciário" onClick={notice.onConfirm}
                        className={`-my-2 inline-flex min-h-11 shrink-0 items-center text-body-xs font-bold underline underline-offset-4 focus-visible:outline focus-visible:outline-2 ${TONES[tone].button}`}>
                        Confirmar
                    </button>
                )}
            </div>
            {showNets && notice.nets && <RegimeNets nets={notice.nets} tone={tone} />}
        </div>
    );
};
