import { useEffect, useState } from 'react';
import type { CalculatorState, CourtConfig } from '../../types';
import { CAREER_PARAM, resolveCareerSelection } from '../../services/config/catalogCareerSelection';

interface UseCareerFromSearchArgs {
    locationSearch: string;
    /** Órgão da rota; a configuração anterior ainda pode estar carregada durante a troca. */
    slug: string | undefined;
    courtConfig: CourtConfig | null;
    /** Holerite salvo mantém o cargo gravado. */
    skip: boolean;
    updateMany: (patch: Partial<CalculatorState>) => void;
}

/** Abre o simulador com o cargo encontrado na busca, uma única vez: depois vale a escolha da pessoa. */
export function useCareerFromSearch({ locationSearch, slug, courtConfig, skip, updateMany }: UseCareerFromSearchArgs) {
    const [applied, setApplied] = useState(false);
    const career = new URLSearchParams(locationSearch).get(CAREER_PARAM);

    useEffect(() => {
        if (!career || applied || skip || !courtConfig || courtConfig.orgSlug !== slug?.trim().toLowerCase()) return;
        const selection = resolveCareerSelection(career, courtConfig);
        if (selection) updateMany(selection);
        setApplied(true);
    }, [career, applied, slug, courtConfig, skip, updateMany]);

    // A tela espera a escolha do link antes de iniciar seus próprios valores padrão.
    return Boolean(career && !applied && !skip && courtConfig);
}
