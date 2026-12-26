import { useEffect, useRef } from 'react';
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
    const appliedRef = useRef(false);

    useEffect(() => {
        if (appliedRef.current || skip || !courtConfig || courtConfig.orgSlug !== slug?.toLowerCase()) return;
        appliedRef.current = true;
        const career = new URLSearchParams(locationSearch).get(CAREER_PARAM);
        const selection = career ? resolveCareerSelection(career, courtConfig) : null;
        if (selection) updateMany(selection);
    }, [locationSearch, slug, courtConfig, skip, updateMany]);
}
