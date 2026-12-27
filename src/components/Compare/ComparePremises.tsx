import React from 'react';
import type { ComparisonPremises } from '../../services/compare/careerComparison';
import { formatValidityDate } from '../Content/formatters';

const FIELD =
  'mt-1 min-h-11 w-full rounded-xl border border-neutral-200 bg-white px-3 text-body text-neutral-900 disabled:opacity-60 dark:border-neutral-700 dark:bg-neutral-950 dark:text-neutral-100';
const LABEL = 'text-body-sm font-semibold text-neutral-700 dark:text-neutral-300';

interface ComparePremisesProps {
  premises: ComparisonPremises;
  vigencias: string[];
  /** Órgãos com previdência militar, aos quais o regime federal não se aplica. */
  militaryOrgs: string[];
  /** Há ao menos um órgão federal entre as opções. */
  hasFederal: boolean;
  /** Há folha civil estadual, que também tem o limite do teto do INSS. */
  stateCivilOrgs: string[];
  onChange: (patch: Partial<ComparisonPremises>) => void;
}

export const ComparePremises: React.FC<ComparePremisesProps> = ({ premises, vigencias, militaryOrgs, hasFederal, stateCivilOrgs, onChange }) => {
  // Mantém visível a vigência escolhida quando o órgão que a oferecia saiu da comparação.
  const dates = [...new Set([...vigencias, ...(premises.vigencia ? [premises.vigencia] : [])])].sort();
  const military = militaryOrgs.length > 0;
  const hasStateCivil = stateCivilOrgs.length > 0;
  const hasPension = hasFederal || hasStateCivil;
  return (
    <div className="grid gap-4 rounded-2xl border border-neutral-200 bg-white p-5 sm:grid-cols-3 dark:border-neutral-800 dark:bg-neutral-900">
      <label className={LABEL}>
        Vigência da tabela salarial
        <select className={FIELD} value={premises.vigencia ?? ''} onChange={(e) => onChange({ vigencia: e.target.value || undefined })}>
          <option value="">Atual</option>
          {dates.map((date) => (
            <option key={date} value={date}>A partir de {formatValidityDate(date)}</option>
          ))}
        </select>
      </label>
      <label className={LABEL}>
        Regime previdenciário ({military ? ['órgãos federais', ...stateCivilOrgs].join(', ') : 'todas as opções'})
        <select
          className={FIELD}
          disabled={military && !hasPension}
          value={premises.regimePrev}
          onChange={(e) => onChange({ regimePrev: e.target.value as ComparisonPremises['regimePrev'] })}
        >
          <option value="antigo">Contribuição sem o limite do teto do INSS</option>
          <option value="rpc">Contribuição limitada ao teto do INSS</option>
        </select>
        <span className="mt-1 block text-caption font-normal text-neutral-600 dark:text-neutral-400">
          {hasPension && 'Em regra, o limite vale para quem ingressou depois da criação da previdência complementar, que não é descontada aqui. '}
          {military && `Não se aplica à previdência militar (${militaryOrgs.join(', ')}), que tem alíquota única.`}
        </span>
      </label>
      <label className={LABEL}>
        Dependentes para o Imposto de Renda
        <input
          type="number"
          min={0}
          step={1}
          className={FIELD}
          value={premises.dependentes}
          onChange={(e) => onChange({ dependentes: Math.max(0, Math.floor(e.target.valueAsNumber) || 0) })}
        />
      </label>
    </div>
  );
};
