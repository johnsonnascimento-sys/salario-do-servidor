import React, { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import {
  AlertCircle, ArrowLeft, Calculator, CheckCircle2, FileSpreadsheet,
  History, KeyRound, Lock, LogIn, ShieldCheck, UserPlus,
} from 'lucide-react';
import logo from '../assets/logo.png';
import { supabase } from '../lib/supabase';
import { useUserAuth } from '../hooks/user/useUserAuth';
import { sanitizeInternalRedirect } from '../utils/safeRedirect';
import {
  getBetaClosedMessage, isValidCpf, requestPasswordReset,
  signInUser, signUpUser, updateUserPassword,
} from '../services/auth/userAuthService';

const USER_ACCESS_TITLE = 'Minha Área — Acesso | Salário do Servidor';

const INPUT_CLASS =
  'mt-1.5 min-h-11 w-full rounded-xl border border-neutral-300 bg-neutral-50 px-3.5 py-2.5 text-body text-neutral-900 placeholder:text-neutral-400 transition-colors focus:border-brand-blue focus:bg-white focus:outline-none focus:ring-2 focus:ring-brand-blue/20 dark:border-neutral-700 dark:bg-neutral-950 dark:text-white dark:placeholder:text-neutral-500 dark:focus:border-brand-sky dark:focus:bg-neutral-900 dark:focus:ring-brand-sky/20';

const LABEL_CLASS = 'block text-label text-neutral-700 dark:text-neutral-200';

const PRIMARY_BUTTON_CLASS =
  'inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-xl bg-brand-blue px-4 py-3 text-body font-bold text-white shadow-sm transition-colors hover:bg-brand-blue-dark focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-blue disabled:cursor-not-allowed disabled:opacity-60 dark:focus-visible:outline-brand-sky';

const SECONDARY_BUTTON_CLASS =
  'inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-xl border border-neutral-300 bg-white px-4 py-3 text-body font-semibold text-neutral-700 transition-colors hover:bg-neutral-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-blue dark:border-neutral-700 dark:bg-neutral-900 dark:text-neutral-200 dark:hover:bg-neutral-800 dark:focus-visible:outline-brand-sky';

type AccessMode = 'login' | 'signup' | 'forgot' | 'reset';

const MODE_HEADINGS: Record<AccessMode, string> = {
  login: 'Entrar na Minha Área',
  signup: 'Criar conta na Minha Área',
  forgot: 'Recuperar senha de acesso',
  reset: 'Definir nova senha',
};

const AREA_HIGHLIGHTS = [
  {
    title: 'Histórico por competência',
    description: 'Organize seus contracheques simulados por mês, ano e órgão para consulta rápida.',
    icon: History,
    badgeClass: 'border border-brand-sky/30 bg-brand-sky/15 text-brand-sky',
  },
  {
    title: 'Reabertura na calculadora',
    description: 'Retome qualquer contracheque salvo diretamente na calculadora com os parâmetros preenchidos.',
    icon: Calculator,
    badgeClass: 'border border-brand-teal/30 bg-brand-teal/15 text-brand-teal',
  },
  {
    title: 'Exportação em PDF e Excel',
    description: 'Baixe demonstrativos completos rubrica por rubrica em PDF ou planilha Excel.',
    icon: FileSpreadsheet,
    badgeClass: 'border border-brand-green/30 bg-brand-green/15 text-brand-green',
  },
  {
    title: 'Isolamento por usuário',
    description: 'Acesso protegido por autenticação individual e controle isolado por conta.',
    icon: ShieldCheck,
    badgeClass: 'border border-white/20 bg-white/10 text-neutral-100',
  },
] as const;

interface FormFieldProps {
  id: string;
  label: string;
  type: string;
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  minLength?: number;
}

function FormField({ id, label, type, value, onChange, placeholder, minLength }: FormFieldProps) {
  return (
    <div>
      <label htmlFor={id} className={LABEL_CLASS}>{label}</label>
      <input id={id} type={type} required minLength={minLength} value={value} onChange={(e) => onChange(e.target.value)} placeholder={placeholder} className={INPUT_CLASS} />
    </div>
  );
}

const maskCpf = (value: string) => {
  const digits = value.replace(/\D/g, '').slice(0, 11);
  return digits
    .replace(/(\d{3})(\d)/, '$1.$2')
    .replace(/(\d{3})(\d)/, '$1.$2')
    .replace(/(\d{3})(\d{1,2})$/, '$1-$2');
};

export default function UserAccess() {
  const { session, loading: authLoading } = useUserAuth();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const redirectTo = useMemo(() => sanitizeInternalRedirect(searchParams.get('redirect')), [searchParams]);
  const isInitialResetMode = searchParams.get('mode') === 'reset';

  const [mode, setMode] = useState<AccessMode>(isInitialResetMode ? 'reset' : 'login');
  const [isRecoveryFlow, setIsRecoveryFlow] = useState(isInitialResetMode);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [forgotEmail, setForgotEmail] = useState('');
  const [fullName, setFullName] = useState('');
  const [cpf, setCpf] = useState('');
  const [signupEmail, setSignupEmail] = useState('');
  const [signupPassword, setSignupPassword] = useState('');
  const [signupPasswordConfirm, setSignupPasswordConfirm] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [newPasswordConfirm, setNewPasswordConfirm] = useState('');

  useEffect(() => {
    const previousTitle = document.title;
    document.title = USER_ACCESS_TITLE;
    return () => { document.title = previousTitle; };
  }, []);

  useEffect(() => {
    if (session && !authLoading && !isRecoveryFlow) navigate(redirectTo, { replace: true });
  }, [session, authLoading, navigate, redirectTo, isRecoveryFlow]);

  useEffect(() => {
    const hashParams = new URLSearchParams(window.location.hash.replace('#', ''));
    if (hashParams.get('type') === 'recovery') {
      setIsRecoveryFlow(true);
      setMode('reset');
    }

    const { data: { subscription } } = supabase.auth.onAuthStateChange((event) => {
      if (event === 'PASSWORD_RECOVERY') {
        setIsRecoveryFlow(true);
        setMode('reset');
      }
    });

    return () => subscription.unsubscribe();
  }, []);

  const switchMode = (nextMode: AccessMode) => {
    setMode(nextMode);
    setError(null);
    setSuccess(null);
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccess(null);
    setLoading(true);
    try {
      await signInUser(loginEmail, loginPassword);
      navigate(redirectTo, { replace: true });
    } catch (err) {
      const message = (err as Error).message;
      setError(message.includes('Invalid login credentials') ? 'Email ou senha inválidos.' : message);
    } finally {
      setLoading(false);
    }
  };

  const handleSignup = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccess(null);
    if (!fullName.trim()) return setError('Informe seu nome completo.');
    if (!isValidCpf(cpf)) return setError('CPF inválido.');
    if (signupPassword.length < 8) return setError('A senha deve ter ao menos 8 caracteres.');
    if (signupPassword !== signupPasswordConfirm) return setError('As senhas não conferem.');

    setLoading(true);
    try {
      await signUpUser({ fullName: fullName.trim(), cpf, email: signupEmail, password: signupPassword });
      setSuccess('Conta criada. Confirme seu email para entrar.');
      setMode('login');
      setLoginEmail(signupEmail.trim().toLowerCase());
      setLoginPassword('');
    } catch (err) {
      const message = (err as Error).message;
      const lower = message.toLowerCase();
      if (lower.includes('signups not allowed') || lower.includes('signup_disabled') || lower.includes('email signups are disabled')) {
        setError('Novos cadastros estão temporariamente suspensos para manutenção de segurança. Contas existentes continuam acessando normalmente.');
      } else if (lower.includes('beta fechado') || lower.includes('nao autorizado')) {
        setError(getBetaClosedMessage());
      } else {
        setError(message);
      }
    } finally {
      setLoading(false);
    }
  };

  const handleForgotPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccess(null);
    setLoading(true);
    try {
      await requestPasswordReset(forgotEmail);
      setSuccess('Enviamos um link para redefinição de senha no seu email.');
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  const handleResetPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccess(null);
    if (newPassword.length < 8) return setError('A senha deve ter ao menos 8 caracteres.');
    if (newPassword !== newPasswordConfirm) return setError('As senhas não conferem.');

    setLoading(true);
    try {
      await updateUserPassword(newPassword);
      setSuccess('Senha redefinida com sucesso. Faça login com a nova senha.');
      setIsRecoveryFlow(false);
      setMode('login');
      setLoginPassword('');
      setNewPassword('');
      setNewPasswordConfirm('');
      window.history.replaceState(null, '', '/acesso');
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  if (authLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-brand-ink text-white dark:bg-neutral-950">
        <div className="h-10 w-10 animate-spin rounded-full border-2 border-brand-sky border-t-transparent" />
      </div>
    );
  }

  const isLoginTab = mode === 'login' || mode === 'forgot' || mode === 'reset';

  return (
    <div className="min-h-screen bg-brand-ink font-sans text-white dark:bg-neutral-950">
      <header className="border-b border-white/10 bg-brand-ink/95 backdrop-blur-md dark:border-neutral-800 dark:bg-neutral-950/95">
        <div className="mx-auto flex h-20 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
          <Link to="/" className="flex min-w-0 items-center gap-3 rounded-lg focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-sky">
            <img src={logo} alt="Salário do Servidor" className="h-10 w-10 shrink-0 object-contain" />
            <span className="flex min-w-0 flex-col">
              <span className="truncate text-h4 font-extrabold leading-tight tracking-tight text-white">
                Salário do <span className="gradient-text">Servidor</span>
              </span>
              <span className="truncate text-overline leading-tight text-neutral-300 dark:text-neutral-400">Simulador de Contracheques</span>
            </span>
          </Link>
          <Link to="/" className="inline-flex min-h-11 shrink-0 items-center gap-2 rounded-full border border-white/20 bg-white/10 px-4 py-2 text-body font-semibold text-white transition-colors hover:border-brand-sky hover:bg-white/15 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-sky dark:border-neutral-700 dark:bg-neutral-900">
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            <span>Voltar ao início</span>
          </Link>
        </div>
      </header>

      <main className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8 lg:py-14">
        <div className="grid grid-cols-1 items-start gap-10 lg:grid-cols-12 lg:gap-12">
          <section className="space-y-6 lg:col-span-5">
            <div className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/5 px-3.5 py-1.5 backdrop-blur-sm dark:border-neutral-800 dark:bg-neutral-900">
              <span aria-hidden="true" className="h-2 w-2 rounded-full bg-gradient-to-r from-brand-sky to-brand-green" />
              <span className="text-caption font-semibold text-neutral-100">Área exclusiva do servidor</span>
            </div>
            <div>
              <h1 className="text-display-lg font-extrabold tracking-tight text-white">
                Sua <span className="text-brand-sky">Minha Área</span> de contracheques salvos.
              </h1>
              <p className="mt-4 text-body-xl leading-relaxed text-neutral-300">
                Consulte o histórico das suas simulações por competência, reabra cálculos anteriores e exporte demonstrativos completos.
              </p>
            </div>
            <div className="space-y-3">
              {AREA_HIGHLIGHTS.map(({ title, description, icon: Icon, badgeClass }) => (
                <div key={title} className="flex items-start gap-3.5 rounded-2xl border border-white/10 bg-white/5 p-4 dark:border-neutral-800 dark:bg-neutral-900/70">
                  <div className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${badgeClass}`}>
                    <Icon className="h-5 w-5" aria-hidden="true" />
                  </div>
                  <div>
                    <h2 className="text-body-lg font-bold text-white">{title}</h2>
                    <p className="mt-0.5 text-body text-neutral-300">{description}</p>
                  </div>
                </div>
              ))}
            </div>
            <div className="rounded-2xl border border-warning-400/30 bg-warning-500/10 p-4 text-warning-100">
              <div className="flex items-start gap-3">
                <Lock className="mt-0.5 h-5 w-5 shrink-0 text-warning-300" aria-hidden="true" />
                <div>
                  <p className="text-overline text-warning-200">Beta fechado para novos cadastros</p>
                  <p className="mt-1 text-body text-warning-100">
                    Novas contas estão liberadas apenas para CPFs e e-mails autorizados no beta. A simulação pública sem cadastro segue aberta na página inicial.
                  </p>
                </div>
              </div>
            </div>
          </section>

          <section className="lg:col-span-7">
            <div className="relative overflow-hidden rounded-2xl border border-neutral-200 bg-white text-neutral-900 shadow-floating dark:border-neutral-800 dark:bg-neutral-900 dark:text-white">
              <div aria-hidden="true" className="h-1 w-full bg-gradient-to-r from-brand-blue via-brand-sky to-brand-green" />
              <div className="p-6 sm:p-8 lg:p-10">
                <div className="mb-6">
                  <p className="text-overline text-brand-blue dark:text-brand-sky">Acesso à conta</p>
                  <h2 className="mt-1 text-h2 font-extrabold text-neutral-900 dark:text-white">{MODE_HEADINGS[mode]}</h2>
                  <p className="mt-1 text-body text-neutral-600 dark:text-neutral-300">Acesse seus contracheques salvos por competência e exporte quando quiser.</p>
                </div>
                <div className="mb-6 grid grid-cols-2 gap-1.5 rounded-xl border border-neutral-200 bg-neutral-100 p-1 dark:border-neutral-800 dark:bg-neutral-950">
                  <button
                    type="button"
                    onClick={() => switchMode('login')}
                    className={`inline-flex min-h-11 items-center justify-center gap-2 rounded-lg text-body font-semibold transition-colors ${isLoginTab ? 'bg-white text-neutral-900 shadow-xs dark:bg-neutral-800 dark:text-white' : 'text-neutral-600 hover:text-neutral-900 dark:text-neutral-300 dark:hover:text-white'}`}
                  >
                    <LogIn className="h-4 w-4" aria-hidden="true" />
                    <span>Entrar</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => switchMode('signup')}
                    className={`inline-flex min-h-11 items-center justify-center gap-2 rounded-lg text-body font-semibold transition-colors ${mode === 'signup' ? 'bg-white text-neutral-900 shadow-xs dark:bg-neutral-800 dark:text-white' : 'text-neutral-600 hover:text-neutral-900 dark:text-neutral-300 dark:hover:text-white'}`}
                  >
                    <UserPlus className="h-4 w-4" aria-hidden="true" />
                    <span>Cadastrar</span>
                  </button>
                </div>

                {(mode === 'signup' || mode === 'login') && (
                  <div className="mb-5 rounded-xl border border-warning-200 bg-warning-50 p-3.5 text-body text-warning-800 dark:border-warning-700/50 dark:bg-warning-900/20 dark:text-warning-200">
                    {mode === 'login'
                      ? 'Só para quem já tem conta. O cadastro está em beta fechado: novas contas, só com CPF e e-mail autorizados.'
                      : 'Cadastro em desenvolvimento: acesso liberado somente para beta fechado no momento.'}
                  </div>
                )}

                {error && (
                  <div className="mb-5 flex items-start gap-2.5 rounded-xl border border-error-200 bg-error-50 p-3.5 text-body text-error-700 dark:border-error-700/50 dark:bg-error-900/20 dark:text-error-200">
                    <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                    <span>{error}</span>
                  </div>
                )}

                {success && (
                  <div className="mb-5 flex items-start gap-2.5 rounded-xl border border-success-200 bg-success-50 p-3.5 text-body text-success-700 dark:border-success-700/50 dark:bg-success-900/20 dark:text-success-200">
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                    <span>{success}</span>
                  </div>
                )}

                {mode === 'forgot' && (
                  <form className="space-y-4" onSubmit={handleForgotPassword}>
                    <FormField id="forgot-email" label="Email da conta" type="email" value={forgotEmail} onChange={setForgotEmail} placeholder="servidor@orgao.gov.br" />
                    <button type="submit" disabled={loading} className={PRIMARY_BUTTON_CLASS}>
                      {loading ? 'Enviando...' : 'Enviar link de redefinição'}
                    </button>
                    <button type="button" onClick={() => switchMode('login')} className={SECONDARY_BUTTON_CLASS}>
                      Voltar para login
                    </button>
                  </form>
                )}

                {mode === 'reset' && (
                  <form className="space-y-4" onSubmit={handleResetPassword}>
                    <FormField id="new-password" label="Nova senha" type="password" minLength={8} value={newPassword} onChange={setNewPassword} placeholder="Mínimo de 8 caracteres" />
                    <FormField id="new-password-confirm" label="Confirmar nova senha" type="password" minLength={8} value={newPasswordConfirm} onChange={setNewPasswordConfirm} placeholder="Repita a nova senha" />
                    <button type="submit" disabled={loading} className={PRIMARY_BUTTON_CLASS}>
                      {loading ? 'Redefinindo...' : 'Definir nova senha'}
                    </button>
                  </form>
                )}

                {mode === 'login' && (
                  <form className="space-y-4" onSubmit={handleLogin}>
                    <FormField id="login-email" label="Email" type="email" value={loginEmail} onChange={setLoginEmail} placeholder="servidor@orgao.gov.br" />
                    <FormField id="login-password" label="Senha" type="password" value={loginPassword} onChange={setLoginPassword} placeholder="Sua senha" />
                    <button type="submit" disabled={loading} className={PRIMARY_BUTTON_CLASS}>
                      <LogIn className="h-4 w-4" aria-hidden="true" />
                      <span>{loading ? 'Entrando...' : 'Entrar'}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        switchMode('forgot');
                        setForgotEmail(loginEmail);
                      }}
                      className="inline-flex min-h-11 w-full items-center justify-center text-body font-medium text-neutral-600 underline transition-colors hover:text-brand-blue dark:text-neutral-300 dark:hover:text-brand-sky"
                    >
                      Esqueci minha senha
                    </button>
                  </form>
                )}

                {mode === 'signup' && (
                  <form className="space-y-4" onSubmit={handleSignup}>
                    <FormField id="signup-name" label="Nome completo" type="text" value={fullName} onChange={setFullName} placeholder="Nome completo do servidor" />
                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                      <FormField id="signup-cpf" label="CPF" type="text" value={cpf} onChange={(val) => setCpf(maskCpf(val))} placeholder="000.000.000-00" />
                      <FormField id="signup-email" label="Email" type="email" value={signupEmail} onChange={setSignupEmail} placeholder="servidor@orgao.gov.br" />
                    </div>
                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                      <FormField id="signup-password" label="Senha" type="password" minLength={8} value={signupPassword} onChange={setSignupPassword} placeholder="Mínimo de 8 caracteres" />
                      <FormField id="signup-password-confirm" label="Confirmar senha" type="password" minLength={8} value={signupPasswordConfirm} onChange={setSignupPasswordConfirm} placeholder="Repita a senha" />
                    </div>
                    <button type="submit" disabled={loading} className={PRIMARY_BUTTON_CLASS}>
                      <KeyRound className="h-4 w-4" aria-hidden="true" />
                      <span>{loading ? 'Criando conta...' : 'Cadastrar'}</span>
                    </button>
                  </form>
                )}
              </div>
            </div>
          </section>
        </div>
      </main>
    </div>
  );
}
