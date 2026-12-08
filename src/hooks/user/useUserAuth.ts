import { useCallback, useEffect, useState } from 'react';
import { useAuth } from '../../contexts/AuthContext';
import {
  getAdminSecurityState,
  type AdminSecurityState,
} from '../../services/auth/adminAccessService';

const EMPTY_ADMIN_STATE: AdminSecurityState = {
  isAdmin: false,
  isAdminCandidate: false,
  currentLevel: null,
  nextLevel: null,
  hasVerifiedTotp: false,
  needsMfaChallenge: false,
  verifiedTotpFactors: [],
  allFactors: [],
};

export const useUserAuth = () => {
  const auth = useAuth();
  const { user } = auth;
  const [adminState, setAdminState] = useState<{
    userId: string;
    state: AdminSecurityState;
  } | null>(null);
  const [refreshNonce, setRefreshNonce] = useState(0);

  const refreshAdminAccess = useCallback(() => {
    setRefreshNonce((prev) => prev + 1);
  }, []);

  useEffect(() => {
    if (!user) {
      setAdminState(null);
      return;
    }

    let active = true;
    getAdminSecurityState()
      .then((state) => {
        if (active) setAdminState({ userId: user.id, state });
      })
      .catch(() => {
        if (active) setAdminState({ userId: user.id, state: EMPTY_ADMIN_STATE });
      });

    return () => {
      active = false;
    };
  }, [user, refreshNonce]);

  const currentAccess =
    user && adminState?.userId === user.id ? adminState.state : null;

  return {
    ...auth,
    isAuthenticated: Boolean(user),
    isAdmin: currentAccess?.isAdmin ?? false,
    isAdminCandidate: currentAccess?.isAdminCandidate ?? false,
    needsMfaChallenge: currentAccess?.needsMfaChallenge ?? false,
    hasVerifiedTotp: currentAccess?.hasVerifiedTotp ?? false,
    currentAal: currentAccess?.currentLevel ?? null,
    verifiedTotpFactors: currentAccess?.verifiedTotpFactors ?? [],
    allMfaFactors: currentAccess?.allFactors ?? [],
    refreshAdminAccess,
    loading: auth.loading || (Boolean(user) && !currentAccess),
  };
};
