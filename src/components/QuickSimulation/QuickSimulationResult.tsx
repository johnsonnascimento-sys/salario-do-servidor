import type { MouseEventHandler } from 'react';
import { ArrowRight } from 'lucide-react';
import { Link } from 'react-router-dom';
import type { CalculatorNavigationState } from '../../types/calculatorRestore';
import { functionLabel } from '../../services/compare/comparisonLabels';
import { QUICK_ACTIVITY_GRATIFICATIONS, type QuickSimulationResult as Result } from '../../services/compare/quickComparison';
import { formatCurrency } from '../../utils/calculations';
import { getSpecificGratificationOptionLabel, getSpecificGratificationPayslipLabel } from '../../utils/gratificationSelection';
import {
  describePensionRegime, pensionRegimeGroup, pensionRegimeShortText, type PensionRegimeSource,
} from '../../utils/pensionRegimeStatus';
import type { CourtConfig } from '../../types';
import { isDailiesEnabled } from '../../services/config/orgCapabilities';
import { CALCULATOR_SHORTCUT_HASHES } from '../Calculator/calculatorSections';
import { PayrollTablesCard } from '../Calculator/PayrollTablesCard';
import { quickPanel } from './QuickSimulationFields';

const LABELS: Record<string, string> = {
  ...Object.fromEntries(QUICK_ACTIVITY_GRATIFICATIONS.map(type => [
    getSpecificGratificationPayslipLabel(type), getSpecificGratificationOptionLabel(type),
  ])),
  'CONTRIBUIÇÃO RPPS (PSS)': 'Contribuição para a previdência',
  'IMPOSTO DE RENDA-EC (EXERCÍCIO CORRENTE)': 'Imposto de Renda retido na fonte',
  'AQ TÍTULOS (LEI 15.292)': 'Adicional de qualificação por título',
  'AQ TREINAMENTO (LEI 15.292)': 'Adicional de qualificação por treinamento',
  'ADICIONAL QUALIFICAÇÃO (TÍTULO)': 'Adicional de qualificação por título',
  'ADICIONAL QUALIFICAÇÃO (TREINAMENTO)': 'Adicional de qualificação por treinamento',
  'AUXILIO-ALIMENTACAO': 'Auxílio-alimentação',
  'VENCIMENTO-ATIVO EC': 'Vencimento básico',
  'GRAT. ATIV. JUD. (GAJ)': 'Gratificação de Atividade Judiciária (GAJ)',
  'GAMPU': 'Gratificação de Atividade do Ministério Público da União (GAMPU)',
};

function rowLabel(label: string) {
  if (label.startsWith('AUXILIO-ALIMENTACAO PROPORCIONAL')) return 'Auxílio-alimentação proporcional';
  const code = label.match(/ - ((?:FC|CJ|CC)\d+|CNE)$/)?.[1];
  if (code) return functionLabel(code);
  const lower = label.toLowerCase();
  return LABELS[label] ?? lower.charAt(0).toUpperCase() + lower.slice(1);
}

interface NetProps {
  regime: PensionRegimeSource;
  result?: Result;
  other?: Result;
  status: string;
  otherUnavailable?: boolean;
}

export function QuickNet({ regime, result, other, status, otherUnavailable }: NetProps) {
  const pension = describePensionRegime(regime);
  const group = pensionRegimeGroup(regime.regimePrev);
  const alternativeNet = other?.payrollNet;
  return (
    <div role="status" aria-atomic="true" data-quick-net className="min-w-0">
      <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
        <span className="text-body-sm font-semibold text-neutral-200">Líquido estimado</span>
        {result && <strong data-quick-net-value className="font-mono text-h3 font-bold tabular-nums text-white">{formatCurrency(result.payrollNet)}</strong>}
      </div>
      {result && pension
        ? <p className="text-body-xs text-neutral-200">{pensionRegimeShortText(pension)}</p>
        : <p className="text-body-xs text-neutral-200">{status}</p>}
      {pension?.unknown && result && (
        <div className="mt-1.5 flex flex-wrap items-baseline justify-between gap-x-2 border-t border-white/20 pt-1.5 text-body-xs text-neutral-200">
          <span>{group === 'antigo' ? 'Com teto do INSS' : 'Sem teto do INSS'}</span>
          {alternativeNet !== undefined
            ? <strong className="font-mono text-body-sm tabular-nums text-white">{formatCurrency(alternativeNet)}</strong>
            : <span>{otherUnavailable ? 'Líquido indisponível' : 'Calculando…'}</span>}
        </div>
      )}
    </div>
  );
}

