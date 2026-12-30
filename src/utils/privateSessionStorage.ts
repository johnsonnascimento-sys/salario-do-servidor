import {
  CALCULATOR_DRAFT_STORAGE_KEY,
  CALCULATOR_SHORTCUT_HANDLED_STORAGE_KEY,
  CALCULATOR_TAB_DRAFT_STORAGE_KEY,
  QUICK_SIMULATION_TAB_DRAFT_STORAGE_KEY,
  USER_AREA_LAST_CALCULATOR_STATE_KEY,
  USER_AREA_LAST_RESULT_ROWS_KEY,
} from '../constants/storage';

export const LEGACY_CALCULATOR_STORAGE_KEYS = [
  CALCULATOR_DRAFT_STORAGE_KEY,
  USER_AREA_LAST_CALCULATOR_STATE_KEY,
  USER_AREA_LAST_RESULT_ROWS_KEY,
] as const;

const TAB_DRAFT_STORAGE_KEYS = [
  CALCULATOR_TAB_DRAFT_STORAGE_KEY,
  QUICK_SIMULATION_TAB_DRAFT_STORAGE_KEY,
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

/** Apaga o rascunho da calculadora guardado nesta aba. */
export function clearCalculatorDraft(): void {
  try {
    window.sessionStorage.removeItem(CALCULATOR_TAB_DRAFT_STORAGE_KEY);
  } catch {
    // Sem acesso ao armazenamento, não há rascunho para apagar.
  }
}

/** Apaga o rascunho da simulação rápida guardado nesta aba. */
export function clearQuickSimulationDraft(): void {
  try {
    window.sessionStorage.removeItem(QUICK_SIMULATION_TAB_DRAFT_STORAGE_KEY);
  } catch {
    // Sem acesso ao armazenamento, não há rascunho para apagar.
  }
}

/** Apaga a marca técnica de atalhos por `#` já tratados nesta aba. */
export function clearCalculatorShortcutHandled(): void {
  try {
    window.sessionStorage.removeItem(CALCULATOR_SHORTCUT_HANDLED_STORAGE_KEY);
  } catch {
    // Sem acesso ao armazenamento, não há marca para apagar.
  }
}

/** Próximo número de sequência entre os rascunhos da aba, sem depender do relógio. */
export function nextTabDraftSeq(): number {
  let maxSeq = 0;
  for (const key of TAB_DRAFT_STORAGE_KEYS) {
    try {
      const stored = window.sessionStorage.getItem(key);
      if (!stored) continue;
      const seq = (JSON.parse(stored) as { seq?: unknown } | null)?.seq;
      if (typeof seq === 'number' && Number.isSafeInteger(seq) && seq > maxSeq) {
        maxSeq = seq;
      }
    } catch {
      // Ignora leitura inválida ou bloqueada.
    }
  }
  return maxSeq + 1;
}

/** Resumo curto do código da conta: diz só se o rascunho é da mesma conta. `null` para visitante. */
export function draftAccountMark(userId: string | null | undefined): string | null {
  if (!userId) return null;
  let hash = 0x811c9dc5;
  for (let index = 0; index < userId.length; index += 1) {
    hash = Math.imul(hash ^ userId.charCodeAt(index), 0x01000193);
  }
  return (hash >>> 0).toString(16).padStart(8, '0');
}

/** A sessão pode terminar com a aba fechada: ao reabrir, rascunhos de outra conta saem. Os de visitante ficam. */
export function clearCalculatorDraftFromOtherAccount(userId: string | null): void {
  const expected = draftAccountMark(userId);
  for (const key of TAB_DRAFT_STORAGE_KEYS) {
    try {
      const stored = window.sessionStorage.getItem(key);
      if (!stored) continue;
      const account = (JSON.parse(stored) as { account?: string | null } | null)?.account ?? null;
      if (account !== null && account !== expected) {
        window.sessionStorage.removeItem(key);
        clearCalculatorShortcutHandled();
      }
    } catch {
      try {
        window.sessionStorage.removeItem(key);
        clearCalculatorShortcutHandled();
      } catch {
        // Ignora falha ao limpar chave inacessível.
      }
    }
  }
}

/** Saída, expiração e troca de conta: apaga os rascunhos da aba e as chaves antigas. Holerites salvos ficam no banco. */
export function clearPrivateCalculatorData(): void {
  clearLegacyCalculatorStorage();
  clearCalculatorDraft();
  clearQuickSimulationDraft();
  clearCalculatorShortcutHandled();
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
