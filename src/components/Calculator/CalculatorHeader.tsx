import { getPowerHubByBranch } from '../../services/config/catalogCalculatorGroups';
import { orgStatusLabel } from '../../services/config/orgStatusLabel';
import { useRef, useState } from 'react';
import type { MouseEventHandler } from 'react';
import { Link, useMatch, useOutletContext } from 'react-router-dom';
import { ArrowLeftRight, Landmark, Menu, Moon, Search, Sun, X } from 'lucide-react';
import type { SiteTheme } from '../MainLayout';
import type { CourtConfig } from '../../types';
import type { CalculatorSection } from './calculatorSections';
import type { CalculatorSearchDestination, SearchEntry } from './calculatorSearchIndex';
import { CalculatorSearch } from './CalculatorSearch';
import logo from '../../assets/logo.png';

const SITE_LINKS = [
    { to: '/', label: 'Início' },
    { to: '/#simulators', label: 'Simuladores' },
    { to: '/simulacao-rapida', label: 'Simulação rápida' },
    { to: '/comparar', label: 'Comparar' },
    { to: '/guias', label: 'Guias' },
    { to: '/quem-somos', label: 'Quem Somos' },
    { to: '/acesso', label: 'Minha Área' },
    { to: '/apoiar', label: 'Apoiar' }
];

const headerAction = 'grid h-11 w-11 shrink-0 place-items-center rounded-xl text-neutral-200 transition-colors hover:bg-white/10 hover:text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-brand-sky';

interface SimulationModeLink {
    current: 'quick' | 'advanced';
    to: string;
    state?: unknown;
    onClick?: MouseEventHandler<HTMLAnchorElement>;
}

