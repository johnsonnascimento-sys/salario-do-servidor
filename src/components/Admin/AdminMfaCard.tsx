import React, { useState } from 'react';
import { CheckCircle2, KeyRound, ShieldAlert, ShieldCheck, Trash2 } from 'lucide-react';
import {
  challengeAndVerifyAdminTotp,
  enrollAdminTotp,
  unenrollAdminTotp,
  type AdminMfaFactor,
} from '../../services/auth/adminAccessService';

interface AdminMfaCardProps {
  mode: 'manage' | 'challenge';
  currentAal: 'aal1' | 'aal2' | null;
  hasVerifiedTotp: boolean;
  verifiedFactors: AdminMfaFactor[];
  allFactors?: AdminMfaFactor[];
  onVerifiedOrUpdated: () => void;
}

export default function AdminMfaCard({
  mode,
  currentAal,
  hasVerifiedTotp,
  verifiedFactors,
  allFactors = [],
  onVerifiedOrUpdated,
}: AdminMfaCardProps) {
  const [selectedFactorId, setSelectedFactorId] = useState(verifiedFactors[0]?.id || '');
  const [challengeCode, setChallengeCode] = useState('');
  const [enrollment, setEnrollment] = useState<{
    factorId: string;
    qrCode: string;
    secret: string;
  } | null>(null);
  const [enrollCode, setEnrollCode] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const activeFactorId = selectedFactorId || verifiedFactors[0]?.id || '';

  const handleChallengeSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeFactorId) {
      setError('Nenhum fator TOTP verificado encontrado.');
      return;
    }
    setBusy(true);
    setError(null);
    setSuccess(null);
    try {
      await challengeAndVerifyAdminTotp(activeFactorId, challengeCode);
      setChallengeCode('');
      setSuccess('Segundo fator validado (AAL2).');
      onVerifiedOrUpdated();
    } catch (err) {
      setError((err as Error).message || 'Código inválido.');
    } finally {
      setBusy(false);
    }
  };

  const handleStartEnroll = async () => {
    setBusy(true);
    setError(null);
    setSuccess(null);
    try {
      const unverified = allFactors.filter((f) => f.status !== 'verified');
      for (const factor of unverified) {
        await unenrollAdminTotp(factor.id).catch(() => null);
      }
      const data = await enrollAdminTotp();
      setEnrollment({
        factorId: data.factorId,
        qrCode: data.qrCode,
        secret: data.secret,
      });
    } catch (err) {
      setError((err as Error).message || 'Erro ao iniciar cadastro de MFA.');
    } finally {
      setBusy(false);
    }
  };

  const handleConfirmEnroll = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!enrollment) return;
    setBusy(true);
    setError(null);
    setSuccess(null);
    try {
      await challengeAndVerifyAdminTotp(enrollment.factorId, enrollCode);
      setEnrollment(null);
      setEnrollCode('');
      setSuccess('Autenticação em duas etapas ativada com sucesso.');
      onVerifiedOrUpdated();
    } catch (err) {
      setError((err as Error).message || 'Falha ao validar código do autenticador.');
    } finally {
      setBusy(false);
    }
  };

  const handleRemoveFactor = async (factorId: string) => {
    if (!window.confirm('Remover este fator MFA? Isso exigirá novo cadastro para acesso administrativo.')) {
      return;
    }
    setBusy(true);
    setError(null);
    setSuccess(null);
    try {
      await unenrollAdminTotp(factorId);
      setSuccess('Fator MFA removido.');
      onVerifiedOrUpdated();
    } catch (err) {
      setError((err as Error).message || 'Erro ao remover fator MFA (requer sessão AAL2).');
    } finally {
      setBusy(false);
    }
  };

  if (mode === 'challenge') {
    return (
      <div className="bg-white border border-gray-200 rounded-2xl p-6 shadow-md max-w-md w-full space-y-4">
        <div className="flex items-center gap-3">
          <div className="h-10 w-10 rounded-full bg-secondary-50 text-secondary-600 flex items-center justify-center">
            <KeyRound className="h-5 w-5" />
          </div>
          <div>
            <h2 className="text-body-xl font-bold text-gray-900">Verificação em duas etapas (MFA)</h2>
            <p className="text-body-sm text-gray-500">Informe o código de 6 dígitos do seu aplicativo autenticador.</p>
          </div>
        </div>

        {error && <div className="rounded-lg border border-error-300 bg-error-50 text-error-700 px-3 py-2 text-body-sm">{error}</div>}
        {success && <div className="rounded-lg border border-success-300 bg-success-50 text-success-700 px-3 py-2 text-body-sm">{success}</div>}

        <form onSubmit={handleChallengeSubmit} className="space-y-3">
          {verifiedFactors.length > 1 && (
            <select
              value={activeFactorId}
              onChange={(e) => setSelectedFactorId(e.target.value)}
              className="w-full rounded-lg border border-gray-300 px-3 py-2 text-body text-gray-900"
            >
              {verifiedFactors.map((factor) => (
                <option key={factor.id} value={factor.id}>
                  {factor.friendly_name || factor.id}
                </option>
              ))}
            </select>
          )}
          <input
            type="text"
            inputMode="numeric"
            autoComplete="one-time-code"
            maxLength={6}
            value={challengeCode}
            onChange={(e) => setChallengeCode(e.target.value.replace(/\D/g, ''))}
            placeholder="000000"
            required
            className="w-full rounded-lg border border-gray-300 px-3 py-2.5 text-center tracking-widest font-mono text-body-lg text-gray-900"
          />
          <button
            type="submit"
            disabled={busy || challengeCode.length !== 6}
            className="w-full rounded-lg bg-secondary-600 hover:bg-secondary-700 text-white font-semibold py-2.5 disabled:opacity-50"
          >
            {busy ? 'Validando...' : 'Confirmar código'}
          </button>
        </form>
      </div>
    );
  }

  return (
    <section className="bg-white border border-gray-200 rounded-xl p-6 shadow-sm space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          {hasVerifiedTotp ? (
            <ShieldCheck className="h-6 w-6 text-success-600" />
          ) : (
            <ShieldAlert className="h-6 w-6 text-warning-600" />
          )}
          <div>
            <h2 className="text-body-xl font-bold text-gray-900">Segurança administrativa (MFA / TOTP)</h2>
            <p className="text-body-sm text-gray-500">
              Nível da sessão: <strong>{currentAal || 'aal1'}</strong> ·{' '}
              {hasVerifiedTotp
                ? 'Segundo fator TOTP cadastrado e ativo.'
                : 'Cadastre um aplicativo autenticador antes da exigência obrigatória de AAL2.'}
            </p>
          </div>
        </div>
        {!enrollment && (
          <button
            type="button"
            onClick={() => void handleStartEnroll()}
            disabled={busy}
            className="px-4 py-2 rounded-lg bg-secondary-600 hover:bg-secondary-700 text-white text-body-sm font-semibold disabled:opacity-50"
          >
            {hasVerifiedTotp ? 'Adicionar outro autenticador' : 'Configurar MFA (TOTP)'}
          </button>
        )}
      </div>

      {error && <div className="rounded-lg border border-error-300 bg-error-50 text-error-700 px-3 py-2 text-body-sm">{error}</div>}
      {success && <div className="rounded-lg border border-success-300 bg-success-50 text-success-700 px-3 py-2 text-body-sm">{success}</div>}

      {verifiedFactors.length > 0 && (
        <div className="space-y-2">
          {verifiedFactors.map((factor) => (
            <div key={factor.id} className="flex items-center justify-between border border-gray-200 rounded-lg px-3 py-2 text-body-sm">
              <span className="inline-flex items-center gap-2 text-gray-700">
                <CheckCircle2 className="h-4 w-4 text-success-600" />
                {factor.friendly_name || 'Autenticador TOTP'} ({factor.id.slice(0, 8)}…)
              </span>
              {currentAal === 'aal2' && (
                <button
                  type="button"
                  onClick={() => void handleRemoveFactor(factor.id)}
                  disabled={busy}
                  className="text-error-600 hover:text-error-800 inline-flex items-center gap-1"
                >
                  <Trash2 className="h-4 w-4" /> Remover
                </button>
              )}
            </div>
          ))}
        </div>
      )}

      {enrollment && (
        <form onSubmit={handleConfirmEnroll} className="border border-gray-200 rounded-xl p-4 bg-gray-50 space-y-4">
          <p className="text-body-sm text-gray-700">
            Escaneie o QR Code no aplicativo autenticador (Google Authenticator, Authy, 1Password etc.) e digite o código de 6 dígitos:
          </p>
          <div className="flex flex-col sm:flex-row items-center gap-4">
            <img src={enrollment.qrCode} alt="QR Code MFA TOTP" className="w-36 h-36 bg-white p-2 rounded-lg border border-gray-200" />
            <div className="space-y-2 text-body-xs text-gray-600 break-all">
              <div>Chave manual: <code className="font-mono bg-white px-2 py-1 rounded border border-gray-200">{enrollment.secret}</code></div>
              <input
                type="text"
                inputMode="numeric"
                maxLength={6}
                value={enrollCode}
                onChange={(e) => setEnrollCode(e.target.value.replace(/\D/g, ''))}
                placeholder="Código de 6 dígitos"
                required
                className="w-48 rounded-lg border border-gray-300 px-3 py-2 font-mono text-body text-gray-900 bg-white"
              />
              <div className="flex gap-2">
                <button
                  type="submit"
                  disabled={busy || enrollCode.length !== 6}
                  className="px-4 py-2 rounded-lg bg-secondary-600 hover:bg-secondary-700 text-white text-body-sm font-semibold disabled:opacity-50"
                >
                  Ativar MFA
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setEnrollment(null);
                    setEnrollCode('');
                  }}
                  className="px-3 py-2 rounded-lg border border-gray-300 text-gray-700 text-body-sm"
                >
                  Cancelar
                </button>
              </div>
            </div>
          </div>
        </form>
      )}
    </section>
  );
}
