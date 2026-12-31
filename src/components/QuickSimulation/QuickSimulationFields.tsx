import { useId } from 'react';
import type { Ref } from 'react';
import { orgStatusLabel } from '../../services/config/orgStatusLabel';
import type { ComparisonOptions } from '../../services/compare/careerComparison';
import type { QuickActivityGratificationOptions, QuickSelection, QuickSimulationOrg } from '../../services/compare/quickComparison';
import type { RegimeNet } from '../../hooks/calculator/useRegimeNets';
import type { PensionRegimeAnswer, PensionRegimeSource } from '../../utils/pensionRegimeStatus';
import { GratificationEligibilityNotices } from '../Calculator/cards/GratificationEligibilityNotices';
import { PensionRegimeQuestion } from '../Calculator/PensionRegimeQuestion';
import { FIELD, HELP, LABEL } from '../Compare/compareFields';

const monthFormatter = new Intl.DateTimeFormat('pt-BR', { month: 'long', timeZone: 'UTC' });
const MONTHS = Array.from({ length: 12 }, (_, i) => {
  const name = monthFormatter.format(new Date(Date.UTC(2000, i, 1)));
  return { value: String(i + 1).padStart(2, '0'), label: name[0].toUpperCase() + name.slice(1) };
});

const regimeStyles = {
  // A partir de 1280 px, os dois líquidos do “Não sei” já aparecem no quadro lateral.
  formSection: 'min-w-0 xl:[&_dl]:hidden border-t border-neutral-200 pt-5 dark:border-neutral-800',
  checkboxLabel: 'flex min-h-11 cursor-pointer items-center gap-3 rounded-xl border border-neutral-200 px-3 py-2 text-body-sm has-[:checked]:border-brand-blue has-[:checked]:bg-brand-blue/5 dark:border-neutral-700 dark:has-[:checked]:border-brand-sky dark:has-[:checked]:bg-neutral-800',
};

export const quickPanel = 'min-w-0 rounded-2xl border border-neutral-200 bg-white p-4 sm:p-6 dark:border-neutral-800 dark:bg-neutral-900';

function SelectField({ label, value, placeholder, options, disabled, onChange, selectRef }: {
  label: string;
  value: string | number;
  placeholder?: string;
  options: Array<{ value: string | number; label: string }>;
  disabled?: boolean;
  onChange: (value: string) => void;
  selectRef?: Ref<HTMLSelectElement>;
}) {
  const id = useId();
  return (
    <div className="min-w-0">
      <label htmlFor={id} className={LABEL}>{label}</label>
      <select id={id} ref={selectRef} className={FIELD} value={value} disabled={disabled} onChange={event => onChange(event.target.value)}>
        {placeholder && <option value="" disabled>{placeholder}</option>}
        {options.map(option => <option key={option.value} value={option.value}>{option.label}</option>)}
      </select>
    </div>
  );
}

interface Props {
  orgs: QuickSimulationOrg[];
  slug: string;
  month: string;
  year: string;
  allowedMonths?: number[];
  allowedYears?: number[];
  dependents: string;
  dependentsInvalid: boolean;
  hasCareer: boolean;
  options?: ComparisonOptions;
  selection?: QuickSelection;
  activityGratification?: QuickActivityGratificationOptions;
  regime: PensionRegimeSource;
  /** Líquido nos dois regimes, com a resposta “Não sei”. */
  regimeNets: RegimeNet[] | null;
  /** Gratificação do cargo buscado na página inicial, ainda não marcada. */
  suggestion?: string;
  orgRef: Ref<HTMLSelectElement>;
  onOrg: (slug: string) => void;
  onMonth: (month: string) => void;
  onYear: (year: string) => void;
  onDependents: (dependents: string) => void;
  onSelection: (selection: Partial<QuickSelection>) => void;
  onRegime: (answer: PensionRegimeAnswer) => void;
}

