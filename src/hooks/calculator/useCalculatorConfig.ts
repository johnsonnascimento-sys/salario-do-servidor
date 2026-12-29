import { useState, useEffect, useRef } from 'react';
import { useNavigate, type Location } from 'react-router-dom';
import type { CourtConfig, PowerHubDefinition } from '../../types';
import { configService, OrgArchivedError, OrgComingSoonError } from '../../services/config';
import { catalogCalculatorGroups, getPowerHubByBranch, getPowerHubBySlug } from '../../services/config/catalogCalculatorGroups';
import { mapEffectiveConfigToCourtConfig } from '../../services/config/mapEffectiveConfig';
import { getPublicOrgCatalogItem, listArchivedOrgs } from '../../services/config/orgCatalogService';
import { AgencyCalculationEngine } from '../../services/agency/engine/AgencyCalculationEngine';

export type CalculatorUnavailableStatus = 'coming_soon' | 'archived' | 'not_found' | 'error' | null;

type LoadedConfig = {
  slug: string | undefined;
  agency: { name: string; type: string; slug: string } | null;
  agencyService: AgencyCalculationEngine | null;
  courtConfig: CourtConfig | null;
  loading: boolean;
  activeHub: PowerHubDefinition | null;
  agencyError: string | null;
  configError: string | null;
  unavailableStatus: CalculatorUnavailableStatus;
};

const emptyConfig = (slug: string | undefined): LoadedConfig => ({
  slug,
  agency: null,
  agencyService: null,
  courtConfig: null,
  loading: Boolean(slug),
  activeHub: null,
  agencyError: null,
  configError: null,
  unavailableStatus: null,
});

export const useCalculatorConfig = (slug: string | undefined, location?: Location) => {
  const navigate = useNavigate();
  const latestLocation = useRef(location);
  latestLocation.current = location;
  const resolvedSlug = slug?.trim().toLowerCase();
  const [loaded, setLoaded] = useState<LoadedConfig>(() => emptyConfig(resolvedSlug));

  useEffect(() => {
    let cancelled = false;
    const initial = emptyConfig(resolvedSlug);
    setLoaded(initial);

    if (!resolvedSlug) {
      navigate('/');
      return;
    }

    const hub = getPowerHubBySlug(resolvedSlug);
    if (hub) {
      setLoaded({ ...initial, activeHub: hub, loading: false });
      return;
    }

    const finish = (result: Partial<LoadedConfig>) => {
      if (!cancelled) setLoaded({ ...initial, ...result, loading: false });
    };

    void (async () => {
      try {
        const org = await getPublicOrgCatalogItem(resolvedSlug);
        if (cancelled) return;

        // O catálogo público não lista arquivados: a consulta extra só ocorre quando o órgão falta nele.
        const archived = org ? org.status === 'archived' : (await listArchivedOrgs()).some((item) => item.org_slug === resolvedSlug);
        if (cancelled) return;
        if (archived) throw new OrgArchivedError(resolvedSlug);

        if (!org || org.status === 'coming_soon') {
          const group = catalogCalculatorGroups.find(({ members }) => members.includes(resolvedSlug));
          const generalSlug = org && getPowerHubByBranch(org.branch)?.general_slug;
          for (const target of [group?.org_slug, generalSlug]) {
            if (!target || target === resolvedSlug) continue;
            const available = await getPublicOrgCatalogItem(target);
            if (cancelled) return;
            if (available?.status === 'active' || available?.status === 'beta') {
              const { search, hash, state: navigationState } = latestLocation.current ?? {};
              navigate({ pathname: `/simulador/${available.org_slug}`, search, hash }, { replace: true, state: navigationState });
              return;
            }
          }
        }

        if (!org) {
          finish({
            agencyError: 'Órgão não encontrado no catálogo de simuladores.',
            unavailableStatus: 'not_found',
          });
          return;
        }

        if (org.status === 'coming_soon') {
          throw new OrgComingSoonError(org.org_slug, org.org_name);
        }

        const effective = await configService.getEffectiveConfig(org.org_slug);
        if (cancelled) return;

        finish({
          agency: { slug: effective.org_slug, name: effective.org_name, type: effective.power_name },
          agencyService: new AgencyCalculationEngine(),
          courtConfig: mapEffectiveConfigToCourtConfig(effective),
        });
      } catch (error) {
        finish({
          configError: error instanceof Error ? error.message : 'Não foi possível carregar o simulador. Tente novamente.',
          unavailableStatus: error instanceof OrgComingSoonError
            ? 'coming_soon'
            : error instanceof OrgArchivedError ? 'archived' : 'error',
        });
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [resolvedSlug, navigate]);

  // Hide the previous org immediately when the route changes.
  const current = loaded.slug === resolvedSlug ? loaded : emptyConfig(resolvedSlug);
  return {
    agency: current.agency,
    agencyService: current.agencyService,
    loadingAgency: current.loading,
    activeHub: current.activeHub,
    courtConfig: current.courtConfig,
    loadingConfig: current.loading,
    agencyError: current.agencyError,
    configError: current.configError,
    unavailableStatus: current.unavailableStatus,
  };
};
