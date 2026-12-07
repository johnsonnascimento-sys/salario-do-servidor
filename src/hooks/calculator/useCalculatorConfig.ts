import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { CourtConfig } from '../../types';
import { configService } from '../../services/config';
import { mapEffectiveConfigToCourtConfig } from '../../services/config/mapEffectiveConfig';
import { supabase } from '../../lib/supabase';
import { AgencyCalculationEngine } from '../../services/agency/engine/AgencyCalculationEngine';

export type CalculatorUnavailableStatus = 'coming_soon' | 'error' | null;

type LoadedConfig = {
  slug: string | undefined;
  agency: { name: string; type: string; slug: string } | null;
  agencyService: AgencyCalculationEngine | null;
  courtConfig: CourtConfig | null;
  loadingAgency: boolean;
  loadingConfig: boolean;
  agencyError: string | null;
  configError: string | null;
  unavailableStatus: CalculatorUnavailableStatus;
};

const emptyConfig = (slug: string | undefined): LoadedConfig => ({
  slug,
  agency: null,
  agencyService: null,
  courtConfig: null,
  loadingAgency: Boolean(slug),
  loadingConfig: Boolean(slug),
  agencyError: null,
  configError: null,
  unavailableStatus: null,
});

export const useCalculatorConfig = (slug: string | undefined) => {
  const navigate = useNavigate();
  const normalizedSlug = slug?.trim().toLowerCase();
  const resolvedSlug = normalizedSlug === 'stm' ? 'jmu' : normalizedSlug;
  const [loaded, setLoaded] = useState<LoadedConfig>(() => emptyConfig(resolvedSlug));

  useEffect(() => {
    let cancelled = false;
    setLoaded(emptyConfig(resolvedSlug));

    const update = (patch: Partial<LoadedConfig>) => {
      if (!cancelled) {
        setLoaded((previous) => ({ ...previous, ...patch }));
      }
    };

    if (!resolvedSlug) {
      navigate('/');
      return () => {
        cancelled = true;
      };
    }

    let legacyResolved = false;
    let legacyMissing = false;
    let configResolved = false;
    let resolvedCourtConfig: CourtConfig | null = null;
    let resolvedConfigError: string | null = null;
    let resolvedUnavailableStatus: CalculatorUnavailableStatus = null;

    const deriveAgencyFromConfig = (courtConfig: CourtConfig) => ({
      slug: courtConfig.orgSlug || resolvedSlug,
      name: courtConfig.orgName || resolvedSlug.toUpperCase(),
      type: courtConfig.powerName || 'FEDERAL',
    });

    void (async () => {
      try {
        const { data } = await supabase
          .from('agencies')
          .select('name, type, slug')
          .eq('slug', resolvedSlug)
          .single();

        if (cancelled) return;
        legacyResolved = true;

        if (data) {
          const resolvedName = resolvedCourtConfig?.orgName || data.name;
          update({
            agency: { ...data, name: resolvedName },
            agencyService: new AgencyCalculationEngine(),
            agencyError: null,
            loadingAgency: false,
          });
          return;
        }

        legacyMissing = true;
        if (configResolved) {
          if (resolvedCourtConfig && resolvedCourtConfig.orgStatus !== 'coming_soon') {
            update({
              agency: deriveAgencyFromConfig(resolvedCourtConfig),
              agencyService: new AgencyCalculationEngine(),
              agencyError: null,
              loadingAgency: false,
            });
          } else {
            update({
              agencyError: resolvedConfigError || 'Órgão não encontrado na configuração.',
              loadingAgency: false,
            });
          }
        }
      } catch (error) {
        if (cancelled) return;
        legacyResolved = true;
        legacyMissing = true;
        if (configResolved) {
          if (resolvedCourtConfig && resolvedCourtConfig.orgStatus !== 'coming_soon') {
            update({
              agency: deriveAgencyFromConfig(resolvedCourtConfig),
              agencyService: new AgencyCalculationEngine(),
              agencyError: null,
              loadingAgency: false,
            });
          } else {
            update({
              agencyError: resolvedConfigError || (error instanceof Error ? error.message : 'Não foi possível carregar a agência.'),
              loadingAgency: false,
            });
          }
        }
      }
    })();

    void (async () => {
      try {
        const effective = await configService.getEffectiveConfig(resolvedSlug);
        if (cancelled) return;

        const mapped = mapEffectiveConfigToCourtConfig(effective);
        configResolved = true;

        if (mapped.orgStatus === 'coming_soon') {
          const message = `O simulador para ${mapped.orgName || resolvedSlug.toUpperCase()} está em desenvolvimento e estará disponível em breve.`;
          resolvedConfigError = message;
          resolvedUnavailableStatus = 'coming_soon';
          update({
            configError: message,
            unavailableStatus: 'coming_soon',
            loadingConfig: false,
            ...(legacyMissing ? { agencyError: message, loadingAgency: false } : {}),
          });
          return;
        }

        resolvedCourtConfig = mapped;
        if (!cancelled) {
          setLoaded((previous) => ({
            ...previous,
            courtConfig: mapped,
            configError: null,
            unavailableStatus: null,
            loadingConfig: false,
            agency: previous.agency
              ? { ...previous.agency, name: mapped.orgName || previous.agency.name }
              : legacyResolved && legacyMissing
                ? deriveAgencyFromConfig(mapped)
                : previous.agency,
            agencyService: previous.agencyService ?? (legacyResolved && legacyMissing ? new AgencyCalculationEngine() : null),
            agencyError: legacyResolved && legacyMissing ? null : previous.agencyError,
            loadingAgency: legacyResolved && legacyMissing ? false : previous.loadingAgency,
          }));
        }
      } catch (error) {
        if (cancelled) return;
        configResolved = true;
        const message = error instanceof Error ? error.message : 'Configuração não encontrada.';
        const status: CalculatorUnavailableStatus =
          (error as { code?: string })?.code === 'ORG_COMING_SOON' ? 'coming_soon' : 'error';
        resolvedConfigError = message;
        resolvedUnavailableStatus = status;

        update({
          configError: message,
          unavailableStatus: status,
          loadingConfig: false,
          ...(legacyMissing ? { agencyError: message, loadingAgency: false } : {}),
        });
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [resolvedSlug, navigate]);

  // Route changes hide the previous org before effects run.
  const current = loaded.slug === resolvedSlug ? loaded : emptyConfig(resolvedSlug);
  return {
    agency: current.agency,
    agencyService: current.agencyService,
    loadingAgency: current.loadingAgency,
    courtConfig: current.courtConfig,
    loadingConfig: current.loadingConfig,
    agencyError: current.agencyError,
    configError: current.configError,
    unavailableStatus: current.unavailableStatus,
  };
};
