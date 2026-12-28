import { taxableAmount } from '../../utils/baseIncomeTax';
import { CalculatorState, CourtConfig } from '../../types';
import { resolveOrgCapabilities } from '../../services/config/orgCapabilities';
import { PresetGrossLine, PresetInstance, roundCurrency } from './dynamicPayrollForm.helpers';

export const buildOvertimeGrossLines = (
  instance: PresetInstance,
  state: CalculatorState,
  courtConfig: CourtConfig
): PresetGrossLine[] => {
  const entries = state.overtimeCalculatedEntries ?? [];
  const entry = instance.overtimeEntryId ? entries.find((item) => item.id === instance.overtimeEntryId) : entries[0];
  if (!entry) return [];

  const he50Bruto = entry.heVal50;
  const he100Bruto = entry.heVal100;
  const he50NoturnaBruto = entry.heVal50Noturna ?? 0;
  const he100NoturnaBruto = entry.heVal100Noturna ?? 0;
  const heTotalBruto = entry.heTotal;
  const defaultDivisor = resolveOrgCapabilities(courtConfig).overtime.defaultDivisor;
  const divisor = entry.divisor && entry.divisor > 0 ? entry.divisor : defaultDivisor;

  const mensalBase = entries.filter((item) => !item.isEA && !item.excluirIR).reduce((sum, item) => sum + taxableAmount(item.heTotal, item.valorSemIR), 0);
  const heIr = entry.excluirIR ? 0 : entry.isEA
    ? (state.irEaEntryTax?.[`he:${entry.id}`] ?? 0)
    : roundCurrency(mensalBase > 0 ? (state.heIrMensal || 0) * taxableAmount(heTotalBruto, entry.valorSemIR) / mensalBase : 0);
  const isCurrentYearEa = state.irEaCurrentYearKeys?.includes(`he:${entry.id}`);
  const irLabel = entry.isEA
    ? 'Desconto IR-EA (Hora extra)'
    : isCurrentYearEa
      ? 'Desconto IR mensal (mesmo ano da folha — sem RRA)'
      : 'Desconto IR (Hora extra)';

  if (Math.abs(roundCurrency(he50Bruto + he100Bruto + he50NoturnaBruto + he100NoturnaBruto) - heTotalBruto) > 0.001) {
    return [
      { label: 'Valor bruto manual/importado', value: heTotalBruto, cardAmount: 'gross' },
      { label: irLabel, value: heIr, isDiscount: true },
      { label: 'Total hora extra Líquido', value: roundCurrency(Math.max(0, heTotalBruto - heIr)), cardAmount: 'net' },
    ];
  }

  const unitLines: PresetGrossLine[] = [];
  if (entry.valorHoraNormal !== undefined && entry.valorHoraNormal > 0) {
    const vNormal = entry.valorHoraNormal;
    unitLines.push(
      { label: `Valor da Hora Normal (divisor ${divisor})`, value: vNormal },
      { label: 'Valor unitário da Hora (+50%)', value: entry.valorHora50 ?? 0 },
      { label: 'Valor unitário da Hora (+100%)', value: entry.valorHora100 ?? 0 }
    );
    if (entry.valorHora50Noturna !== undefined && entry.valorHora100Noturna !== undefined) {
      unitLines.push(
        { label: 'Valor unitário HE 50% Noturna (+25% sobre HE)', value: entry.valorHora50Noturna },
        { label: 'Valor unitário HE 100% Noturna (+25% sobre HE)', value: entry.valorHora100Noturna }
      );
    }
  }

  const desconto50 = roundCurrency(heTotalBruto > 0 ? heIr * he50Bruto / heTotalBruto : 0);
  const nightLines: PresetGrossLine[] = [];
  if (he50NoturnaBruto > 0) {
    nightLines.push({ label: 'Hora extra 50% Noturna Bruto', value: he50NoturnaBruto });
  }
  if (he100NoturnaBruto > 0) {
    nightLines.push({ label: 'Hora extra 100% Noturna Bruto', value: he100NoturnaBruto });
  }

  return [
    ...unitLines,
    { label: 'Hora extra 50% Bruto', value: he50Bruto },
    { label: 'Hora extra 100% Bruto', value: he100Bruto },
    ...nightLines,
    ...(entry.valorSemIR && !entry.excluirIR ? [{ label: 'Parte sem IR (ajuste por verba)', value: entry.valorSemIR }] : []),
    { label: irLabel, value: heIr, isDiscount: true },
    { label: 'Desconto PSS (Hora extra)', value: 0, isDiscount: true },
    ...(nightLines.length === 0 ? [
      { label: 'Hora extra 50% Líquido', value: roundCurrency(Math.max(0, he50Bruto - desconto50)) },
      { label: 'Hora extra 100% Líquido', value: roundCurrency(Math.max(0, he100Bruto - (heIr - desconto50))) },
    ] : []),
    { label: 'Total hora extra Bruto', value: heTotalBruto, cardAmount: 'gross' },
    { label: 'Total hora extra Líquido', value: roundCurrency(Math.max(0, heTotalBruto - heIr)), cardAmount: 'net' },
  ];
};
