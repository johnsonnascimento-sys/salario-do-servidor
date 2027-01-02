import React, { useLayoutEffect, useMemo, useRef, useState } from 'react';
import type { CalculatorState } from '../../../types';
import type {
  ConsignableLoanEntry,
  ConsignableMarginComponents,
  ConsignableMarginComposition,
  ConsignableMarginConfig,
  FacultativeDiscountMode,
} from '../../../types/consignableMargin';
import { formatCurrency } from '../../../utils/calculations';
import { getRemunerationLabels } from '../../../utils/remunerationPresentation';
import {
  computeConsignableMarginSummary,
  type ConsignableCreditFlagKey,
  type ConsignableFacultativeKey,
  type ConsignableMandatoryFlagKey,
  getConsignableFacultativeMode,
  isConsignableCreditEnabled,
  isConsignableMandatoryEnabled,
  isUnclassifiedDebit,
} from '../../../services/agency/engine/modules/consignableMarginCalculations';
import { unlessInvalidEntry } from '../invalidEntry';
import { MoneyField } from '../NumericTextField';

interface Props {
  state: CalculatorState;
  components: ConsignableMarginComponents;
  loans: ConsignableLoanEntry[];
  config: ConsignableMarginConfig;
  customFacultativePercent?: number;
  initialComposition?: ConsignableMarginComposition;
  calculationReady: boolean;
  focusUnclassifiedDebit?: boolean;
  styles: any;
  onCancel: () => void;
  onApply: (composition: ConsignableMarginComposition | undefined) => void;
}

const secondaryButton = 'min-h-11 rounded-lg border border-neutral-300 px-4 py-2 text-body-xs font-semibold dark:border-neutral-600';
const checkboxList = 'flex flex-col divide-y divide-neutral-200 dark:divide-neutral-700 [&>label]:py-2.5';
const sectionHeading = 'mb-1 text-body font-semibold text-neutral-900 dark:text-neutral-100';
const hint = 'text-body-xs text-neutral-600 dark:text-neutral-400';

const formatPercent = (rate: number) =>
  `${(rate * 100).toLocaleString('pt-BR', { maximumFractionDigits: 2 })}%`;

