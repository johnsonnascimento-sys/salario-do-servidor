import { supabase } from '../../lib/supabase';

export interface AdminMfaFactor {
  id: string;
  friendly_name?: string;
  factor_type: string;
  status: string;
}

export interface AdminSecurityState {
  isAdmin: boolean;
  isAdminCandidate: boolean;
  currentLevel: 'aal1' | 'aal2' | null;
  nextLevel: 'aal1' | 'aal2' | null;
  hasVerifiedTotp: boolean;
  needsMfaChallenge: boolean;
  verifiedTotpFactors: AdminMfaFactor[];
  allFactors: AdminMfaFactor[];
}

export const getAdminAccessStatus = async (): Promise<boolean> => {
  const { data, error } = await supabase.rpc('is_admin_user');
  if (error) {
    throw new Error(error.message);
  }
  return Boolean(data);
};

export const getAdminSecurityState = async (): Promise<AdminSecurityState> => {
  const [adminRes, candidateRes, aalRes, factorsRes] = await Promise.all([
    supabase.rpc('is_admin_user'),
    supabase.rpc('is_admin_account_candidate'),
    supabase.auth.mfa.getAuthenticatorAssuranceLevel(),
    supabase.auth.mfa.listFactors(),
  ]);

  if (adminRes.error) {
    throw new Error(adminRes.error.message);
  }

  const isAdmin = Boolean(adminRes.data);
  const isAdminCandidate = candidateRes.error ? isAdmin : Boolean(candidateRes.data);
  const currentLevel = aalRes.data?.currentLevel ?? null;
  const nextLevel = aalRes.data?.nextLevel ?? null;
  const verifiedTotpFactors = (factorsRes.data?.totp ?? []) as AdminMfaFactor[];
  const allFactors = (factorsRes.data?.all ?? []) as AdminMfaFactor[];
  const hasVerifiedTotp = verifiedTotpFactors.length > 0;
  const needsMfaChallenge =
    isAdminCandidate &&
    !isAdmin &&
    (hasVerifiedTotp || nextLevel === 'aal2') &&
    currentLevel !== 'aal2';

  return {
    isAdmin,
    isAdminCandidate,
    currentLevel,
    nextLevel,
    hasVerifiedTotp,
    needsMfaChallenge,
    verifiedTotpFactors,
    allFactors,
  };
};

export const enrollAdminTotp = async (friendlyName = 'Admin Salario do Servidor') => {
  const { data, error } = await supabase.auth.mfa.enroll({
    factorType: 'totp',
    friendlyName,
  });
  if (error || !data) {
    throw new Error(error?.message || 'Não foi possível iniciar o cadastro de MFA.');
  }
  return {
    factorId: data.id,
    qrCode: data.totp.qr_code,
    secret: data.totp.secret,
    uri: data.totp.uri,
  };
};

export const challengeAndVerifyAdminTotp = async (factorId: string, code: string) => {
  const cleanCode = code.replace(/\D/g, '');
  if (cleanCode.length !== 6) {
    throw new Error('Informe o código de 6 dígitos do aplicativo autenticador.');
  }

  const { error } = await supabase.auth.mfa.challengeAndVerify({
    factorId,
    code: cleanCode,
  });
  if (error) {
    throw new Error(error.message);
  }

  await supabase.auth.refreshSession();
};

export const verifyAdminTotp = challengeAndVerifyAdminTotp;

export const unenrollAdminTotp = async (factorId: string) => {
  const { error } = await supabase.auth.mfa.unenroll({ factorId });
  if (error) {
    throw new Error(error.message);
  }
  await supabase.auth.refreshSession();
};
