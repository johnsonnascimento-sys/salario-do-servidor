import React, { useMemo, useState } from 'react';
import { stateCivilPositionRows } from '../../services/content/stateCivilPositionRows';
import { mapEffectiveConfigToCourtConfig } from '../../services/config/mapEffectiveConfig';
import { resolveMonth } from '../../services/config/monthlyRule';
import type { EffectiveConfig, PowerConfig } from '../../services/config/types';
import type { CourtConfig } from '../../types/config';
import type { StateCivilPositionKind, StateCivilPositions, StateCivilWorkplaceId } from '../../types/stateCivilPayroll';
import { formatBRL, formatValidityDate } from './formatters';

const KINDS: Array<[StateCivilPositionKind, string]> = [['efetivo', 'Cargos efetivos'], ['comissao', 'Cargos em comissão']];
const WORKPLACES: Array<[StateCivilWorkplaceId, string]> = [['geral', 'Lotação geral'], ['gabinete', 'Gabinete']];

const pill = (active: boolean) =>
  `min-h-11 rounded-full px-3.5 py-1.5 text-body-sm font-semibold transition-colors ${
    active
      ? 'bg-brand-blue text-white'
      : 'bg-neutral-100 text-neutral-700 hover:bg-neutral-200 dark:bg-neutral-800 dark:text-neutral-300 dark:hover:bg-neutral-700'
  }`;

/** Tabela por cargo da folha civil estadual. Os valores saem do motor, a partir da configuração. */
export const StateCivilPositionTable: React.FC<{ powerConfig: PowerConfig; powerName: string; today: string }> = ({
  powerConfig,
  powerName,
  today,
}) => {
  const [kind, setKind] = useState<StateCivilPositionKind>('efetivo');
  const [workplace, setWorkplace] = useState<StateCivilWorkplaceId>('geral');
  const competence = today.slice(0, 7);

  const courtConfig = useMemo(
    (): CourtConfig => mapEffectiveConfigToCourtConfig({ ...powerConfig, power_name: powerName } as unknown as EffectiveConfig),
    [powerConfig, powerName],
  );
  const rows = useMemo(
    () => stateCivilPositionRows(courtConfig, competence, kind, workplace),
    [courtConfig, competence, kind, workplace],
  );
  const version = resolveMonth<StateCivilPositions['versions'][number]>(courtConfig.stateCivilPayroll?.positions?.versions, competence);
  if (!version) return null;
  const source = kind === 'comissao' ? version.commission_source : version.source;

  return (
    <section
      aria-label="Vencimentos por cargo"
      className="my-6 overflow-hidden rounded-2xl border border-neutral-200 bg-white shadow-sm dark:border-neutral-800 dark:bg-neutral-900"
    >
      <div className="border-b border-neutral-200 bg-neutral-50 px-5 py-4 dark:border-neutral-800 dark:bg-neutral-950/60">
        <h3 className="text-body-lg font-extrabold text-brand-ink dark:text-white">Parcelas da tabela por cargo</h3>
        <p className="mt-0.5 text-body-sm text-neutral-600 dark:text-neutral-400">
          {kind === 'comissao' ? 'Nível inicial' : 'Grau inicial'} de cada cargo, na tabela em vigor desde{' '}
          {formatValidityDate(version.valid_from)}. Sem adicionais, auxílios ou descontos.
        </p>
      </div>
      <div className="flex flex-wrap gap-2 border-b border-neutral-100 px-5 py-3 dark:border-neutral-800">
        {KINDS.map(([value, label]) => (
          <button key={value} type="button" aria-pressed={kind === value} onClick={() => { setKind(value); if (value === 'comissao') setWorkplace('geral'); }} className={pill(kind === value)}>
            {label}
          </button>
        ))}
        {kind === 'efetivo' && WORKPLACES.map(([value, label]) => (
          <button key={value} type="button" aria-pressed={workplace === value} onClick={() => setWorkplace(value)} className={pill(workplace === value)}>
            {label}
          </button>
        ))}
      </div>
      <div className="overflow-x-auto">
        <table className="w-full min-w-[640px] text-left text-body">
          <thead className="border-b border-neutral-200 bg-neutral-50/70 text-body-sm font-bold text-neutral-700 dark:border-neutral-800 dark:bg-neutral-900 dark:text-neutral-300">
            <tr>
              <th className="px-5 py-3">Cargo</th>
              <th className="px-5 py-3 text-right">Padrão</th>
              <th className="px-5 py-3 text-right">Gratificação Judiciária</th>
              <th className="px-5 py-3 text-right">Outras parcelas</th>
              <th className="px-5 py-3 text-right">Total</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-neutral-100 dark:divide-neutral-800">
            {rows.map((row) => (
              <tr key={row.id} className="hover:bg-neutral-50/80 dark:hover:bg-neutral-800/40">
                <th scope="row" className="px-5 py-2.5 font-semibold text-neutral-900 dark:text-neutral-100">
                  {row.label}
                  <span className="block text-caption font-normal text-neutral-500 dark:text-neutral-400">
                    Referência {row.reference}, {kind === 'comissao' ? 'nível' : 'grau'} {row.step}
                  </span>
                </th>
                {[row.salary, row.judicial, row.others].map((value, index) => (
                  <td key={index} className="px-5 py-2.5 text-right font-mono text-neutral-700 dark:text-neutral-300">{formatBRL(value)}</td>
                ))}
                <td className="px-5 py-2.5 text-right font-mono font-bold text-brand-ink dark:text-white">{formatBRL(row.total)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {source && /^https:\/\//i.test(source) && (
        <p className="border-t border-neutral-100 px-5 py-3 text-caption text-neutral-500 dark:border-neutral-800 dark:text-neutral-400">
          Outras parcelas reúne a RETEJ, as parcelas fixas e, em gabinete, a diferença de gabinete.{' '}
          <a href={source} target="_blank" rel="noopener noreferrer" className="underline">Consultar a tabela oficial</a>
        </p>
      )}
    </section>
  );
};
