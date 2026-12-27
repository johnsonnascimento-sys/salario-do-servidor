import { calculateStateCivilFixedRemuneration } from '../agency/engine/modules/stateCivilFixedRemuneration';
import { resolveMonth } from '../config/monthlyRule';
import type { CourtConfig } from '../../types/config';
import type { StateCivilPositionKind, StateCivilWorkplaceId } from '../../types/stateCivilPayroll';

export interface StateCivilPositionRow {
  id: string;
  label: string;
  reference: string;
  /** Grau ou nível inicial da referência. */
  step: string;
  salary: number;
  judicial: number;
  others: number;
  total: number;
}

const sum = (values: number[]) => values.reduce((total, value) => total + Math.round(value * 100), 0) / 100;

/**
 * Parcelas da tabela de cada cargo no grau inicial, pela mesma conta do motor.
 * Vazio quando a competência não tem tabela de cargos.
 */
export function stateCivilPositionRows(
  config: CourtConfig,
  competence: string,
  kind: StateCivilPositionKind,
  workplace: StateCivilWorkplaceId,
): StateCivilPositionRow[] {
  const { rules, positions } = config.stateCivilPayroll!;
  const table = resolveMonth(positions?.versions, competence);
  if (!table || !positions) return [];
  const salaries = config.bases?.salario ?? {};

  return table.positions
    .filter((position) => position.kind === kind && position.workplaces[workplace])
    .sort((a, b) => a.label.localeCompare(b.label, 'pt-BR'))
    .map((position) => {
      const step = Object.keys(salaries[position.reference] ?? {})
        .sort((a, b) => a.localeCompare(b, 'pt-BR', { numeric: true }))[0];
      const { parcels, grossCents } = calculateStateCivilFixedRemuneration(
        {
          situation: kind === 'comissao' ? 'so_comissao' : 'efetivo',
          positionId: position.id,
          workplace,
          step,
        },
        rules, positions, config, competence,
      );
      const amount = (id: string) => parcels.find((parcel) => parcel.id === id)?.amount ?? 0;
      const salary = amount('padrao');
      const judicial = amount('gj');
      return {
        id: position.id,
        label: position.label,
        reference: position.reference,
        step,
        salary,
        judicial,
        others: sum([grossCents / 100, -salary, -judicial]),
        total: grossCents / 100,
      };
    });
}
