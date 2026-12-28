import React, { useLayoutEffect, useMemo, useRef, useState } from 'react';
import type { CalculatorState } from '../../../types';
import type { HealthPlanNetBaseComponents, HealthPlanNetBaseComposition } from '../../../types/healthPlan';
import { formatCurrency } from '../../../utils/calculations';
import { getRemunerationLabels } from '../../../utils/remunerationPresentation';
import {
  computeHealthPlanNetBase,
  isHealthPlanNetBaseFlagEnabled,
} from '../../../services/agency/engine/modules/healthPlanNetBase';

interface Props {
  state: CalculatorState;
  components: HealthPlanNetBaseComponents;
  initialComposition?: HealthPlanNetBaseComposition;
  initialManualNetBase?: number;
  capRate?: number;
  calculationReady: boolean;
  planName?: string;
  normativeProfile?: string;
  styles: any;
  onCancel: () => void;
  onApply: (composition: HealthPlanNetBaseComposition | undefined, manualNetBase: number | undefined) => void;
}

const secondaryButton = 'min-h-11 rounded-lg border border-neutral-300 px-4 py-2 dark:border-neutral-600';
const checkboxList = 'flex flex-col divide-y divide-neutral-200 dark:divide-neutral-700 [&>label]:py-3';
const sectionHeading = 'mb-1 text-body font-semibold text-neutral-900 dark:text-neutral-100';
const hint = 'text-body-xs text-neutral-500 dark:text-neutral-400';

type FlagKey = Exclude<
  keyof HealthPlanNetBaseComposition,
  'rubricasCreditoInclusas' | 'outrasParcelas' | 'rubricasDescontoInclusas' | 'outrosAbatimentos'
>;

