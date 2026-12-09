import React, { useEffect, useState } from 'react';
import { Outlet, Link, useLocation, useMatch } from 'react-router-dom';
import { Sun, Moon, Heart, Mail, MapPin, Menu, X, UserCheck } from 'lucide-react';
import logo from '../assets/logo.png';
import { useAuth } from '../contexts/AuthContext';
import { VersionBadge } from './ui/VersionBadge';

export interface SiteTheme {
  isDark: boolean;
  toggleTheme: () => void;
}

const THEME_STORAGE_KEY = 'sds_theme';

function getInitialTheme(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    const saved = window.localStorage.getItem(THEME_STORAGE_KEY);
    if (saved === 'dark') return true;
    if (saved === 'light') return false;
  } catch {
    // Fallback para estado atual do DOM/sistema quando storage não está disponível.
  }
  if (document.documentElement.classList.contains('dark')) {
    return true;
  }
  return window.matchMedia?.('(prefers-color-scheme: dark)').matches ?? false;
}

const NAV_ITEMS = [
  { label: 'Início', to: '/beta-access', matchPath: '/beta-access', matchHash: '' },
  { label: 'Simuladores', to: '/beta-access#simulators', matchPath: '/beta-access', matchHash: '#simulators' },
  { label: 'Quem Somos', to: '/quem-somos', matchPath: '/quem-somos', matchHash: '' },
] as const;

const HEADER_THEMES = {
  home: {
    header: 'border-b border-white/10 bg-brand-ink/95 text-white backdrop-blur-md dark:border-neutral-800 dark:bg-neutral-950/95',
    focusOutline: 'focus-visible:outline-brand-sky',
    brandTitle: 'text-white',
    brandSubtitle: 'text-neutral-300 dark:text-neutral-400',
    navActive: 'bg-white/15 text-white dark:bg-neutral-800 dark:text-brand-sky',
    navInactive: 'text-neutral-200 hover:bg-white/10 hover:text-white dark:text-neutral-300 dark:hover:bg-neutral-800 dark:hover:text-white',
    mobileNavInactive: 'text-neutral-200 hover:bg-white/10 hover:text-white dark:text-neutral-200 dark:hover:bg-neutral-800 dark:hover:text-white',
    themeBtn: 'text-neutral-200 hover:bg-white/10 hover:text-white dark:bg-transparent dark:text-neutral-300 dark:hover:bg-neutral-800 dark:hover:text-white',
    supportBtn: 'border-error-400/30 bg-error-900/40 text-error-200 hover:border-error-400/50 hover:bg-error-900/60 dark:border-error-800 dark:bg-error-900/40 dark:text-error-300 dark:hover:bg-error-900/60',
    userAreaDesktop: 'border-white/20 bg-white/10 text-white hover:border-brand-sky hover:bg-white/15 hover:text-white dark:border-neutral-700 dark:bg-neutral-900 dark:text-white dark:hover:border-brand-sky dark:hover:text-brand-sky',
    userAreaMobile: 'border-white/20 bg-white/10 text-white hover:border-brand-sky hover:bg-white/15 hover:text-white dark:border-neutral-700 dark:bg-neutral-900 dark:text-white dark:hover:border-brand-sky',
    userCheckIcon: 'h-4 w-4 text-brand-green dark:text-success-400',
    mobileMenuBtn: 'border-white/20 bg-white/10 text-white hover:border-brand-sky hover:bg-white/15 dark:border-neutral-700 dark:bg-neutral-900 dark:text-white dark:hover:border-brand-sky',
    mobileDrawer: 'border-white/10 bg-brand-ink text-white dark:border-neutral-800 dark:bg-neutral-950',
    mobileDivider: 'border-white/10 dark:border-neutral-800',
  },
  default: {
    header: 'border-b border-neutral-200 bg-white/95 backdrop-blur-md dark:border-neutral-800 dark:bg-neutral-900/95',
    focusOutline: 'focus-visible:outline-brand-blue',
    brandTitle: 'text-brand-ink dark:text-white',
    brandSubtitle: 'text-neutral-600 dark:text-neutral-400',
    navActive: 'bg-neutral-100 text-brand-blue dark:bg-neutral-800 dark:text-brand-sky',
    navInactive: 'text-neutral-600 hover:bg-neutral-100 hover:text-brand-ink dark:text-neutral-300 dark:hover:bg-neutral-800 dark:hover:text-white',
    mobileNavInactive: 'text-neutral-700 hover:bg-neutral-100 hover:text-brand-ink dark:text-neutral-200 dark:hover:bg-neutral-800 dark:hover:text-white',
    themeBtn: 'text-neutral-600 hover:bg-neutral-100 hover:text-brand-ink dark:bg-transparent dark:text-neutral-300 dark:hover:bg-neutral-800 dark:hover:text-white',
    supportBtn: 'border-error-200 bg-error-50 text-error-700 hover:border-error-300 hover:bg-error-100 dark:border-error-800 dark:bg-error-900/40 dark:text-error-300 dark:hover:bg-error-900/60',
    userAreaDesktop: 'border-neutral-200 bg-white text-brand-ink hover:border-brand-blue hover:text-brand-blue dark:border-neutral-700 dark:bg-neutral-900 dark:text-white dark:hover:border-brand-sky dark:hover:text-brand-sky',
    userAreaMobile: 'border-neutral-200 bg-white text-brand-ink hover:border-brand-blue hover:text-brand-blue dark:border-neutral-700 dark:bg-neutral-950 dark:text-white dark:hover:border-brand-sky',
    userCheckIcon: 'h-4 w-4 text-success-600 dark:text-success-400',
    mobileMenuBtn: 'border-neutral-200 bg-white text-brand-ink hover:border-brand-blue hover:text-brand-blue dark:border-neutral-700 dark:bg-neutral-900 dark:text-white dark:hover:border-brand-sky',
    mobileDrawer: 'border-neutral-200 bg-white dark:border-neutral-800 dark:bg-neutral-900',
    mobileDivider: 'border-neutral-200 dark:border-neutral-800',
  },
} as const;

