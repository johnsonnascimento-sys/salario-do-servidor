import type { LiveExampleScenario } from '../../content/types';
import type { CalculatorState } from '../../types/calculatorState';
import type { CourtConfig } from '../../types/config';
import { INITIAL_STATE } from '../../types/initialState';
import { hasConfirmedMonthlyIncomeTaxTable } from '../../services/config/monthlyIncomeTaxTable';
import {
  pickBestKeyByReference,
  pickPeriodFromScheduleByReference,
  toReferenceMonthIndex,
} from '../../utils/referenceDateUtils';
import { brazilianDate } from './formatters';

const MONTH_LABELS = [
  'JANEIRO',
  'FEVEREIRO',
  'MARÇO',
  'ABRIL',
  'MAIO',
  'JUNHO',
  'JULHO',
  'AGOSTO',
  'SETEMBRO',
  'OUTUBRO',
  'NOVEMBRO',
  'DEZEMBRO',
] as const;

export function buildExampleCalculatorState(
  scenario: LiveExampleScenario,
  courtConfig: CourtConfig,
  today: string = brazilianDate(),
  periodOverride?: number
): CalculatorState {
  const [todayYearStr, todayMonthStr] = today.split('-');
  const todayYear = Number(todayYearStr) || INITIAL_STATE.anoRef;
  const todayMonth = Number(todayMonthStr) || 1;

  const overrides = scenario.stateOverrides ?? {};
  const referenceYear =
    typeof overrides.anoRef === 'number' && Number.isFinite(overrides.anoRef)
      ? overrides.anoRef
      : todayYear;
  const overrideMonth =
    typeof overrides.mesRef === 'string' ? toReferenceMonthIndex(overrides.mesRef) : 0;
  const referenceMonth = overrideMonth > 0 ? overrideMonth : todayMonth;
  const mesRef = MONTH_LABELS[Math.max(0, Math.min(11, referenceMonth - 1))];
  const competence = `${referenceYear}-${String(referenceMonth).padStart(2, '0')}`;

  const schedule = courtConfig.adjustment_schedule ?? [];
  const validPeriods = schedule
    .filter(
      (entry) =>
        entry.date &&
        entry.date <= today &&
        !entry.vetoed &&
        entry.status !== 'vetoed' &&
        entry.status !== 'projected'
    )
    .map((entry) => entry.period);
  const latestPeriod =
    periodOverride !== undefined
      ? periodOverride
      : validPeriods.length > 0
        ? Math.max(...validPeriods)
        : (pickPeriodFromScheduleByReference(schedule, referenceYear, referenceMonth) ?? 0);

  const pssKeys = Object.keys(courtConfig.historico_pss ?? {});
  const tabelaPSS =
    overrides.tabelaPSS || pickBestKeyByReference(pssKeys, referenceYear, referenceMonth);

  const irKeys = Object.keys(courtConfig.historico_ir ?? {});
  let tabelaIR = overrides.tabelaIR || '';
  if (!tabelaIR && irKeys.length > 0) {
    const confirmedIrKeys = irKeys.filter((key) =>
      hasConfirmedMonthlyIncomeTaxTable(courtConfig, key, competence)
    );
    tabelaIR =
      confirmedIrKeys.length === 1
        ? confirmedIrKeys[0]
        : pickBestKeyByReference(irKeys, referenceYear, referenceMonth);
  }

  const rawRegimePrev = overrides.regimePrev ?? INITIAL_STATE.regimePrev;
  const regimePrev = (rawRegimePrev as string) === 'novo' ? 'rpc' : rawRegimePrev;

  return {
    ...INITIAL_STATE,
    periodo: latestPeriod,
    anoRef: referenceYear,
    mesRef,
    funcao: courtConfig.careerCatalog?.noFunctionCode ?? '0',
    tabelaPSS,
    tabelaIR,
    ...overrides,
    regimePrev,
  };
}