export const ConsignableMarginCustomizer: React.FC<Props> = ({
  state,
  components,
  loans,
  config,
  customFacultativePercent,
  initialComposition,
  calculationReady,
  focusUnclassifiedDebit,
  styles,
  onCancel,
  onApply,
}) => {
  const fieldId = React.useId();
  const headingRef = useRef<HTMLHeadingElement>(null);
  const debitSelectRef = useRef<HTMLSelectElement>(null);
  const [composition, setComposition] = useState<ConsignableMarginComposition>(
    () => (initialComposition ? { ...initialComposition } : {}),
  );

  useLayoutEffect(() => {
    const target = debitSelectRef.current ?? headingRef.current;
    target?.focus({ preventScroll: true });
    target?.scrollIntoView({ block: 'nearest' });
  }, []);

  const labels = getRemunerationLabels(state.remunerationModel);
  const creditRubricas = useMemo(
    () => (state.rubricasExtras || []).filter(row => row.tipo === 'C'),
    [state.rubricasExtras],
  );
  const debitRubricas = useMemo(
    () => (state.rubricasExtras || []).filter(row => row.tipo === 'D'),
    [state.rubricasExtras],
  );

  const preview = useMemo(
    () =>
      computeConsignableMarginSummary(
        components,
        composition,
        state.rubricasExtras,
        loans,
        config,
        customFacultativePercent,
      ),
    [components, composition, state.rubricasExtras, loans, config, customFacultativePercent],
  );

  const facLabel = formatPercent(preview.facultativeRate);
  const globalLabel = formatPercent(preview.globalCapRate);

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
        onChange={event => onChange(event.target.checked)}
      />
      <span className="flex min-w-0 flex-1 flex-wrap justify-between gap-x-3 gap-y-1 text-body-xs">
        <span className="min-w-0 flex-1 [overflow-wrap:anywhere]">{label}</span>
        <span className="ml-auto shrink-0 text-right font-mono font-semibold text-neutral-600 dark:text-neutral-400">
          {calculationReady ? formatCurrency(value) : '—'}
        </span>
      </span>
    </label>
  );

  const setCreditFlag = (key: ConsignableCreditFlagKey, value: boolean) => {
    setComposition(current => ({ ...current, [key]: value }));
  };

  const setMandatoryFlag = (key: ConsignableMandatoryFlagKey, value: boolean) => {
    setComposition(current => ({ ...current, [key]: value }));
  };

  const setFacultativeMode = (key: ConsignableFacultativeKey, mode: FacultativeDiscountMode) => {
    setComposition(current => ({ ...current, [key]: mode }));
  };

  const toggleManualMandatory = (rubricaId: string, checked: boolean) => {
    setComposition(current => {
      const nextMandatory = { ...(current.rubricasDebitoObrigatorias ?? {}), [rubricaId]: checked };
      const nextFacultative = { ...(current.rubricasDebitoFacultativas ?? {}) };
      if (checked) delete nextFacultative[rubricaId];
      return {
        ...current,
        rubricasDebitoObrigatorias: nextMandatory,
        rubricasDebitoFacultativas: nextFacultative,
      };
    });
  };

  const setManualFacultativeMode = (rubricaId: string, mode: FacultativeDiscountMode) => {
    setComposition(current => ({
      ...current,
      rubricasDebitoFacultativas: {
        ...(current.rubricasDebitoFacultativas ?? {}),
        [rubricaId]: mode,
      },
    }));
  };

  const creditItems: Array<[ConsignableCreditFlagKey, string, number, boolean]> = [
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
    ['incideGecc', 'GECC', components.gecc, components.gecc > 0],
    ['incideGaacta', 'GAACTA', components.gaacta, components.gaacta > 0],
    ['incideLicenca', 'Licença Compensatória', components.licenca, components.licenca > 0],
    ['incide13', 'Gratificação Natalina (13º)', components.decimoTerceiro, components.decimoTerceiro > 0],
    ['incideFerias', 'Férias (1/3 constitucional)', components.ferias, components.ferias > 0],
    ['incideAuxAlimentacao', 'Auxílio-Alimentação', components.auxAlimentacao, components.auxAlimentacao > 0],
    ['incideAuxPreEscolar', 'Auxílio Pré-Escolar', components.auxPreEscolar, components.auxPreEscolar > 0],
    ['incideAuxTransporte', 'Auxílio-Transporte', components.auxTransporte, components.auxTransporte > 0],
    ['incideAuxNatalidade', 'Auxílio-Natalidade', components.auxNatalidade, components.auxNatalidade > 0],
    ['incideAuxMoradia', 'Auxílio-Moradia', components.auxMoradia, components.auxMoradia > 0],
    ['incideIndenizacaoTransporte', 'Indenização de Transporte', components.indenizacaoTransporte, components.indenizacaoTransporte > 0],
    ['incideDiarias', 'Diárias de Viagem', components.diarias, components.diarias > 0],
  ];

  const mandatoryItems: Array<[ConsignableMandatoryFlagKey, string, number, boolean]> = [
    ['obrigatorioIRRF', 'Imposto de Renda (IRRF Mensal)', components.irrf, true],
    ['obrigatorioPrevidencia', 'Previdência Oficial (PSS / INSS Mensal)', components.previdencia, true],
    ['obrigatorioPensao', state.pensaoTituloJudicial === undefined ? 'Pensão Alimentícia (decisão judicial não informada)' : 'Pensão Alimentícia judicial', components.pensao, state.pensaoTituloJudicial !== false && (components.pensao > 0 || Boolean(state.pensaoAlimenticiaAtiva))],
    ['obrigatorioAbateTeto', 'Abate-Teto', components.abateTeto, components.abateTeto > 0],
    ['obrigatorioFunpresp', 'Previdência Complementar — contribuição normal (Funpresp)', components.funpresp, components.funpresp > 0],
    ['obrigatorioCotaTransporte', 'Cota-parte do Auxílio-Transporte', components.cotaTransporte, components.cotaTransporte > 0],
  ];

  const facultativeItems: Array<[ConsignableFacultativeKey, string, number, boolean]> = [
    ['facultativoPlanoSaude', 'Plano de Saúde', components.planoSaude, components.planoSaude > 0 || Boolean(state.planoSaudeAtivo)],
    ['facultativoPensaoVoluntaria', 'Pensão Alimentícia voluntária (sem decisão judicial)', components.pensaoVoluntaria, components.pensaoVoluntaria > 0],
    ['facultativoFunprespVoluntaria', 'Previdência Complementar — parcela facultativa (Funpresp)', components.funprespVoluntaria, components.funprespVoluntaria > 0],
  ];

  const manualDebitsNotMandatory = debitRubricas.filter(
    row => !composition.rubricasDebitoObrigatorias?.[row.id],
  );

  const firstUnclassifiedDebitId = focusUnclassifiedDebit
    ? manualDebitsNotMandatory.find(row => row.valor > 0 && isUnclassifiedDebit(initialComposition, row.id))?.id
    : undefined;

  const modeSelectRow = (
    key: string,
    label: string,
    value: number,
    mode: FacultativeDiscountMode | undefined,
    onChange: (next: FacultativeDiscountMode) => void,
    focusTarget = false,
  ) => (
    <div key={key} className="flex flex-col gap-1.5 py-2.5 sm:flex-row sm:items-center sm:justify-between">
      <div className="min-w-0 flex-1 text-body-xs">
        <span className="font-medium text-neutral-800 dark:text-neutral-200 [overflow-wrap:anywhere]">{label}</span>
        <span className="ml-2 font-mono font-semibold text-neutral-600 dark:text-neutral-400">
          {calculationReady ? formatCurrency(value) : '—'}
        </span>
      </div>
      <select
        ref={focusTarget ? debitSelectRef : undefined}
        aria-label={`Como considerar ${label}`}
        className={`${styles.input} sm:w-52`}
        value={mode ?? ''}
        onChange={event => onChange(event.target.value as FacultativeDiscountMode)}
      >
        {mode === undefined && <option value="" disabled>Escolha como considerar</option>}
        <option value="none">Não considerar</option>
        <option value="global_only">Apenas nos {globalLabel}</option>
        <option value="both">Nos {facLabel} e nos {globalLabel}</option>
      </select>
    </div>
  );

  return (
    <section className="space-y-4" aria-labelledby={`${fieldId}-title`}>
      <h4
        ref={headingRef}
        tabIndex={-1}
        id={`${fieldId}-title`}
        className="text-h5 text-neutral-900 focus-visible:outline focus-visible:outline-2 dark:text-neutral-100"
      >
        Personalizar cálculo da margem consignável
      </h4>

      <fieldset className="min-w-0">
        <legend className={sectionHeading}>1. Créditos na base de incidência</legend>
        <p className={hint}>
          Marque as parcelas que compõem a base sobre a qual incidem os percentuais de {facLabel} e {globalLabel}.
        </p>
        <div className={checkboxList}>
          {creditItems
            .filter(([, , , show]) => show)
            .map(([key, label, value]) =>
              checkboxRow(key, label, value, isConsignableCreditEnabled(composition, key), checked =>
                setCreditFlag(key, checked),
              ),
            )}
          {creditRubricas.map((rubrica, index) => {
            const label = rubrica.descricao.trim() || `Crédito avulso #${index + 1}`;
            return checkboxRow(
              `cred-${rubrica.id}`,
              label,
              rubrica.valor || 0,
              Boolean(composition.rubricasCreditoInclusas?.[rubrica.id]),
              checked =>
                setComposition(current => ({
                  ...current,
                  rubricasCreditoInclusas: {
                    ...(current.rubricasCreditoInclusas ?? {}),
                    [rubrica.id]: checked,
                  },
                })),
            );
          })}
        </div>
        <div className="pt-2.5">
          <label htmlFor={`${fieldId}-outras-creditos`} className={styles.label}>
            Outras parcelas na base (R$)
          </label>
          <MoneyField
            id={`${fieldId}-outras-creditos`}
            className={`${styles.input} max-w-xs`}
            value={composition.outrasParcelasCredito || undefined}
            onValue={value =>
              setComposition(current => ({ ...current, outrasParcelasCredito: value || undefined }))
            }
          />
        </div>
      </fieldset>

      <fieldset className="min-w-0">
        <legend className={sectionHeading}>2. Descontos obrigatórios (entram apenas nos {globalLabel})</legend>
        <p className={hint}>
          Descontos compulsórios não consomem os {facLabel}, mas reduzem a folga da trava global de {globalLabel}.
        </p>
        <div className={checkboxList}>
          {mandatoryItems
            .filter(([, , , show]) => show)
            .map(([key, label, value]) =>
              checkboxRow(key, label, value, isConsignableMandatoryEnabled(composition, key), checked =>
                setMandatoryFlag(key, checked),
              ),
            )}
          {debitRubricas.map((rubrica, index) => {
            const label = rubrica.descricao.trim() || `Desconto avulso #${index + 1}`;
            return checkboxRow(
              `obrig-deb-${rubrica.id}`,
              label,
              rubrica.valor || 0,
              Boolean(composition.rubricasDebitoObrigatorias?.[rubrica.id]),
              checked => toggleManualMandatory(rubrica.id, checked),
            );
          })}
        </div>
        <div className="pt-2.5">
          <label htmlFor={`${fieldId}-outros-obrig`} className={styles.label}>
            Outros descontos obrigatórios (R$)
          </label>
          <MoneyField
            id={`${fieldId}-outros-obrig`}
            className={`${styles.input} max-w-xs`}
            value={composition.outrosDescontosObrigatorios || undefined}
            onValue={value =>
              setComposition(current => ({ ...current, outrosDescontosObrigatorios: value || undefined }))
            }
          />
        </div>
      </fieldset>

      <fieldset className="min-w-0">
        <legend className={sectionHeading}>3. Outros descontos facultativos</legend>
        <p className={hint}>
          Defina se cada desconto facultativo entra nos {facLabel} e nos {globalLabel}, apenas nos {globalLabel} (padrão desta estimativa para plano de saúde), ou fica fora da apuração. Desconto avulso sem escolha não entra na conta.
        </p>
        <div className="flex flex-col divide-y divide-neutral-200 dark:divide-neutral-700">
          {facultativeItems
            .filter(([, , , show]) => show)
            .map(([key, label, value]) =>
              modeSelectRow(
                key,
                label,
                value,
                getConsignableFacultativeMode(composition, key, config),
                mode => setFacultativeMode(key, mode),
              ),
            )}
          {manualDebitsNotMandatory.map((rubrica, index) => {
            const label = rubrica.descricao.trim() || `Desconto avulso #${index + 1}`;
            return modeSelectRow(
              `fac-deb-${rubrica.id}`,
              label,
              rubrica.valor || 0,
              composition.rubricasDebitoFacultativas?.[rubrica.id],
              mode => setManualFacultativeMode(rubrica.id, mode),
              rubrica.id === firstUnclassifiedDebitId,
            );
          })}
        </div>
        {debitRubricas.length > manualDebitsNotMandatory.length && (
          <p className="mt-1 text-body-xs text-neutral-500 dark:text-neutral-400">
            Descontos avulsos já marcados como obrigatórios acima ficam ocultos aqui para evitar dupla contagem.
          </p>
        )}
        <div className="pt-2.5">
          <label htmlFor={`${fieldId}-outros-fac`} className={styles.label}>
            Outros descontos facultativos nos {facLabel} (R$)
          </label>
          <MoneyField
            id={`${fieldId}-outros-fac`}
            className={`${styles.input} max-w-xs`}
            value={composition.outrosDescontosFacultativos || undefined}
            onValue={value =>
              setComposition(current => ({ ...current, outrosDescontosFacultativos: value || undefined }))
            }
          />
        </div>
      </fieldset>

      <dl className="space-y-1.5 rounded-xl border border-neutral-200 bg-neutral-50/70 p-3.5 text-body-xs dark:border-neutral-800 dark:bg-neutral-900/50">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <dt className="text-neutral-600 dark:text-neutral-300">Base de cálculo selecionada</dt>
          <dd className="font-mono font-semibold">{formatCurrency(preview.base)}</dd>
        </div>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <dt className="text-neutral-600 dark:text-neutral-300">Teto facultativo ({facLabel})</dt>
          <dd className="font-mono font-semibold">{formatCurrency(preview.facultativeLimit)}</dd>
        </div>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <dt className="text-neutral-600 dark:text-neutral-300">Parte para empréstimos e demais facultativos ({formatPercent(preview.loansSlice.rate)})</dt>
          <dd className="font-mono font-semibold">{formatCurrency(preview.loansSlice.limit)}</dd>
        </div>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <dt className="text-neutral-600 dark:text-neutral-300">Teto global ({globalLabel})</dt>
          <dd className="font-mono font-semibold">{formatCurrency(preview.globalLimit)}</dd>
        </div>
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-neutral-200 pt-1.5 dark:border-neutral-700">
          <dt className="font-semibold text-neutral-900 dark:text-neutral-100">Ainda cabe de parcela de empréstimo</dt>
          <dd
            className={`font-mono font-bold ${
              preview.effectiveAvailable < 0
                ? 'text-error-700 dark:text-error-400'
                : 'text-success-700 dark:text-success-400'
            }`}
          >
            {formatCurrency(preview.effectiveAvailable)}
          </dd>
        </div>
      </dl>

      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          className={secondaryButton}
          onClick={() => setComposition({})}
        >
          Restaurar padrão
        </button>
        <button type="button" className={secondaryButton} onClick={onCancel}>
          Cancelar
        </button>
        <button
          type="button"
          className="min-h-11 rounded-lg bg-brand-blue px-4 py-2 text-body-xs font-semibold text-white hover:bg-brand-blue/90"
          onClick={unlessInvalidEntry(() => onApply(Object.keys(composition).length > 0 ? composition : undefined))}
        >
          Aplicar
        </button>
      </div>
    </section>
  );
};
