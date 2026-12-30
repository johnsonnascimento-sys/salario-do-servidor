import React from 'react';
import { ArrowDown, ArrowUp, Minus } from 'lucide-react';
import { formatLastChangeTexts, type LastChangeEffect } from './hooks/useLastChangeEffect';

interface LastChangeNoticeProps {
    effect?: LastChangeEffect | null;
    variant: 'full' | 'compact' | 'detail';
    className?: string;
}

const getVisual = (effect: LastChangeEffect) => {
    if (effect.kind === 'increase') {
        return { Icon: ArrowUp, color: 'text-brand-green' };
    }
    if (effect.kind === 'decrease') {
        return { Icon: ArrowDown, color: 'text-error-300' };
    }
    if (effect.kind === 'dailies_only') {
        return {
            Icon: effect.diffDailiesCents > 0 ? ArrowUp : ArrowDown,
            color: 'text-brand-sky',
        };
    }
    return { Icon: Minus, color: 'text-neutral-200' };
};

export const LastChangeNotice: React.FC<LastChangeNoticeProps> = ({
    effect,
    variant,
    className = '',
}) => {
    if (!effect) return null;
    const { headline, detail, dailiesDetail } = formatLastChangeTexts(effect);
    const { Icon, color } = getVisual(effect);

    if (variant === 'detail') {
        if (!detail && !dailiesDetail) return null;
        return (
            <div
                data-last-change-detail
                className={`space-y-1 rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-body-xs text-neutral-100 ${className}`}
            >
                {detail && <p className="tabular-nums">{detail}</p>}
                {dailiesDetail && (
                    <p data-last-change-dailies className="font-semibold tabular-nums text-brand-sky">
                        {dailiesDetail}
                    </p>
                )}
            </div>
        );
    }

    if (variant === 'compact') {
        return (
            <p
                data-last-change-effect={effect.kind}
                className={`flex items-center gap-1 truncate text-body-xs font-semibold ${color} ${className}`}
            >
                <Icon size={13} className="shrink-0" aria-hidden="true" />
                <span className="truncate">{headline}</span>
            </p>
        );
    }

    return (
        <div
            data-last-change-effect={effect.kind}
            className={`space-y-0.5 rounded-xl border border-white/10 bg-white/5 px-3 py-2 ${className}`}
        >
            <p className={`flex items-center gap-1.5 text-body-xs font-semibold ${color}`}>
                <Icon size={14} className="shrink-0" aria-hidden="true" />
                <span>{headline}</span>
            </p>
            {detail && (
                <p className="pl-5 text-body-xs tabular-nums text-neutral-200">
                    {detail}
                </p>
            )}
            {dailiesDetail && (
                <p data-last-change-dailies className="pl-5 text-body-xs font-semibold tabular-nums text-brand-sky">
                    {dailiesDetail}
                </p>
            )}
        </div>
    );
};