export function CalculatorHeader({ agencyName, courtConfig, onSelectSearchResult, onOpenOrgSwitcher, orgSwitcherLabel, searchEntries, searchSections, onOpenAccount, simulationMode }: {
    agencyName?: string;
    courtConfig?: CourtConfig;
    onSelectSearchResult?: (destination: CalculatorSearchDestination) => void;
    onOpenOrgSwitcher?: () => void;
    orgSwitcherLabel?: string;
    searchEntries?: SearchEntry[];
    searchSections?: readonly CalculatorSection[];
    /** Antes de abrir a Minha Área, que pode pedir login. */
    onOpenAccount?: () => void;
    simulationMode?: SimulationModeLink;
}) {
    const theme = useOutletContext<SiteTheme | undefined>();
    const isQuick = Boolean(useMatch('/simulacao-rapida'));
    const menuRef = useRef<HTMLDetailsElement>(null);
    const searchInputRef = useRef<HTMLInputElement>(null);
    const mobileSearchToggleRef = useRef<HTMLButtonElement>(null);
    const [mobileSearchOpen, setMobileSearchOpen] = useState(false);

    const generalSlug = getPowerHubByBranch(courtConfig?.orgBranch)?.general_slug;
    const status = courtConfig?.orgStatus && orgStatusLabel(courtConfig.orgStatus,
        Boolean(generalSlug && courtConfig.orgSlug === generalSlug));
    const hasSearch = Boolean(courtConfig && onSelectSearchResult);

    const toggleMobileSearch = () => {
        setMobileSearchOpen(prev => {
            const next = !prev;
            if (next) {
                window.requestAnimationFrame(() => searchInputRef.current?.focus());
            }
            return next;
        });
    };

    const closeMobileSearch = (restoreFocus = false) => {
        setMobileSearchOpen(false);
        if (restoreFocus) {
            window.requestAnimationFrame(() => mobileSearchToggleRef.current?.focus());
        }
    };

    const handleSearchSelect = (destination: CalculatorSearchDestination) => {
        setMobileSearchOpen(false);
        onSelectSearchResult?.(destination);
    };

    return (
        <header data-calculator-header className="rounded-t-[inherit] bg-brand-ink text-white dark:bg-neutral-950">
            <div className="calculator-header-bar gap-y-1.5 px-4 py-2 sm:px-5">
                <div className="calculator-header-top">
                    <Link
                        to="/"
                        className="flex min-h-11 min-w-0 items-center gap-2.5 rounded-lg focus-visible:outline focus-visible:outline-2 focus-visible:outline-brand-sky"
                    >
                        <img src={logo} alt="" className="h-8 w-8 shrink-0 object-contain" />
                        <span className="truncate text-body font-extrabold leading-tight tracking-tight text-white sm:text-body-lg">
                            Salário do <span className="gradient-text">Servidor</span>
                        </span>
                    </Link>

                    <div className="calculator-header-actions flex shrink-0 items-center gap-1">
                        {hasSearch && (
                            <button
                                ref={mobileSearchToggleRef}
                                type="button"
                                onClick={toggleMobileSearch}
                                aria-expanded={mobileSearchOpen}
                                aria-label={mobileSearchOpen ? 'Fechar busca na calculadora' : 'Buscar na calculadora'}
                                className={`calculator-mobile-grid ${headerAction} ${mobileSearchOpen ? 'bg-white/15 text-brand-sky' : ''}`}
                            >
                                {mobileSearchOpen ? <X size={18} aria-hidden="true" /> : <Search size={18} aria-hidden="true" />}
                            </button>
                        )}
                        {theme && (
                            <button
                                type="button"
                                className={headerAction}
                                onClick={theme.toggleTheme}
                                aria-label={theme.isDark ? 'Ativar tema claro' : 'Ativar tema escuro'}
                            >
                                {theme.isDark ? <Sun size={18} aria-hidden="true" /> : <Moon size={18} aria-hidden="true" />}
                            </button>
                        )}
                        <details
                            ref={menuRef}
                            className="relative"
                            onBlur={event => {
                                if (!event.currentTarget.contains(event.relatedTarget)) event.currentTarget.open = false;
                            }}
                            onKeyDown={event => {
                                if (event.key === 'Escape' && menuRef.current?.open) {
                                    event.stopPropagation();
                                    menuRef.current.open = false;
                                    menuRef.current.querySelector('summary')?.focus();
                                }
                            }}
                        >
                            <summary
                                aria-label="Menu do site"
                                className={`${headerAction} cursor-pointer list-none [&::-webkit-details-marker]:hidden`}
                            >
                                <Menu size={20} aria-hidden="true" />
                            </summary>
                            <nav
                                aria-label="Navegação do site"
                                className="absolute right-0 top-full z-50 mt-2 w-48 rounded-xl border border-neutral-200 bg-white p-1.5 text-neutral-900 shadow-xl dark:border-neutral-700 dark:bg-neutral-900 dark:text-neutral-100"
                            >
                                {SITE_LINKS.map(link => (
                                    <Link
                                        key={link.to}
                                        to={link.to}
                                        state={link.to === simulationMode?.to ? simulationMode.state : undefined}
                                        onClick={event => {
                                            if (link.to === '/acesso') onOpenAccount?.();
                                            if (link.to === simulationMode?.to) simulationMode.onClick?.(event);
                                            if (!event.defaultPrevented && menuRef.current) menuRef.current.open = false;
                                        }}
                                        aria-current={link.to === '/simulacao-rapida' && isQuick ? 'page' : undefined}
                                        className="flex min-h-11 items-center rounded-lg px-3 text-body-sm font-semibold text-neutral-800 transition-colors hover:bg-neutral-100 dark:bg-transparent dark:text-neutral-100 dark:hover:bg-neutral-800"
                                    >
                                        {link.label}
                                    </Link>
                                ))}
                            </nav>
                        </details>
                    </div>
                </div>

                {onOpenOrgSwitcher ? (
                    <button
                        type="button"
                        onClick={onOpenOrgSwitcher}
                        aria-label={agencyName ? `${orgSwitcherLabel ?? 'Trocar tribunal'}: ${agencyName}` : (orgSwitcherLabel ?? 'Selecionar tribunal')}
                        className="calculator-header-agency group flex min-h-11 min-w-0 items-center gap-2 border-t border-white/10 pt-1.5 text-left text-body-sm font-semibold text-neutral-100 transition-colors hover:text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-brand-sky"
                    >
                        <Landmark className="h-4 w-4 shrink-0 text-brand-sky" aria-hidden="true" />
                        {agencyName && (
                            <span className="min-w-0 text-neutral-100 group-hover:text-white">
                                <span className="block truncate" title={agencyName}>{agencyName}</span>
                                {status && <span className="block text-caption text-neutral-300">{status}</span>}
                            </span>
                        )}
                        <span className="ml-auto inline-flex shrink-0 items-center gap-1.5 rounded-full border border-white/15 bg-white/10 px-3 py-1 text-body-xs font-semibold text-white transition-colors group-hover:border-brand-sky/60 group-hover:bg-white/15 dark:bg-neutral-900">
                            <ArrowLeftRight className="h-3.5 w-3.5 text-brand-sky" aria-hidden="true" />
                            <span>{orgSwitcherLabel ?? (agencyName ? 'Trocar tribunal' : 'Selecionar tribunal')}</span>
                        </span>
                    </button>
                ) : (
                    <Link
                        to="/#simulators"
                        aria-label={agencyName ? `Trocar órgão: ${agencyName}` : 'Selecionar órgão'}
                        className="calculator-header-agency group flex min-h-11 min-w-0 items-center gap-2 border-t border-white/10 pt-1.5 text-body-sm font-semibold text-neutral-100 transition-colors hover:text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-brand-sky"
                    >
                        <Landmark className="h-4 w-4 shrink-0 text-brand-sky" aria-hidden="true" />
                        {agencyName && (
                            <span className="min-w-0 text-neutral-100 group-hover:text-white">
                                <span className="block truncate" title={agencyName}>{agencyName}</span>
                                {status && <span className="block text-caption text-neutral-300">{status}</span>}
                            </span>
                        )}
                        <span className="ml-auto inline-flex shrink-0 items-center gap-1.5 rounded-full border border-white/15 bg-white/10 px-3 py-1 text-body-xs font-semibold text-white transition-colors group-hover:border-brand-sky/60 group-hover:bg-white/15 dark:bg-neutral-900">
                            <ArrowLeftRight className="h-3.5 w-3.5 text-brand-sky" aria-hidden="true" />
                            <span>{agencyName ? 'Trocar órgão' : 'Selecionar órgão'}</span>
                        </span>
                    </Link>
                )}

                {simulationMode && (
                    <nav aria-label="Modo de simulação" className="grid grid-cols-2 rounded-xl border border-white/15 p-0.5 min-[960px]:col-start-3 min-[960px]:row-start-1 min-[960px]:justify-self-center">
                        {(['quick', 'advanced'] as const).map(mode => {
                            const label = mode === 'quick' ? 'Rápido' : 'Avançado';
                            const item = 'flex min-h-11 items-center justify-center rounded-lg px-3 text-body-sm font-semibold';
                            return mode === simulationMode.current
                                ? <span key={mode} aria-current="page" className={`${item} bg-white/15 text-white`}>{label}</span>
                                : <Link key={mode} to={simulationMode.to} state={simulationMode.state} onClick={simulationMode.onClick}
                                    className={`${item} text-neutral-200 hover:bg-white/10 hover:text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-brand-sky`}>{label}</Link>;
                        })}
                    </nav>
                )}

                {courtConfig && onSelectSearchResult && (
                    <div className={`calculator-search-slot mt-1 min-w-0 pb-1 ${mobileSearchOpen ? 'is-open' : ''}`}>
                        <CalculatorSearch
                            courtConfig={courtConfig}
                            entries={searchEntries}
                            sections={searchSections}
                            onSelect={handleSearchSelect}
                            surface="dark"
                            inputRef={searchInputRef}
                            onEscapeEmpty={() => closeMobileSearch(true)}
                        />
                    </div>
                )}
            </div>
            <div aria-hidden="true" className="h-1 w-full brand-gradient" />
        </header>
    );
}