export function QuickSimulationResult({ config, competence, advancedTo, advancedState, onOpenAdvanced, ...net }: NetProps & {
  config?: CourtConfig;
  advancedTo: string;
  advancedState?: CalculatorNavigationState;
  onOpenAdvanced?: MouseEventHandler<HTMLAnchorElement>;
  competence: string;
}) {
  const { result } = net;
  const shortcuts = advancedTo.startsWith('/simulador/')
    ? [
      { label: 'Horas extras', hash: CALCULATOR_SHORTCUT_HASHES.overtime },
      { label: 'Férias', hash: CALCULATOR_SHORTCUT_HASHES.vacation },
      { label: '13º salário', hash: CALCULATOR_SHORTCUT_HASHES.thirteenth },
      { label: 'Substituição', hash: CALCULATOR_SHORTCUT_HASHES.substitution },
      ...(!config || isDailiesEnabled(config) ? [{ label: 'Diárias', hash: CALCULATOR_SHORTCUT_HASHES.dailies }] : []),
      ...(!config || config.previdenciaComplementar?.enabled ? [{ label: 'Funpresp', hash: CALCULATOR_SHORTCUT_HASHES.funpresp }] : []),
    ]
    : [];
  return (
    <aside className={`${quickPanel} space-y-5`} aria-labelledby="quick-result">
      <h2 id="quick-result" tabIndex={-1} className="scroll-mt-4 text-h4 font-extrabold tracking-tight text-brand-ink dark:text-white">Seu salário no mês</h2>
      <div className="rounded-xl border border-brand-ink bg-brand-ink px-4 py-3 dark:border-neutral-700">
        <QuickNet {...net} />
      </div>
      {result && <>
        <dl className="grid grid-cols-2 gap-2 rounded-xl bg-neutral-100 p-3 dark:bg-neutral-800">
          <div><dt className="text-body-xs text-neutral-700 dark:text-neutral-300">Bruto</dt>
            <dd data-quick-bruto className="font-mono text-body font-bold tabular-nums text-success-700 dark:text-success-400">{formatCurrency(result.payrollCredits)}</dd></div>
          <div><dt className="text-body-xs text-neutral-700 dark:text-neutral-300">Descontos</dt>
            <dd data-quick-descontos className="font-mono text-body font-bold tabular-nums text-error-700 dark:text-error-400">{formatCurrency(result.payrollDebits)}</dd></div>
        </dl>
        <section className="rounded-xl border-2 border-brand-blue/30 p-3.5 dark:border-brand-sky/30">
          <h3 className="text-body font-bold text-brand-ink dark:text-white">Precisa incluir mais itens?</h3>
          <p className="mt-1 text-body-sm text-neutral-700 dark:text-neutral-300">
            A Simulação Avançada é a calculadora completa, em etapas: hora extra, substituição, adicional noturno, férias, 13º, diárias e descontos pessoais. O que você preencheu aqui vai junto.
          </p>
          <Link to={advancedTo} state={advancedState} onClick={onOpenAdvanced}
            className="mt-3 inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-xl bg-brand-blue px-3 py-2 text-center text-body-sm font-bold text-white hover:bg-brand-blue-dark focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-blue dark:focus-visible:outline-brand-sky">
            Abrir simulação avançada <ArrowRight className="h-4 w-4 shrink-0" aria-hidden="true" />
          </Link>
        </section>
        {([{ type: 'C', title: 'O que você recebe' }, { type: 'D', title: 'O que é descontado' }] as const).map(({ type, title }) => (
          <section key={type} className="border-t border-neutral-200 pt-4 dark:border-neutral-800">
            <h3 className="text-body font-bold text-brand-ink dark:text-white">{title}</h3>
            <dl className="mt-2 space-y-2">
              {result.payrollRows.filter(row => row.type === type).map((row, index) => (
                <div key={`${row.label}-${index}`} className="flex flex-wrap justify-between gap-x-3 text-body-sm">
                  <dt className="min-w-0 text-neutral-700 dark:text-neutral-300">{rowLabel(row.label)}</dt>
                  <dd className={`ml-auto font-mono font-semibold tabular-nums ${type === 'D' ? 'text-error-700 dark:text-error-400' : ''}`}>{formatCurrency(row.value)}</dd>
                </div>
              ))}
            </dl>
          </section>
        ))}
        <PayrollTablesCard tables={result.tables} competence={competence} className="border-t border-neutral-200 pt-4 dark:border-neutral-800" />
        <section className="border-t border-neutral-200 pt-4 dark:border-neutral-800">
          <h3 className="text-body font-bold text-brand-ink dark:text-white">O que entrou automaticamente</h3>
          <ul className="mt-2 list-disc space-y-1 pl-5 text-body-sm text-neutral-700 dark:text-neutral-300">
            {Number(result.food) > 0 && <li>Auxílio-alimentação do mês</li>}
            <li>Vencimento e gratificação da carreira, quando prevista</li>
            <li>Contribuição para a previdência e Imposto de Renda, quando devidos</li>
          </ul>
        </section>
      </>}
      <section className="border-t border-neutral-200 pt-4 dark:border-neutral-800">
        <h3 className="text-body font-bold text-brand-ink dark:text-white">O que só a Simulação Avançada inclui</h3>
        <ul className="mt-2 list-disc space-y-1 pl-5 text-body-sm text-neutral-700 dark:text-neutral-300">
          <li>Previdência complementar (Funpresp)</li>
          <li>Vantagens pessoais e descontos pessoais, como consignado e plano de saúde</li>
          <li>Outros auxílios, horas extras, substituição, adicional noturno, férias e décimo terceiro</li>
        </ul>
        {shortcuts.length > 0 && (
          <div className="mt-3">
            <p className="text-body-xs font-semibold text-neutral-600 dark:text-neutral-400">Abrir direto na avançada:</p>
            <div className="mt-1.5 flex flex-wrap gap-2" aria-label="Atalhos diretos para o simulador avançado">
              {shortcuts.map(item => (
                <Link
                  key={item.hash}
                  to={{ pathname: advancedTo, hash: item.hash }}
                  state={advancedState}
                  onClick={onOpenAdvanced}
                  className="inline-flex min-h-9 items-center rounded-lg border border-neutral-200 bg-white px-2.5 py-1 text-body-xs font-semibold text-brand-blue transition-colors hover:border-brand-blue/50 hover:bg-brand-blue/5 focus-visible:outline focus-visible:outline-2 focus-visible:outline-brand-blue dark:border-neutral-700 dark:bg-neutral-900 dark:text-brand-sky dark:hover:border-brand-sky/50 dark:hover:bg-brand-sky/10"
                >
                  {item.label}
                </Link>
              ))}
            </div>
          </div>
        )}
      </section>
    </aside>
  );
}
