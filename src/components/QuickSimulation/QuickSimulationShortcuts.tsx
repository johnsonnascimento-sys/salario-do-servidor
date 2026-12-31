import type { MouseEventHandler } from 'react';
import { Link } from 'react-router-dom';
import type { CourtConfig } from '../../types';
import type { CalculatorNavigationState } from '../../types/calculatorRestore';
import { isDailiesEnabled } from '../../services/config/orgCapabilities';
import { CALCULATOR_SHORTCUT_HASHES } from '../Calculator/calculatorSections';
import { quickPanel } from './QuickSimulationFields';

/** Atalhos da rápida para as verbas que só a avançada calcula. O resultado fica no quadro lateral e na barra. */
export function QuickSimulationShortcuts({ config, advancedTo, advancedState, onOpenAdvanced }: {
  config?: CourtConfig;
  advancedTo: string;
  advancedState?: CalculatorNavigationState;
  onOpenAdvanced?: MouseEventHandler<HTMLAnchorElement>;
}) {
  if (!advancedTo.startsWith('/simulador/')) return null;
  const shortcuts = [
    { label: 'Horas extras', hash: CALCULATOR_SHORTCUT_HASHES.overtime },
    { label: 'Férias', hash: CALCULATOR_SHORTCUT_HASHES.vacation },
    { label: '13º salário', hash: CALCULATOR_SHORTCUT_HASHES.thirteenth },
    { label: 'Substituição', hash: CALCULATOR_SHORTCUT_HASHES.substitution },
    ...(!config || isDailiesEnabled(config) ? [{ label: 'Diárias', hash: CALCULATOR_SHORTCUT_HASHES.dailies }] : []),
    ...(!config || config.previdenciaComplementar?.enabled ? [{ label: 'Funpresp', hash: CALCULATOR_SHORTCUT_HASHES.funpresp }] : []),
  ];
  return (
    <nav className={`${quickPanel} mt-4`} aria-label="Atalhos diretos para o simulador avançado">
      <p className="text-body-sm font-semibold text-neutral-700 dark:text-neutral-300">Abrir direto na avançada:</p>
      <div className="mt-2 flex flex-wrap gap-2">
        {shortcuts.map(item => (
          <Link key={item.hash} to={{ pathname: advancedTo, hash: item.hash }} state={advancedState} onClick={onOpenAdvanced}
            className="inline-flex min-h-11 items-center rounded-xl border border-neutral-200 bg-white px-3.5 text-body-sm font-semibold text-brand-blue transition-colors hover:border-brand-blue/50 hover:bg-brand-blue/5 focus-visible:outline focus-visible:outline-2 focus-visible:outline-brand-blue dark:border-neutral-700 dark:bg-neutral-900 dark:text-brand-sky dark:hover:border-brand-sky/50 dark:hover:bg-brand-sky/10">
            {item.label}
          </Link>
        ))}
      </div>
    </nav>
  );
}
