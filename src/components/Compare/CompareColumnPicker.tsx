import React, { useId } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, X } from 'lucide-react';
import { formatCurrency } from '../../utils/calculations';
import type { CalculatorState } from '../../types';
import type { MilitaryHazardDegree } from '../../types/militaryPayroll';
import type { ComparisonOptions, ComparisonSelection } from '../../services/compare/careerComparison';
import { MAX_FOOD_DAYS, remainingMealShifts } from '../../services/compare/comparisonExtras';
import type { ComparableOrg } from '../../services/compare/comparisonOrgs';

interface CompareColumnPickerProps {
  title: string;
  orgs: ComparableOrg[];
  orgSlug: string;
  options?: ComparisonOptions;
  selection?: ComparisonSelection;
  /** Estado que abre esta opção no simulador; ausente enquanto o órgão carrega. */
  simulatorState?: CalculatorState;
  onOrgChange: (slug: string) => void;
  onChange: (patch: Partial<ComparisonSelection>) => void;
  onRemove?: () => void;
}

const FIELD =
  'mt-1 min-h-11 w-full rounded-xl border border-neutral-200 bg-white px-3 text-body text-neutral-900 focus-visible:outline focus-visible:outline-2 focus-visible:outline-brand-blue disabled:opacity-60 dark:border-neutral-700 dark:bg-neutral-950 dark:text-neutral-100';
const LABEL = 'block text-body-sm font-semibold text-neutral-700 dark:text-neutral-300';
const HELP = 'mt-1 text-caption text-neutral-600 dark:text-neutral-400';

const wholeNumber = (value: number, max = Infinity) => Math.min(max, Math.max(0, Math.floor(value) || 0));

