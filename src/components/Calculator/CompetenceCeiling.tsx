import React from 'react';
import type { CourtConfig } from '../../types';
import { resolveEffectiveConstitutionalCeiling } from '../../services/config/constitutionalCeiling';
import { formatCurrency } from '../../utils/calculations';

type CeilingConfig = Pick<CourtConfig, 'constitutionalCeilingReference' | 'constitutionalCeilingSubcap'>;

export function CompetenceCeiling({ config, year, month }: { config: CeilingConfig; year: number; month: number }) {
    const { constitutionalCeilingReference: reference, constitutionalCeilingSubcap: subcap } = config;
    const effective = subcap && resolveEffectiveConstitutionalCeiling(reference, subcap, year, month);

    const lineClass = 'text-body-xs text-neutral-600 dark:text-neutral-300';
    const linkClass = 'font-semibold text-brand-blue underline decoration-brand-blue/40 hover:decoration-brand-blue dark:text-brand-sky dark:decoration-brand-sky/40 dark:hover:decoration-brand-sky';

    if (!subcap) return null;

    return (
        <div className="mt-2 space-y-1.5">
            <p className={lineClass} aria-live="polite">{effective?.isSubcap ? <>
                Subteto efetivo ({effective.subcapLabel}) <strong className="font-mono tabular-nums text-brand-ink dark:text-white">{formatCurrency(effective.amount)}</strong>
                {' · '}
                <a className={linkClass} href={effective.source} target="_blank" rel="noreferrer">Fonte do subteto</a>
            </> : 'Subteto sem referência aplicável para esta competência'}</p>
        </div>
    );
}
