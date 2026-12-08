import {
  CALCULATOR_DRAFT_STORAGE_KEY,
  USER_AREA_LAST_CALCULATOR_STATE_KEY,
  USER_AREA_LAST_RESULT_ROWS_KEY,
} from '../constants/storage';

export const LEGACY_CALCULATOR_STORAGE_KEYS = [
  CALCULATOR_DRAFT_STORAGE_KEY,
  USER_AREA_LAST_CALCULATOR_STATE_KEY,
  USER_AREA_LAST_RESULT_ROWS_KEY,
] as const;

const AUTH_SESSION_CHANNEL = 'sds_auth_session_v1';
const AUTH_SESSION_RESET_SIGNAL_KEY = 'sds_auth_session_reset_signal_v1';

export type SessionResetReason = 'logout' | 'account_change' | 'expired';

export function clearLegacyCalculatorStorage(): void {
  if (typeof window === 'undefined') return;
  try {
    for (const key of LEGACY_CALCULATOR_STORAGE_KEYS) {
      window.localStorage.removeItem(key);
    }
  } catch {
    // Ignora falhas de localStorage em modo privado ou restrito.
  }
}

export function broadcastAuthSessionReset(reason: SessionResetReason): void {
  if (typeof window === 'undefined') return;
  const payload = { reason, ts: Date.now(), nonce: Math.random().toString(36).slice(2, 10) };

  try {
    if (typeof BroadcastChannel !== 'undefined') {
      const channel = new BroadcastChannel(AUTH_SESSION_CHANNEL);
      channel.postMessage(payload);
      channel.close();
    }
  } catch {
    // Ignora indisponibilidade de BroadcastChannel.
  }

  try {
    window.localStorage.setItem(AUTH_SESSION_RESET_SIGNAL_KEY, JSON.stringify(payload));
    window.localStorage.removeItem(AUTH_SESSION_RESET_SIGNAL_KEY);
  } catch {
    // Ignora falhas de localStorage.
  }
}

export function subscribeAuthSessionReset(
  listener: (reason: SessionResetReason) => void
): () => void {
  if (typeof window === 'undefined') {
    return () => {};
  }

  let channel: BroadcastChannel | null = null;
  const handleChannelMessage = (event: MessageEvent<{ reason?: SessionResetReason }>) => {
    listener(event.data?.reason || 'logout');
  };

  try {
    if (typeof BroadcastChannel !== 'undefined') {
      channel = new BroadcastChannel(AUTH_SESSION_CHANNEL);
      channel.addEventListener('message', handleChannelMessage);
    }
  } catch {
    channel = null;
  }

  const handleStorageEvent = (event: StorageEvent) => {
    if (event.key !== AUTH_SESSION_RESET_SIGNAL_KEY || !event.newValue) return;
    try {
      const parsed = JSON.parse(event.newValue) as { reason?: SessionResetReason };
      listener(parsed.reason || 'logout');
    } catch {
      listener('logout');
    }
  };

  window.addEventListener('storage', handleStorageEvent);

  return () => {
    window.removeEventListener('storage', handleStorageEvent);
    if (channel) {
      channel.removeEventListener('message', handleChannelMessage);
      channel.close();
    }
  };
}