const MainLayout: React.FC = () => {
  const [isDark, setIsDark] = useState<boolean>(getInitialTheme);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const isCalculator = useMatch('/simulador/:slug');
  const location = useLocation();
  const hasDarkHero =
    location.pathname === '/beta-access' ||
    location.pathname === '/quem-somos' ||
    location.pathname === '/apoiar' ||
    location.pathname === '/privacidade' ||
    location.pathname.startsWith('/minha-area');
  const headerTheme = HEADER_THEMES[hasDarkHero ? 'home' : 'default'];
  const { user } = useAuth();

  const isAuthenticated = Boolean(user);
  const userAreaPath = isAuthenticated ? '/minha-area' : '/acesso';

  useEffect(() => {
    document.documentElement.classList.toggle('dark', isDark);
    try {
      window.localStorage.setItem(THEME_STORAGE_KEY, isDark ? 'dark' : 'light');
    } catch {
      // Ignora erro de escrita em ambientes restritos.
    }
  }, [isDark]);

  useEffect(() => {
    setMobileMenuOpen(false);
  }, [location.pathname, location.hash]);

  useEffect(() => {
    if (!mobileMenuOpen) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setMobileMenuOpen(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [mobileMenuOpen]);

  const toggleTheme = () => {
    setIsDark((prev) => !prev);
  };

  const isNavItemActive = (item: (typeof NAV_ITEMS)[number]) => {
    if (item.matchHash) {
      return location.pathname === item.matchPath && location.hash === item.matchHash;
    }
    if (item.matchPath === '/beta-access') {
      return location.pathname === '/beta-access' && location.hash !== '#simulators';
    }
    return location.pathname === item.matchPath;
  };

  return (
    <div className="flex min-h-screen flex-col bg-neutral-50 font-sans text-neutral-900 transition-colors duration-300 dark:bg-neutral-950 dark:text-neutral-100">
      {!isCalculator && (
        <header className={`sticky top-0 z-50 transition-colors ${headerTheme.header}`}>
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="hidden h-20 lg:flex lg:items-center lg:justify-between">
              <div className="flex min-w-0 items-center gap-8">
                <Link
                  to="/beta-access"
                  className={`flex min-w-0 shrink-0 items-center gap-3 rounded-lg focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 ${headerTheme.focusOutline}`}
                >
                  <img src={logo} alt="Salário do Servidor" className="h-10 w-10 shrink-0 object-contain" />
                  <span className="flex min-w-0 flex-col">
                    <span className={`min-w-0 text-h4 font-extrabold leading-tight tracking-tight ${headerTheme.brandTitle}`}>
                      Salário do <span className="gradient-text">Servidor</span>
                    </span>
                    <span className={`text-overline leading-tight ${headerTheme.brandSubtitle}`}>
                      Simulador de Holerites
                    </span>
                  </span>
                </Link>

                <nav aria-label="Navegação principal" className="flex items-center gap-2">
                  {NAV_ITEMS.map((item) => {
                    const active = isNavItemActive(item);
                    return (
                      <Link
                        key={item.to}
                        to={item.to}
                        aria-current={active ? 'page' : undefined}
                        className={`rounded-full px-4 py-2 text-body font-semibold transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 ${headerTheme.focusOutline} ${
                          active ? headerTheme.navActive : headerTheme.navInactive
                        }`}
                      >
                        {item.label}
                      </Link>
                    );
                  })}
                </nav>
              </div>

              <div className="flex shrink-0 items-center gap-3">
                <button
                  type="button"
                  onClick={toggleTheme}
                  aria-label={isDark ? 'Ativar tema claro' : 'Ativar tema escuro'}
                  className={`inline-flex min-h-11 min-w-11 items-center justify-center rounded-full transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 ${headerTheme.focusOutline} ${headerTheme.themeBtn}`}
                >
                  {isDark ? <Sun className="h-5 w-5" aria-hidden="true" /> : <Moon className="h-5 w-5" aria-hidden="true" />}
                </button>

                <Link
                  to="/apoiar"
                  className={`inline-flex min-h-11 items-center gap-2 rounded-full border px-4 py-2 text-body font-semibold transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 ${headerTheme.focusOutline} ${headerTheme.supportBtn}`}
                >
                  <Heart className="h-4 w-4" aria-hidden="true" />
                  <span>Apoiar</span>
                </Link>

                <Link
                  to={userAreaPath}
                  className={`inline-flex min-h-11 items-center gap-2 rounded-full border px-4 py-2 text-body font-semibold transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 ${headerTheme.focusOutline} ${headerTheme.userAreaDesktop}`}
                >
                  {isAuthenticated && <UserCheck className={headerTheme.userCheckIcon} aria-hidden="true" />}
                  <span>Minha Área</span>
                </Link>
              </div>
            </div>

            <div className="flex min-h-16 items-center justify-between gap-2 py-2 lg:hidden">
              <Link
                to="/beta-access"
                className={`flex min-w-0 items-center gap-2.5 rounded-lg focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 ${headerTheme.focusOutline}`}
              >
                <img src={logo} alt="Salário do Servidor" className="h-9 w-9 shrink-0 object-contain" />
                <span className="flex min-w-0 flex-col">
                  <span className={`truncate text-h4 font-extrabold leading-tight tracking-tight ${headerTheme.brandTitle}`}>
                    Salário do <span className="gradient-text">Servidor</span>
                  </span>
                  <span className={`truncate text-overline leading-tight ${headerTheme.brandSubtitle}`}>
                    Simulador de Holerites
                  </span>
                </span>
              </Link>

              <div className="flex shrink-0 items-center gap-1.5">
                <button
                  type="button"
                  onClick={toggleTheme}
                  aria-label={isDark ? 'Ativar tema claro' : 'Ativar tema escuro'}
                  className={`inline-flex min-h-11 min-w-11 items-center justify-center rounded-full transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 ${headerTheme.focusOutline} ${headerTheme.themeBtn}`}
                >
                  {isDark ? <Sun className="h-5 w-5" aria-hidden="true" /> : <Moon className="h-5 w-5" aria-hidden="true" />}
                </button>

                <button
                  type="button"
                  onClick={() => setMobileMenuOpen((prev) => !prev)}
                  aria-expanded={mobileMenuOpen}
                  aria-controls="mobile-site-nav"
                  aria-label={mobileMenuOpen ? 'Fechar menu de navegação' : 'Abrir menu de navegação'}
                  className={`inline-flex min-h-11 min-w-11 items-center justify-center rounded-full border transition-colors focus-visible:outline focus-visible:outline-2 ${headerTheme.focusOutline} ${headerTheme.mobileMenuBtn}`}
                >
                  {mobileMenuOpen ? <X className="h-5 w-5" aria-hidden="true" /> : <Menu className="h-5 w-5" aria-hidden="true" />}
                </button>
              </div>
            </div>
          </div>

          {mobileMenuOpen && (
            <div id="mobile-site-nav" className={`border-t px-4 pt-3 pb-5 lg:hidden ${headerTheme.mobileDrawer}`}>
              <nav aria-label="Navegação principal mobile" className="flex flex-col gap-1">
                {NAV_ITEMS.map((item) => {
                  const active = isNavItemActive(item);
                  return (
                    <Link
                      key={item.to}
                      to={item.to}
                      aria-current={active ? 'page' : undefined}
                      className={`inline-flex min-h-11 items-center rounded-xl px-3 text-body-lg font-semibold transition-colors ${
                        active ? headerTheme.navActive : headerTheme.mobileNavInactive
                      }`}
                    >
                      {item.label}
                    </Link>
                  );
                })}
              </nav>

              <div className={`mt-4 grid grid-cols-2 gap-2.5 border-t pt-4 ${headerTheme.mobileDivider}`}>
                <Link
                  to={userAreaPath}
                  className={`inline-flex min-h-11 items-center justify-center gap-2 rounded-full border px-4 py-2 text-body font-semibold transition-colors ${headerTheme.userAreaMobile}`}
                >
                  {isAuthenticated && <UserCheck className={headerTheme.userCheckIcon} aria-hidden="true" />}
                  <span>Minha Área</span>
                </Link>

                <Link
                  to="/apoiar"
                  className={`inline-flex min-h-11 items-center justify-center gap-2 rounded-full border px-4 py-2 text-body font-semibold transition-colors ${headerTheme.supportBtn}`}
                >
                  <Heart className="h-4 w-4" aria-hidden="true" />
                  <span>Apoiar</span>
                </Link>
              </div>
            </div>
          )}
        </header>
      )}

      <main className="flex-grow">
        <Outlet context={{ isDark, toggleTheme } satisfies SiteTheme} />
      </main>

      <footer className="bg-brand-ink text-neutral-300 transition-colors duration-300 dark:bg-neutral-950">
        <div
          aria-hidden="true"
          className="h-0.5 w-full bg-gradient-to-r from-brand-blue via-brand-sky to-brand-green"
        />
        <div className="mx-auto max-w-7xl px-4 pt-16 pb-10 sm:px-6 lg:px-8">
          <div className="mb-14 grid grid-cols-1 gap-10 md:grid-cols-2 lg:grid-cols-12 lg:gap-10">
            <div className="space-y-4 lg:col-span-3">
              <div className="flex items-center gap-3">
                <img src={logo} alt="Salário do Servidor" className="h-10 w-10 object-contain" />
                <span className="text-h4 font-bold tracking-tight text-white">
                  Salário do <span className="gradient-text">Servidor</span>
                </span>
              </div>
              <p className="max-w-xs text-body leading-relaxed text-neutral-300">
                Simulador especializado em holerites e contracheques do serviço público brasileiro, detalhando créditos, descontos e valor líquido rubrica por rubrica.
              </p>
            </div>

            <div className="lg:col-span-2">
              <h4 className="mb-5 text-body-lg font-bold text-white">Sobre o Site</h4>
              <ul className="space-y-3 text-body">
                <li>
                  <Link to="/quem-somos" className="transition-colors hover:text-brand-sky">
                    Quem Somos
                  </Link>
                </li>
                <li>
                  <Link to="/privacidade" className="transition-colors hover:text-brand-sky">
                    Privacidade e Termos
                  </Link>
                </li>
                <li>
                  <Link to="/apoiar" className="transition-colors hover:text-brand-sky">
                    Apoiar o Projeto
                  </Link>
                </li>
              </ul>
            </div>

            <div className="lg:col-span-3">
              <h4 className="mb-5 text-body-lg font-bold text-white">Links Úteis</h4>
              <ul className="space-y-3 text-body">
                <li>
                  <a
                    className="transition-colors hover:text-brand-sky"
                    href="https://portaldatransparencia.gov.br"
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    Portal da Transparência
                  </a>
                </li>
                <li>
                  <a
                    className="transition-colors hover:text-brand-sky"
                    href="https://www.gov.br/receitafederal"
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    Receita Federal
                  </a>
                </li>
                <li>
                  <a
                    className="transition-colors hover:text-brand-sky"
                    href="https://www.in.gov.br"
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    Diário Oficial
                  </a>
                </li>
                <li>
                  <a
                    className="transition-colors hover:text-brand-sky"
                    href="https://www.planalto.gov.br/legislacao"
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    Legislação Federal
                  </a>
                </li>
              </ul>
            </div>

            <div className="lg:col-span-4">
              <h4 className="mb-5 text-body-lg font-bold text-white">Contato</h4>
              <ul className="space-y-3 text-body">
                <li>
                  <a
                    href="mailto:contato@salariodoservidor.com.br"
                    className="flex items-center gap-3 transition-colors hover:text-brand-sky"
                  >
                    <Mail className="h-5 w-5 shrink-0 text-brand-sky" aria-hidden="true" />
                    <span className="min-w-0 break-words sm:whitespace-nowrap">contato@salariodoservidor.com.br</span>
                  </a>
                </li>
                <li className="flex items-center gap-3">
                  <MapPin className="h-5 w-5 shrink-0 text-brand-sky" aria-hidden="true" />
                  <span>São Paulo, SP</span>
                </li>
                <li>
                  <Link to="/apoiar" className="group flex items-center gap-3 transition-colors hover:text-brand-sky">
                    <Heart
                      className="h-5 w-5 shrink-0 text-error-400 transition-transform group-hover:scale-110"
                      aria-hidden="true"
                    />
                    <span>Apoie o Projeto</span>
                  </Link>
                </li>
              </ul>
            </div>
          </div>

          <div className="mb-8 flex justify-center opacity-75 transition-opacity hover:opacity-100">
            <VersionBadge />
          </div>

          <div className="items-center border-t border-white/10 pt-8 text-center md:flex md:justify-between md:text-left">
            <p className="mb-4 text-body text-neutral-400 md:mb-0">
              © 2026 Salário do Servidor. Todos os direitos reservados.
              <span className="mt-1 block text-neutral-400 md:mt-0 md:ml-2 md:inline">
                Simulação informativa — sempre confira com o contracheque emitido pelo seu órgão.
              </span>
            </p>
            <div className="flex justify-center gap-6 text-body font-semibold md:justify-end">
              <Link to="/privacidade" className="text-neutral-300 transition-colors hover:text-white">
                Privacidade e Termos
              </Link>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
};

export default MainLayout;
