import { createContext, useContext, useEffect, useRef, useState, ReactNode } from 'react';
import { Session, User } from '@supabase/supabase-js';
import { supabase } from '../lib/supabase';
import {
  broadcastAuthSessionReset,
  clearCalculatorDraftFromOtherAccount,
  clearLegacyCalculatorStorage,
  clearPrivateCalculatorData,
  subscribeAuthSessionReset,
} from '../utils/privateSessionStorage';

interface AuthContextType {
  session: Session | null;
  user: User | null;
  signOut: () => Promise<void>;
  loading: boolean;
  sessionEpoch: number;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [sessionEpoch, setSessionEpoch] = useState(0);
  const lastUserIdRef = useRef<string | null>(null);
  const hadSessionRef = useRef(false);

  useEffect(() => {
    clearLegacyCalculatorStorage();

    const applySessionUpdate = (event: string, nextSession: Session | null) => {
      const nextUserId = nextSession?.user?.id ?? null;
      const prevUserId = lastUserIdRef.current;
      const sessionExpiredOrSignedOut =
        event === 'SIGNED_OUT' || (hadSessionRef.current && !nextSession);
      const accountChanged = Boolean(prevUserId && nextUserId && prevUserId !== nextUserId);

      clearCalculatorDraftFromOtherAccount(nextUserId);
      if (sessionExpiredOrSignedOut || accountChanged) {
        clearPrivateCalculatorData();
        broadcastAuthSessionReset(
          accountChanged ? 'account_change' : event === 'SIGNED_OUT' ? 'logout' : 'expired'
        );
        setSessionEpoch((prev) => prev + 1);
      }

      lastUserIdRef.current = nextUserId;
      hadSessionRef.current = Boolean(nextSession);
      setSession(nextSession);
      setUser(nextSession?.user ?? null);
      setLoading(false);
    };

    supabase.auth.getSession().then(({ data: { session: initialSession } }) => {
      applySessionUpdate('INITIAL_SESSION', initialSession);
    });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event, nextSession) => {
      applySessionUpdate(event, nextSession);
    });

    const unsubscribeCrossTab = subscribeAuthSessionReset(() => {
      clearPrivateCalculatorData();
      setSessionEpoch((prev) => prev + 1);
      supabase.auth.getSession().then(({ data: { session: syncedSession } }) => {
        lastUserIdRef.current = syncedSession?.user?.id ?? null;
        hadSessionRef.current = Boolean(syncedSession);
        setSession(syncedSession);
        setUser(syncedSession?.user ?? null);
      });
    });

    return () => {
      subscription.unsubscribe();
      unsubscribeCrossTab();
    };
  }, []);

  const signOut = async () => {
    lastUserIdRef.current = null;
    hadSessionRef.current = false;
    clearPrivateCalculatorData();
    broadcastAuthSessionReset('logout');
    setSessionEpoch((prev) => prev + 1);
    await supabase.auth.signOut();
  };

  const value = {
    session,
    user,
    signOut,
    loading,
    sessionEpoch,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
