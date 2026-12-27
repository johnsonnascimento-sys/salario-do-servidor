import React from 'react';
import type { ComparisonOptions, ComparisonSelection } from '../../services/compare/careerComparison';
import type { StateCivilTitle, StateCivilWorkplaceId } from '../../types/stateCivilPayroll';
import { FIELD, HELP, LABEL, wholeNumber } from './compareFields';

interface Props {
  id: string;
  options: NonNullable<ComparisonOptions['stateCivil']>;
  selection: ComparisonSelection;
  onChange: (patch: Partial<ComparisonSelection>) => void;
}

/** Campo em branco continua em branco: a parcela que depende dele aparece como "Não informado". */
const optional = (event: React.ChangeEvent<HTMLInputElement>, max?: number) =>
  event.target.value === '' ? undefined : wholeNumber(event.target.valueAsNumber, max);

export const CompareStateCivilFields: React.FC<Props> = ({ id, options, selection, onChange }) => (
  <>
    {options.workplaces.length > 1 && (
      <>
        <label htmlFor={`${id}-lotacao`} className={`${LABEL} mt-3`}>Lotação</label>
        <select id={`${id}-lotacao`} className={FIELD} value={selection.lotacao} onChange={(e) => onChange({ lotacao: e.target.value as StateCivilWorkplaceId })}>
          {options.workplaces.map((item) => <option key={item.value} value={item.value}>{item.label}</option>)}
        </select>
      </>
    )}

    <label htmlFor={`${id}-qualificacao`} className={`${LABEL} mt-3`}>Adicional de qualificação (título)</label>
    <select id={`${id}-qualificacao`} className={FIELD} value={selection.title ?? ''} onChange={(e) => onChange({ title: (e.target.value || undefined) as StateCivilTitle | undefined })}>
      <option value="">Não recebe</option>
      {options.titles.map((item) => <option key={item.value} value={item.value}>{item.label}</option>)}
    </select>

    {options.hasServiceTime && (
      <>
        <label htmlFor={`${id}-quinquenios`} className={`${LABEL} mt-3`}>Quinquênios</label>
        <input
          id={`${id}-quinquenios`} type="number" min={0} step={1} className={FIELD}
          aria-describedby={`${id}-quinquenios-ajuda`}
          value={selection.servicePeriods ?? 0}
          onChange={(e) => onChange({ servicePeriods: wholeNumber(e.target.valueAsNumber) })}
        />
        <p id={`${id}-quinquenios-ajuda`} className={HELP}>Um a cada 5 anos de serviço. A sexta-parte entra junto quando o tempo alcança.</p>
      </>
    )}

    <label htmlFor={`${id}-idade`} className={`${LABEL} mt-3`}>Idade</label>
    <input
      id={`${id}-idade`} type="number" min={0} step={1} className={FIELD} aria-describedby={`${id}-idade-ajuda`}
      value={selection.age ?? ''}
      onChange={(e) => onChange({ age: optional(e) || undefined })}
    />
    <p id={`${id}-idade-ajuda`} className={HELP}>
      Define o auxílio-saúde e a alíquota do IAMSPE. Em branco, o auxílio-saúde fica de fora e o IAMSPE usa a alíquota menor.
    </p>

    <label htmlFor={`${id}-dias`} className={`${LABEL} mt-3`}>Dias trabalhados no mês</label>
    <input
      id={`${id}-dias`} type="number" min={0} max={options.maxDays} step={1} className={FIELD} aria-describedby={`${id}-dias-ajuda`}
      value={selection.workedDays ?? ''}
      onChange={(e) => onChange({ workedDays: optional(e, options.maxDays) })}
    />
    <p id={`${id}-dias-ajuda`} className={HELP}>Presenciais ou remotos. Contam para o auxílio-alimentação.</p>

    <label htmlFor={`${id}-presenciais`} className={`${LABEL} mt-3`}>Dias presenciais</label>
    <input
      id={`${id}-presenciais`} type="number" min={0} max={selection.workedDays ?? 0} step={1} className={FIELD}
      aria-describedby={`${id}-presenciais-ajuda`} disabled={selection.workedDays === undefined}
      value={selection.presentialDays ?? ''}
      onChange={(e) => onChange({ presentialDays: optional(e, selection.workedDays) })}
    />
    <p id={`${id}-presenciais-ajuda`} className={HELP}>Contam para o auxílio-transporte. Preencha antes os dias trabalhados.</p>
  </>
);