export function QuickSimulationFields({
  orgs, slug, month, year, allowedMonths, allowedYears, dependents, dependentsInvalid, hasCareer, options, selection, activityGratification, suggestion, regime, regimeNets, orgRef,
  onOrg, onMonth, onYear, onDependents, onSelection, onRegime,
}: Props) {
  const id = useId();
  const noCareer = !hasCareer || !selection;
  const qualification = options?.qualification;
  const activityOptions = activityGratification?.options ?? [];
  const functions = options ? [{ value: options.noFunctionCode, label: options.noFunctionLabel }, ...options.funcoes] : [];
  const monthOptions = allowedMonths?.length
    ? MONTHS.filter(item => allowedMonths.includes(Number(item.value)))
    : MONTHS;
  const yearOptions = allowedYears?.length
    ? allowedYears.map(item => ({ value: String(item), label: String(item) }))
    : (year ? [{ value: year, label: year }] : []);
  return (
    <form className={`${quickPanel} grid items-start gap-5 lg:grid-cols-2 lg:gap-8`} onSubmit={event => event.preventDefault()} aria-label="Dados da simulação">
      <div className="grid min-w-0 gap-4">
        <SelectField label="Órgão" value={slug} placeholder="Escolha seu órgão" disabled={!orgs.length} selectRef={orgRef}
          options={orgs.map(org => ({ value: org.slug, label: `${org.name} · ${orgStatusLabel(org.status, org.generalRule)}` }))}
          onChange={onOrg} />

        <div className="grid grid-cols-2 gap-3">
          <SelectField label="Mês da folha" value={month} options={monthOptions} onChange={onMonth} />
          <SelectField label="Ano da folha" value={year} options={yearOptions} disabled={!yearOptions.length} onChange={onYear} />
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          <SelectField label="Cargo" value={hasCareer ? selection?.cargo ?? '' : ''}
            placeholder="Escolha o cargo" options={options?.cargos ?? []} disabled={!options?.cargos.length}
            onChange={cargo => onSelection({ cargo, padrao: undefined })} />
          <SelectField label="Classe e padrão" value={noCareer ? '' : selection.padrao}
            placeholder="Escolha o padrão" options={noCareer ? [] : options?.padroes ?? []} disabled={noCareer}
            onChange={padrao => onSelection({ padrao })} />
        </div>

        <SelectField label="Função ou cargo em comissão" value={selection?.funcao ?? ''}
          placeholder="Escolha o cargo primeiro" options={noCareer ? [] : functions} disabled={noCareer}
          onChange={funcao => onSelection({ funcao })} />

        {!noCareer && activityGratification && activityOptions.length > 0 && (
          <div className="min-w-0 space-y-2">
            <SelectField label="Gratificação de atividade" value={selection.gratEspecificaTipo}
              options={[{ value: '0', label: 'Nenhuma' }, ...activityOptions]}
              onChange={value => onSelection({
                gratEspecificaTipo: activityOptions.find(option => option.value === value)?.value ?? '0',
                incidirPSSGrat: undefined,
              })} />
            {suggestion
              ? <p role="status" className={HELP}>Recebe {suggestion}? Selecione se ela consta no seu contracheque.</p>
              : <p className={HELP}>Selecione se a gratificação consta no seu contracheque.</p>}
            {selection.gratEspecificaTipo !== '0' && (
              <>
                <GratificationEligibilityNotices type={selection.gratEspecificaTipo} funcao={selection.funcao}
                  hasActiveFunction={selection.funcao !== options?.noFunctionCode}
                  isMpuNorm={activityGratification.isMpuNorm} functionLocation="na simulação" />
                {activityGratification.pssAvailable && (
                  <label className={regimeStyles.checkboxLabel}>
                    <input type="checkbox" className="h-4 w-4 shrink-0 accent-brand-blue"
                      checked={selection.incidirPSSGrat}
                      onChange={event => onSelection({ incidirPSSGrat: event.target.checked })} />
                    <span>Incluir a gratificação no cálculo da previdência (PSS)</span>
                  </label>
                )}
                {activityGratification.pssAvailable && !activityGratification.pssDefaultRegistered && (
                  <p role="status" className={HELP}>O órgão não tem um padrão de contribuição cadastrado para essa gratificação. Confira a opção acima.</p>
                )}
              </>
            )}
          </div>
        )}

      </div>

      <div className="grid min-w-0 gap-4">
        <fieldset className="min-w-0">
          <legend className="text-body font-bold text-brand-ink dark:text-white">Adicional de qualificação</legend>
          <div className="mt-2 grid gap-3 sm:grid-cols-2">
            <SelectField label="Por título" value={selection?.aqTitle ?? 0} options={qualification?.titles ?? []}
              disabled={noCareer || !qualification?.titles.length} onChange={value => onSelection({ aqTitle: Number(value) })} />
            <SelectField label="Por treinamento" value={selection?.aqTraining ?? 0} options={qualification?.training ?? []}
              disabled={noCareer || !qualification?.training.length} onChange={value => onSelection({ aqTraining: Number(value) })} />
          </div>
          {hasCareer && (!qualification?.titles.length || !qualification?.training.length) && (
            <p className={HELP}>Há opções de qualificação sem cadastro para este cargo e mês.</p>
          )}
        </fieldset>

        <div className="min-w-0">
          <label htmlFor={`${id}-dependentes`} className={LABEL}>Dependentes para o Imposto de Renda</label>
          <input id={`${id}-dependentes`} className={`${FIELD} max-w-28`} type="number" min="0" step="1" inputMode="numeric"
            aria-invalid={dependentsInvalid || undefined} aria-describedby={dependentsInvalid ? `${id}-erro` : undefined}
            value={dependents} onChange={event => onDependents(event.target.value)} />
          {dependentsInvalid && <p id={`${id}-erro`} className={HELP}>Informe um número inteiro igual ou maior que zero.</p>}
        </div>

        <PensionRegimeQuestion state={regime} nets={regimeNets} onAnswer={onRegime} styles={regimeStyles}
          headingAs="h2" intro="INSS significa Instituto Nacional do Seguro Social." />
      </div>
    </form>
  );
}
