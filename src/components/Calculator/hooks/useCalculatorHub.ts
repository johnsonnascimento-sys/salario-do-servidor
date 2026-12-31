import { useCallback, useEffect, useMemo, useRef, useState, type Dispatch, type SetStateAction } from 'react';
import type { NavigateFunction } from 'react-router-dom';
import type { CalculatorState, CourtConfig, PowerHubDefinition, PublicOrgCatalogItem } from '../../../types';
import { getPowerHubByBranch, isGeneralRuleOrgSlug } from '../../../services/config/catalogCalculatorGroups';
import { listRawPublicOrgCatalog } from '../../../services/config/orgCatalogService';
import { sanitizeStateForOrgSwitch } from '../../../utils/orgSwitchSanitizer';

const SWITCHER_BRANCHES = new Set(['pju', 'mpu']);

interface UseCalculatorHubArgs {
  routeHub: PowerHubDefinition | null;
  courtConfig: CourtConfig | null;
  state: CalculatorState;
  setState: Dispatch<SetStateAction<CalculatorState>>;
  navigate: NavigateFunction;
  locationSearch: string;
}

export interface HubSwitchFeedback {
  title: string;
  adjustments: string[];
}

export function useCalculatorHub({
  routeHub,
  courtConfig,
  state,
  setState,
  navigate,
  locationSearch,
}: UseCalculatorHubArgs) {
  const hub = useMemo(
    () => routeHub ?? (courtConfig?.orgBranch ? getPowerHubByBranch(courtConfig.orgBranch) ?? null : null),
    [routeHub, courtConfig?.orgBranch]
  );
  const canSwitchOrg = Boolean(
    routeHub || (courtConfig?.orgBranch && SWITCHER_BRANCHES.has(courtConfig.orgBranch))
  );

  const [hubMembers, setHubMembers] = useState<PublicOrgCatalogItem[]>([]);
  const [switcherMembers, setSwitcherMembers] = useState<PublicOrgCatalogItem[]>([]);
  const [loadingHubMembers, setLoadingHubMembers] = useState(false);
  const [switcherOpen, setSwitcherOpen] = useState(false);
  const [switchFeedback, setSwitchFeedback] = useState<HubSwitchFeedback | null>(null);
  const lastOrgSlugRef = useRef<string | undefined>(undefined);
  const latestStateRef = useRef(state);
  latestStateRef.current = state;

  useEffect(() => {
    if (!hub && !canSwitchOrg) {
      setHubMembers([]);
      setSwitcherMembers([]);
      return;
    }
    let active = true;
    setLoadingHubMembers(true);
    listRawPublicOrgCatalog()
      .then((items) => {
        if (!active) return;
        setHubMembers(hub ? items.filter((item) => item.branch === hub.branch) : []);
        setSwitcherMembers(
          canSwitchOrg
            ? items.filter(
                (item) =>
                  SWITCHER_BRANCHES.has(item.branch) &&
                  !isGeneralRuleOrgSlug(item.org_slug, item.branch)
              )
            : []
        );
      })
      .finally(() => {
        if (active) setLoadingHubMembers(false);
      });
    return () => {
      active = false;
    };
  }, [hub, canSwitchOrg]);

  useEffect(() => {
    const nextSlug = courtConfig?.orgSlug;
    if (!nextSlug || !courtConfig) return;

    const prevSlug = lastOrgSlugRef.current;
    lastOrgSlugRef.current = nextSlug;

    if (!prevSlug || prevSlug === nextSlug) return;

    const { nextState, adjustments } = sanitizeStateForOrgSwitch(latestStateRef.current, courtConfig);
    if (adjustments.length > 0 || nextState !== latestStateRef.current) {
      setState(nextState);
    }
    setSwitchFeedback({
      title: `Órgão alterado para ${courtConfig.orgName || courtConfig.orgShortName || nextSlug}.`,
      adjustments,
    });
  }, [courtConfig, setState]);

  const selectHubOrg = useCallback(
    (targetSlug: string) => {
      setSwitcherOpen(false);
      if (targetSlug === courtConfig?.orgSlug) return;
      navigate(`/simulador/${targetSlug}${locationSearch}`);
    },
    [courtConfig?.orgSlug, navigate, locationSearch]
  );

  const openSwitcher = useCallback(() => setSwitcherOpen(true), []);
  const closeSwitcher = useCallback(() => setSwitcherOpen(false), []);
  const dismissSwitchFeedback = useCallback(() => setSwitchFeedback(null), []);

  return {
    hub,
    canSwitchOrg,
    hubMembers,
    switcherMembers,
    loadingHubMembers,
    switcherOpen,
    openSwitcher,
    closeSwitcher,
    selectHubOrg,
    switchFeedback,
    dismissSwitchFeedback,
    isGeneralHubProfile: Boolean(hub && courtConfig?.orgSlug === hub.general_slug),
  };
}