export const HealthPlanNetBaseCustomizer: React.FC<Props> = ({
  state,
  components,
  initialComposition,
  initialManualNetBase,
  capRate,
  calculationReady,
  planName,
  normativeProfile,
  styles,
  onCancel,
  onApply,
}) => {
  const fieldId = React.useId();
  const headingRef = useRef<HTMLHeadingElement>(null);
  const [composition, setComposition] = useState<HealthPlanNetBaseComposition>(
    () => initialComposition ? { ...initialComposition } : {},
  );
  const [manualNetBase, setManualNetBase] = useState<number | undefined>(initialManualNetBase);

  useLayoutEffect(() => {
    headingRef.current?.focus({ preventScroll: true });
    headingRef.current?.scrollIntoView({ block: 'nearest' });
  }, []);

  const labels = getRemunerationLabels(state.remunerationModel);
  const creditRubricas = useMemo(
    () => (state.rubricasExtras || []).filter((row) => row.tipo === 'C'),
    [state.rubricasExtras],
  );
  const debitRubricas = useMemo(
    () => (state.rubricasExtras || []).filter((row) => row.tipo === 'D'),
    [state.rubricasExtras],
  );

  const preview = useMemo(
    () => computeHealthPlanNetBase(components, composition, state.rubricasExtras),
    [components, composition, state.rubricasExtras],
  );
  const effectiveNet =
    typeof manualNetBase === 'number' && Number.isFinite(manualNetBase) && manualNetBase >= 0
      ? manualNetBase
      : preview.net;
  const previewCap = capRate === undefined ? undefined : Math.round((effectiveNet * capRate + Number.EPSILON) * 100) / 100;

  const setFlag = (key: FlagKey, value: boolean) => {
    setComposition((current) => ({ ...current, [key]: value }));
  };

  const checkboxRow = (
    key: string,
    label: string,
    value: number,
    checked: boolean,
    onChange: (checked: boolean) => void,
  ) => (
    <label key={key} className={styles.checkboxLabel}>
      <input
        type="checkbox"
        className={styles.checkbox}
        checked={checked}
        onChange={(event) => onChange(event.target.checked)}
      />
      <span className="flex min-w-0 flex-1 flex-wrap justify-between gap-x-3 gap-y-1 text-body-xs">
        <span className="min-w-0 flex-1 [overflow-wrap:anywhere]">{label}</span>
        <span className="ml-auto shrink-0 text-right font-mono font-semibold text-neutral-600 dark:text-neutral-400">
          {calculationReady ? formatCurrency(value) : '—'}
        </span>
      </span>
    </label>
  );

  const flagRow = (key: FlagKey, label: string, value: number) =>
    checkboxRow(key, label, value, isHealthPlanNetBaseFlagEnabled(composition, key), (checked) =>
      setFlag(key, checked),
    );

  const manualRows = (
    rows: typeof creditRubricas,
    field: 'rubricasCreditoInclusas' | 'rubricasDescontoInclusas',
    fallbackLabel: string,
  ) =>
    rows.map((rubrica, index) => {
      const label = rubrica.descricao.trim() || `${fallbackLabel} #${index + 1}`;
      const selected = Boolean(composition[field]?.[rubrica.id]);
      return checkboxRow(`rubrica-${field}-${rubrica.id}`, label, rubrica.valor || 0, selected, (checked) =>
        setComposition((current) => ({
          ...current,
          [field]: { ...(current[field] ?? {}), [rubrica.id]: checked },
        })),
      );
    });

  const creditItems: Array<[FlagKey, string, number, boolean]> = [
    ['incideVencimento', labels.base, components.vencimento, components.vencimento > 0 || !state.commissionProfile],
    ['incideGAJ', labels.gratification === 'GAJ' ? 'GAJ (Grat. Atividade Judiciária)' : labels.gratification, components.gaj, labels.hasGratification && (components.gaj > 0 || !state.commissionProfile)],
    ['incideFuncao', 'Função / Cargo em Comissão (FC/CC/CJ)', components.funcao, components.funcao > 0],
    ['incideOrigem', 'Remuneração de origem paga na folha', components.origem, components.origem > 0],
    ['incideAQTitulo', 'AQ Título', components.aqTitulo, components.aqTitulo > 0],
    ['incideAQTreino', 'AQ Treinamento', components.aqTreino, components.aqTreino > 0],
    ['incideGrat', 'Gratificação Específica (GAE/GAS/Perícia/Projeto)', components.gratEspecifica, components.gratEspecifica > 0],
    ['incideVPNI', 'VPNI (Quintos/Décimos/Incorporação)', components.vpni, components.vpni > 0],
    ['incideATS', 'ATS (Anuênios)', components.ats, components.ats > 0],
    ['incideAbono', 'Abono de Permanência', components.abono, components.abono > 0],
    ['incideHoraExtra', 'Horas Extras', components.horaExtra, components.horaExtra > 0],
    ['incideSubstituicao', 'Substituição de Função', components.substituicao, components.substituicao > 0],
    ['incideNoturno', 'Adicional Noturno', components.adicionalNoturno, components.adicionalNoturno > 0],
    ['incideOcupacional', 'Adicionais Ocupacionais', components.adicionalOcupacional, components.adicionalOcupacional > 0],
    ['incideGecc', 'GECC (tributação mensal)', components.gecc, components.gecc > 0],
    ['incide13', 'Gratificação Natalina (13º)', components.decimoTerceiro, components.decimoTerceiro > 0],
    ['incideFerias', 'Férias (1/3 constitucional)', components.ferias, components.ferias > 0],
  ];

  const deductionItems: Array<[FlagKey, string, number, boolean]> = [
    ['deduzirIRRF', 'Imposto de Renda (IRRF Mensal)', components.irrf, true],
    ['deduzirPrevidencia', 'Previdência Oficial (PSS / INSS Mensal)', components.previdencia, true],
    ['deduzirPensao', 'Pensão Alimentícia', components.pensao, components.pensao > 0],
    ['deduzirAbateTeto', 'Abate-Teto', components.abateTeto, components.abateTeto > 0],
    ['deduzirFunpresp', 'Previdência Complementar (Funpresp)', components.funpresp, components.funpresp > 0],
  ];

  const hasManualOverride =
    typeof manualNetBase === 'number' && Number.isFinite(manualNetBase) && manualNetBase >= 0;

  const displayPlanName = planName?.trim() || 'plano de saúde';
  const normalizedPlanName = displayPlanName.toLowerCase();
  const creditsHint =
    normativeProfile === 'stm'
      ? 'Selecione as parcelas incluídas na base líquida do titular (Ato Deliberativo CDPLAS/JMU nº 142/2026).'
      : normativeProfile === 'mpu' || normalizedPlanName.includes('plan-assiste')
        ? 'Selecione as parcelas incluídas na base líquida do titular (NC Plan-Assiste nº 34/2023, art. 8º, §§ 1º e 2º).'
        : 'Selecione as parcelas incluídas na base líquida do titular.';

  return (
    <section className="space-y-4" aria-labelledby={`${fieldId}-title`}>
      <h4
        ref={headingRef}
        tabIndex={-1}
        id={`${fieldId}-title`}
        className="text-h5 text-neutral-900 focus-visible:outline focus-visible:outline-2 dark:text-neutral-100"
      >
        {`Personalizar remuneração líquida para o ${displayPlanName}`}
      </h4>

      <div className="rounded-xl border border-neutral-200 bg-neutral-50/70 p-3.5 dark:border-neutral-800 dark:bg-neutral-900/50">
        <label htmlFor={`${fieldId}-manual-net`} className={styles.label}>
          Remuneração líquida informada manualmente (opcional, R$)
        </label>
        <input
          id={`${fieldId}-manual-net`}
          type="number"
          min={0}
          step="0.01"
          className={`${styles.input} max-w-xs`}
          value={manualNetBase ?? ''}
          placeholder="Calculada automaticamente abaixo"
          onChange={(event) => {
            const value = event.target.valueAsNumber;
            setManualNetBase(Number.isFinite(value) && value >= 0 ? value : undefined);
          }}
        />
        <p className="mt-1 text-body-xs text-neutral-600 dark:text-neutral-400">
          Deixe em branco para usar a composição automática pela folha. Preencha apenas se quiser sobrescrever a base (ex.: remuneração integral de órgão de origem).
        </p>
      </div>

      <fieldset className={`min-w-0 ${hasManualOverride ? 'opacity-60' : ''}`} disabled={hasManualOverride}>
        <legend className={sectionHeading}>Créditos</legend>
        <p className={hint}>
          {creditsHint}
        </p>
        <div className={checkboxList}>
          {creditItems.filter(([, , , show]) => show).map(([key, label, value]) => flagRow(key, label, value))}
          {manualRows(creditRubricas, 'rubricasCreditoInclusas', 'Crédito avulso')}
        </div>
        <div className="pt-3">
          <label htmlFor={`${fieldId}-outras-parcelas`} className={styles.label}>
            Outras parcelas / remuneração de origem ou destino (R$)
          </label>
          <input
            id={`${fieldId}-outras-parcelas`}
            type="number"
            min={0}
            step="0.01"
            className={`${styles.input} max-w-xs`}
            value={composition.outrasParcelas || ''}
            placeholder="0,00"
            onChange={(event) => {
              const amount = Math.max(0, parseFloat(event.target.value) || 0);
              setComposition((current) => ({ ...current, outrasParcelas: amount > 0 ? amount : undefined }));
            }}
          />
        </div>
      </fieldset>

      <fieldset className={`min-w-0 ${hasManualOverride ? 'opacity-60' : ''}`} disabled={hasManualOverride}>
        <legend className={sectionHeading}>Abatimentos</legend>
        <p className={hint}>
          Por norma, deduzem-se IRRF, contribuição previdenciária e pensão alimentícia. Marque outros descontos se aplicável.
        </p>
        <div className={checkboxList}>
          {deductionItems.filter(([, , , show]) => show).map(([key, label, value]) => flagRow(key, label, value))}
          {manualRows(debitRubricas, 'rubricasDescontoInclusas', 'Desconto avulso')}
        </div>
        <div className="pt-3">
          <label htmlFor={`${fieldId}-outros-abatimentos`} className={styles.label}>
            Outros abatimentos da base (R$)
          </label>
          <input
            id={`${fieldId}-outros-abatimentos`}
            type="number"
            min={0}
            step="0.01"
            className={`${styles.input} max-w-xs`}
            value={composition.outrosAbatimentos || ''}
            placeholder="0,00"
            onChange={(event) => {
              const amount = Math.max(0, parseFloat(event.target.value) || 0);
              setComposition((current) => ({ ...current, outrosAbatimentos: amount > 0 ? amount : undefined }));
            }}
          />
        </div>
      </fieldset>

      <dl className="space-y-1.5 rounded-xl border border-neutral-200 bg-neutral-50/70 p-3.5 text-body-xs dark:border-neutral-800 dark:bg-neutral-900/50">
        {!hasManualOverride && (
          <>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <dt className="text-neutral-600 dark:text-neutral-300">Créditos selecionados</dt>
              <dd className="font-mono font-semibold">{formatCurrency(preview.gross)}</dd>
            </div>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <dt className="text-neutral-600 dark:text-neutral-300">Abatimentos selecionados</dt>
              <dd className="font-mono font-semibold">{formatCurrency(preview.deductions)}</dd>
            </div>
          </>
        )}
        <div className="flex flex-wrap items-center justify-between gap-2 font-semibold">
          <dt>{hasManualOverride ? 'Remuneração líquida informada' : 'Remuneração líquida apurada'}</dt>
          <dd className="font-mono">{formatCurrency(effectiveNet)}</dd>
        </div>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <dt className="text-neutral-600 dark:text-neutral-300">
            Teto mensal da coparticipação {capRate === undefined ? '' : ` (${(capRate * 100).toLocaleString('pt-BR')}%)`}
          </dt>
          <dd className="font-mono font-semibold">{previewCap === undefined ? 'não cadastrado' : formatCurrency(previewCap)}</dd>
        </div>
      </dl>

      <div className="flex flex-wrap justify-between gap-2 border-t border-neutral-200 pt-4 dark:border-neutral-700">
        <button
          type="button"
          className={secondaryButton}
          onClick={() => {
            setComposition({});
            setManualNetBase(undefined);
          }}
        >
          Restaurar padrão
        </button>
        <div className="flex flex-wrap gap-2">
          <button type="button" className={secondaryButton} onClick={onCancel}>
            Cancelar
          </button>
          <button
            type="button"
            className="min-h-11 rounded-lg bg-neutral-800 px-4 py-2 font-semibold text-white dark:bg-neutral-200 dark:text-neutral-900"
            onClick={() => {
              const hasKeys = Object.keys(composition).some((k) => {
                const v = (composition as Record<string, unknown>)[k];
                if (typeof v === 'object' && v !== null) return Object.values(v).some(Boolean);
                return v !== undefined;
              });
              onApply(hasKeys ? composition : undefined, manualNetBase);
            }}
          >
            Aplicar ajustes
          </button>
        </div>
      </div>
    </section>
  );
};
