import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Building2,
  Calendar,
  FileText,
  LogOut,
  PlusCircle,
} from 'lucide-react';
import { useUserAuth } from '../hooks/user/useUserAuth';
import { getMyProfile } from '../services/user/profileService';
import { listPayslips } from '../services/user/payslipService';
import { PensionRegimeText } from '../components/PensionRegimeText';
import { formatCurrency } from '../utils/calculations';
import { PayslipSummary, UserProfile } from '../types/user';

const USER_DASHBOARD_TITLE = 'Minha Área | Salário do Servidor';

export default function UserDashboard() {
  const { user, signOut } = useUserAuth();
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [count, setCount] = useState(0);
  const [recent, setRecent] = useState<PayslipSummary[]>([]);
  const [loadingRecent, setLoadingRecent] = useState(true);

  useEffect(() => {
    const previousTitle = document.title;
    document.title = USER_DASHBOARD_TITLE;
    return () => {
      document.title = previousTitle;
    };
  }, []);

  useEffect(() => {
    let active = true;

    getMyProfile()
      .then((data) => {
        if (active) setProfile(data);
      })
      .catch(() => null);

    listPayslips({ page: 1, pageSize: 3 })
      .then((res) => {
        if (!active) return;
        setCount(res.count);
        setRecent(res.data);
      })
      .catch(() => null)
      .finally(() => {
        if (active) setLoadingRecent(false);
      });

    return () => {
      active = false;
    };
  }, []);

  const displayName = profile?.full_name || user?.email || 'Servidor';

  return (
    <div className="min-h-full bg-neutral-50 dark:bg-neutral-950">
      <section className="relative bg-brand-ink text-white dark:bg-neutral-950">
        <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8 lg:py-12">
          <div className="flex flex-col gap-6 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <p className="text-overline text-brand-sky">Área do servidor</p>
              <h1 className="mt-2 text-h1 font-extrabold tracking-tight text-white">
                Olá, <span className="text-brand-sky">{displayName}</span>
              </h1>
              <p className="mt-2 max-w-2xl text-body-lg text-neutral-300">
                Acompanhe seus contracheques salvos por competência, reabra simulações na calculadora e gere exportações quando precisar.
              </p>
            </div>

            <button
              type="button"
              onClick={() => signOut()}
              className="inline-flex min-h-11 shrink-0 items-center justify-center gap-2 rounded-full border border-white/20 bg-white/10 px-5 py-2.5 text-body font-semibold text-white transition-colors hover:border-brand-sky hover:bg-white/15 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-sky dark:border-neutral-700 dark:bg-neutral-900"
            >
              <LogOut className="h-4 w-4" aria-hidden="true" />
              <span>Sair</span>
            </button>
          </div>
        </div>
        <div
          aria-hidden="true"
          className="h-1 w-full bg-gradient-to-r from-brand-blue via-brand-sky to-brand-green"
        />
      </section>

      <section className="bg-neutral-50 py-10 dark:bg-neutral-950 sm:py-12">
        <div className="mx-auto max-w-6xl space-y-8 px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
            <div className="flex flex-col justify-between rounded-2xl border border-neutral-200 bg-white p-6 shadow-card dark:border-neutral-800 dark:bg-neutral-900 sm:p-7">
              <div>
                <div className="flex items-center justify-between gap-4">
                  <p className="text-overline text-neutral-500 dark:text-neutral-400">
                    Contracheques salvos
                  </p>
                  <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-brand-blue/20 bg-secondary-50 text-brand-blue dark:border-brand-sky/30 dark:bg-secondary-950/60 dark:text-brand-sky">
                    <FileText className="h-5 w-5" aria-hidden="true" />
                  </span>
                </div>

                <p className="mt-4 font-mono text-display-lg font-extrabold tabular-nums text-neutral-900 dark:text-white">
                  {count}
                </p>
                <p className="mt-2 text-body text-neutral-600 dark:text-neutral-300">
                  Simulações armazenadas com snapshot completo de rubricas e parâmetros.
                </p>
              </div>

              <div className="mt-6 border-t border-neutral-200 pt-4 dark:border-neutral-800">
                <Link
                  to="/minha-area/contracheques"
                  className="inline-flex min-h-11 items-center gap-2 text-body font-bold text-brand-blue transition-colors hover:text-brand-blue-dark dark:text-brand-sky dark:hover:text-white"
                >
                  <FileText className="h-4 w-4" aria-hidden="true" />
                  <span>Ver meus contracheques</span>
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
              </div>
            </div>

            <div className="flex flex-col justify-between rounded-2xl border border-neutral-200 bg-white p-6 shadow-card dark:border-neutral-800 dark:bg-neutral-900 sm:p-7">
              <div>
                <div className="flex items-center justify-between gap-4">
                  <p className="text-overline text-neutral-500 dark:text-neutral-400">
                    Nova simulação de contracheque
                  </p>
                  <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-brand-teal/30 bg-primary-50 text-brand-teal dark:border-brand-teal/30 dark:bg-primary-950/60 dark:text-brand-teal">
                    <PlusCircle className="h-5 w-5" aria-hidden="true" />
                  </span>
                </div>

                <h2 className="mt-4 text-h4 font-bold text-neutral-900 dark:text-white">
                  Simular uma nova competência
                </h2>
                <p className="mt-2 text-body text-neutral-600 dark:text-neutral-300">
                  Escolha o órgão no catálogo e gere um novo contracheque detalhado para salvar no seu histórico.
                </p>
              </div>

              <div className="mt-6 border-t border-neutral-200 pt-4 dark:border-neutral-800">
                <Link
                  to="/#simulators"
                  className="inline-flex min-h-11 items-center gap-2 rounded-full bg-brand-blue px-5 py-2.5 text-body font-bold text-white transition-colors hover:bg-brand-blue-dark focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-blue dark:focus-visible:outline-brand-sky"
                >
                  <span>Escolher órgão e simular</span>
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
              </div>
            </div>
          </div>

          <div className="rounded-2xl border border-neutral-200 bg-white p-6 shadow-card dark:border-neutral-800 dark:bg-neutral-900 sm:p-7">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-neutral-200 pb-4 dark:border-neutral-800">
              <div>
                <p className="text-overline text-neutral-500 dark:text-neutral-400">Histórico recente</p>
                <h2 className="mt-1 text-h3 font-bold text-neutral-900 dark:text-white">
                  Últimos contracheques salvos
                </h2>
              </div>

              {recent.length > 0 && (
                <Link
                  to="/minha-area/contracheques"
                  className="inline-flex min-h-11 items-center gap-1.5 text-body font-semibold text-brand-blue transition-colors hover:text-brand-blue-dark dark:text-brand-sky dark:hover:text-white"
                >
                  <span>Ver todos</span>
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
              )}
            </div>

            {loadingRecent ? (
              <div className="py-10 text-center text-body text-neutral-600 dark:text-neutral-400">
                Carregando contracheques recentes...
              </div>
            ) : recent.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-10 text-center">
                <div className="flex h-12 w-12 items-center justify-center rounded-2xl border border-neutral-200 bg-neutral-50 text-neutral-500 dark:border-neutral-800 dark:bg-neutral-950 dark:text-neutral-400">
                  <FileText className="h-6 w-6" aria-hidden="true" />
                </div>
                <h3 className="mt-4 text-h5 font-bold text-neutral-900 dark:text-white">
                  Você ainda não salvou nenhum contracheque
                </h3>
                <p className="mt-1.5 max-w-md text-body text-neutral-600 dark:text-neutral-300">
                  Selecione um órgão, preencha os dados da sua simulação e salve o demonstrativo para acompanhar seu histórico aqui.
                </p>
                <Link
                  to="/#simulators"
                  className="mt-5 inline-flex min-h-11 items-center gap-2 rounded-full bg-brand-blue px-5 py-2.5 text-body font-bold text-white transition-colors hover:bg-brand-blue-dark focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-blue dark:focus-visible:outline-brand-sky"
                >
                  <span>Escolher órgão e simular</span>
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
              </div>
            ) : (
              <div className="divide-y divide-neutral-200 dark:divide-neutral-800">
                {recent.map((item) => (
                  <Link
                    key={item.id}
                    to={`/minha-area/contracheques/${item.id}`}
                    className="group flex flex-col gap-3 py-4 transition-colors first:pt-5 last:pb-1 sm:flex-row sm:items-center sm:justify-between"
                  >
                    <div className="min-w-0 space-y-1">
                      <p className="truncate text-body-lg font-bold text-neutral-900 transition-colors group-hover:text-brand-blue dark:text-white dark:group-hover:text-brand-sky">
                        {item.title}
                      </p>
                      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-body text-neutral-600 dark:text-neutral-300">
                        <span className="inline-flex items-center gap-1.5">
                          <Building2 className="h-4 w-4 shrink-0 text-neutral-400" aria-hidden="true" />
                          <span>{item.agency_name}</span>
                        </span>
                        <span className="inline-flex items-center gap-1.5">
                          <Calendar className="h-4 w-4 shrink-0 text-neutral-400" aria-hidden="true" />
                          <span>{item.month_ref}/{item.year_ref}</span>
                        </span>
                      </div>
                    </div>

                    <div className="flex shrink-0 items-center justify-between gap-4 sm:justify-end">
                      <div className="text-left sm:text-right">
                        <p className="text-overline text-neutral-500 dark:text-neutral-400">Líquido</p>
                        <p className="font-mono text-h5 font-extrabold tabular-nums text-neutral-900 dark:text-white">
                          {formatCurrency(item.liquido)}
                        </p>
                        <PensionRegimeText source={item} short className="text-body-xs text-neutral-600 dark:text-neutral-400" />
                      </div>
                      <ArrowRight
                        className="h-4 w-4 shrink-0 text-neutral-400 transition-transform group-hover:translate-x-0.5 group-hover:text-brand-blue dark:group-hover:text-brand-sky"
                        aria-hidden="true"
                      />
                    </div>
                  </Link>
                ))}
              </div>
            )}
          </div>
        </div>
      </section>
    </div>
  );
}