export const CompareColumnPicker: React.FC<CompareColumnPickerProps> = ({
  title, orgs, orgSlug, options, selection, simulatorState, onOrgChange, onChange, onRemove,
}) => {
  const id = useId();
  const { allowance, meals } = options?.military?.food ?? {};
  const qualificationFields = options?.qualification ? [
    { key: 'aqTitle' as const, label: 'Adicional de qualificação por título', items: options.qualification.titles },
    { key: 'aqTraining' as const, label: 'Adicional de qualificação por treinamento', items: options.qualification.training },
  ] : [];
  return (
    <fieldset className="min-w-0 rounded-2xl border border-neutral-200 bg-white p-5 dark:border-neutral-800 dark:bg-neutral-900">
      <legend className="sr-only">{title}</legend>
      <div className="flex min-h-11 items-center justify-between gap-2">
        <span className="text-body-lg font-extrabold text-brand-ink dark:text-white">{title}</span>
        {onRemove && (
          <button
            type="button"
            onClick={onRemove}
            aria-label={`Remover ${title}`}
            className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-full text-neutral-600 hover:bg-neutral-100 dark:text-neutral-300 dark:hover:bg-neutral-800"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        )}
      </div>

      <label htmlFor={`${id}-org`} className={LABEL}>Órgão</label>
      <select id={`${id}-org`} className={FIELD} value={orgSlug} onChange={(e) => onOrgChange(e.target.value)}>
        {orgs.map((org) => (
          <option key={org.slug} value={org.slug}>
            {org.name}{org.beta ? ' (Beta)' : ''}
          </option>
        ))}
      </select>

      <label htmlFor={`${id}-cargo`} className={`${LABEL} mt-3`}>Cargo</label>
      <select id={`${id}-cargo`} className={FIELD} disabled={!options} value={selection?.cargo ?? ''} onChange={(e) => onChange({ cargo: e.target.value })}>
        {options?.cargos.map((cargo) => <option key={cargo.value} value={cargo.value}>{cargo.label}</option>)}
      </select>

      <label htmlFor={`${id}-padrao`} className={`${LABEL} mt-3`}>{options?.military ? 'Posto/Graduação' : 'Classe/Padrão'}</label>
      <select id={`${id}-padrao`} className={FIELD} disabled={!options} value={selection?.padrao ?? ''} onChange={(e) => onChange({ padrao: e.target.value })}>
        {options?.padroes.map((padrao) => <option key={padrao.value} value={padrao.value}>{padrao.label} - {formatCurrency(padrao.amount)}</option>)}
      </select>

      <label htmlFor={`${id}-funcao`} className={`${LABEL} mt-3`}>Função ou cargo em comissão</label>
      <select id={`${id}-funcao`} className={FIELD} disabled={!options} value={selection?.funcao ?? ''} onChange={(e) => onChange({ funcao: e.target.value })}>
        {options && <option value={options.noFunctionCode}>{options.noFunctionLabel}</option>}
        {options?.funcoes.map((funcao) => <option key={funcao.value} value={funcao.value}>{funcao.label} - {formatCurrency(funcao.amount)}</option>)}
      </select>

      {selection && qualificationFields.map(({ key, label, items }) => (
        <React.Fragment key={key}>
          <label htmlFor={`${id}-${key}`} className={`${LABEL} mt-3`}>{label}</label>
          <select id={`${id}-${key}`} className={FIELD} value={selection[key] ?? 0} onChange={(e) => onChange({ [key]: Number(e.target.value) })}>
            {items.map((item) => <option key={item.value} value={item.value}>{item.label}{item.value > 0 ? ` - ${formatCurrency(item.amount)}` : ''}</option>)}
          </select>
        </React.Fragment>
      ))}

      {options?.military && selection && (
        <>
          {options.military.hasServiceTime && (
            <>
              <label htmlFor={`${id}-quinquenios`} className={`${LABEL} mt-3`}>Quinquênios</label>
              <input
                id={`${id}-quinquenios`}
                type="number"
                min={0}
                step={1}
                className={FIELD}
                aria-describedby={`${id}-quinquenios-ajuda`}
                value={selection.servicePeriods ?? 0}
                onChange={(e) => onChange({ servicePeriods: wholeNumber(e.target.valueAsNumber) })}
              />
              <p id={`${id}-quinquenios-ajuda`} className={HELP}>
                {selection.servicePeriods ? `${selection.servicePeriods * 5} anos de serviço reconhecidos.` : 'Um a cada 5 anos de serviço.'}
              </p>
            </>
          )}

          <label htmlFor={`${id}-insalubridade`} className={`${LABEL} mt-3`}>{options.military.hazardLabel}</label>
          <select id={`${id}-insalubridade`} className={FIELD} value={selection.hazardDegree} onChange={(e) => onChange({ hazardDegree: e.target.value as MilitaryHazardDegree })}>
            {options.military.hazardDegrees.map((degree) => <option key={degree.value} value={degree.value}>{degree.label} - {formatCurrency(degree.amount)}</option>)}
          </select>

          {allowance && (
            <>
              <label htmlFor={`${id}-alimentacao`} className={`${LABEL} mt-3`}>{allowance.label} (dias)</label>
              <input
                id={`${id}-alimentacao`}
                type="number"
                min={0}
                max={MAX_FOOD_DAYS}
                step={1}
                className={FIELD}
                aria-describedby={`${id}-alimentacao-ajuda`}
                value={selection.foodDays ?? 0}
                onChange={(e) => onChange({ foodDays: wholeNumber(e.target.valueAsNumber, MAX_FOOD_DAYS) })}
              />
              <p id={`${id}-alimentacao-ajuda`} className={HELP}>
                {formatCurrency(allowance.dailyValue)} por dia de serviço. Só para quem recebeu até {formatCurrency(allowance.incomeLimit)} no mês anterior; se recebeu mais, deixe 0.
              </p>
            </>
          )}

          {meals && (
            <div role="group" aria-labelledby={`${id}-turnos`} aria-describedby={`${id}-turnos-ajuda`} className="mt-3">
              <span id={`${id}-turnos`} className={LABEL}>{meals.label} (turnos no mês)</span>
              {meals.tiers.map((tier) => {
                const max = remainingMealShifts(meals, selection.mealShifts ?? {}, tier.code);
                return (
                  <label key={tier.code} className="mt-1 flex items-center justify-between gap-3 text-body-sm text-neutral-700 dark:text-neutral-300">
                    <span>{tier.label} - {formatCurrency(tier.amount)}</span>
                    <input
                      type="number"
                      min={0}
                      max={max}
                      step={1}
                      className={`${FIELD} max-w-20 shrink-0`}
                      value={selection.mealShifts?.[tier.code] ?? 0}
                      onChange={(e) => onChange({ mealShifts: { ...selection.mealShifts, [tier.code]: wholeNumber(e.target.valueAsNumber, max) } })}
                    />
                  </label>
                );
              })}
              <p id={`${id}-turnos-ajuda`} className={HELP}>
                Só quando a refeição não é fornecida no serviço. Até {formatCurrency(meals.maxAmount)} por mês, somando os turnos.
              </p>
            </div>
          )}
        </>
      )}

      {simulatorState && (
        <Link
          to={`/simulador/${orgSlug}`}
          state={{ restoreSnapshot: { calculatorState: simulatorState } }}
          aria-label={`Abrir ${title} no simulador`}
          className="mt-4 inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-full border border-neutral-200 px-4 text-body-sm font-bold text-brand-blue hover:border-brand-blue focus-visible:outline focus-visible:outline-2 focus-visible:outline-brand-blue dark:border-neutral-700 dark:text-brand-sky"
        >
          Abrir no simulador
          <ArrowRight className="h-4 w-4" aria-hidden="true" />
        </Link>
      )}
    </fieldset>
  );
};
