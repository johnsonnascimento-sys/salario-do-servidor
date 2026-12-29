import React from 'react';
import { AlertTriangle } from 'lucide-react';
import type { CalculatorState, CourtConfig } from '../../../types';
import { resolveOrgCapabilities } from '../../../services/config/orgCapabilities';
import { getDangerPayCumulationNotice, hasDangerPay } from '../../../utils/dangerPayCumulation';

/** Aviso sem bloqueio, nos cards de GAE/GAS e de Periculosidade. */
export function DangerPayCumulationNotice({ state, courtConfig }: { state: CalculatorState; courtConfig?: CourtConfig }) {
    if (!hasDangerPay(state)) return null;
    const caps = resolveOrgCapabilities(courtConfig);
    const isMpuNorm = caps.specificGratification.normativeProfile === 'mpu';
    const notice = getDangerPayCumulationNotice(state.gratEspecificaTipo, isMpuNorm, caps.occupationalPay.gasCumulationUnsettledOrgan);
    if (!notice) return null;
    return (
        <div role="alert" className="rounded-xl border border-amber-300 bg-amber-50 px-3.5 py-3 text-body-xs leading-relaxed text-amber-900 dark:border-amber-700/60 dark:bg-amber-950/30 dark:text-amber-200">
            <div className="flex items-start gap-2">
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600 dark:text-amber-400" aria-hidden="true" />
                <div className="space-y-1">
                    <p className="font-semibold">{notice.title}</p>
                    <p>{notice.text}</p>
                </div>
            </div>
        </div>
    );
}
