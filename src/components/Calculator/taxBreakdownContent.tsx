import React from 'react';
import type { IrEaMemory } from '../../types/irEa';
import type { IncomeTaxCalculationMemory } from '../../types/incomeTax';
import type { PensionCalculationMemory, PssBracketBreakdownItem } from '../../types/pension';
import { formatCurrency } from '../../utils/calculations';

export const formatEffectiveRate = (rate: number): string =>
  `${(rate * 100).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}%`;

export const formatBracketRate = (rate: number): string =>
  `${(rate * 100).toLocaleString('pt-BR', { minimumFractionDigits: 0, maximumFractionDigits: 2 })}%`;

export const formatBracketLabel = (bracket: PssBracketBreakdownItem): string => {
  const rateLabel = formatBracketRate(bracket.rate);
  const parcelaLabel = formatCurrency(bracket.parcela);
  if (!Number.isFinite(bracket.max)) {
    return `Faixa acima de ${formatCurrency(bracket.min)}: ${parcelaLabel} × ${rateLabel}`;
  }
  const minLabel = bracket.min === 0 ? formatCurrency(0) : formatCurrency(bracket.min + 0.01);
  return `Faixa ${minLabel} até ${formatCurrency(bracket.max)}: ${parcelaLabel} × ${rateLabel}`;
};

export const RppsCalculationMemoryBlock: React.FC<{
  memory: PensionCalculationMemory;
  totalLabel: string;
  showBaseAndRate?: boolean;
}> = ({ memory, totalLabel, showBaseAndRate = false }) => {
  const isCapped = memory.baseRppsIntegral > memory.baseRpps;
  return (
    <div className="space-y-1.5 text-body-xs">
      {showBaseAndRate && (
        <dl className="space-y-1">
          <div className="flex flex-wrap justify-between gap-2 font-medium text-neutral-800 dark:text-neutral-200">
            <dt>Base de contribuição RPPS</dt>
            <dd className="whitespace-nowrap font-mono font-semibold tabular-nums">{formatCurrency(memory.baseRpps)}</dd>
          </div>
          {isCapped && (
            <p className="text-neutral-600 dark:text-neutral-400">
              Limitada ao teto do INSS ({formatCurrency(memory.teto)}).
            </p>
          )}
          {memory.baseRpps > 0 && memory.aliquotaEfetivaRpps !== undefined && (
            <div className="flex flex-wrap justify-between gap-2 text-neutral-600 dark:text-neutral-300">
              <dt>Alíquota efetiva</dt>
              <dd className="whitespace-nowrap font-mono font-semibold tabular-nums text-neutral-800 dark:text-neutral-100">
                {`${formatEffectiveRate(memory.aliquotaEfetivaRpps)} (efetiva)`}
              </dd>
            </div>
          )}
        </dl>
      )}
      {memory.faixasRpps && memory.faixasRpps.length > 0 && (
        <dl className="space-y-1">
          {memory.faixasRpps.map((bracket, index) => (
            <div
              key={`${bracket.min}-${bracket.max}-${index}`}
              className="flex flex-wrap justify-between gap-2 text-neutral-600 dark:text-neutral-300"
            >
              <dt>{formatBracketLabel(bracket)}</dt>
              <dd className="whitespace-nowrap font-mono font-semibold tabular-nums text-neutral-800 dark:text-neutral-100">
                {formatCurrency(bracket.valor)}
              </dd>
            </div>
          ))}
        </dl>
      )}
      <div className="flex flex-wrap justify-between gap-2 border-t border-neutral-200 pt-1.5 font-semibold text-neutral-900 dark:border-neutral-700 dark:text-white">
        <dt>{totalLabel}</dt>
        <dd className="whitespace-nowrap font-mono tabular-nums">{formatCurrency(memory.contribuicaoRpps ?? 0)}</dd>
      </div>
    </div>
  );
};

export const IncomeTaxCalculationMemoryBlock: React.FC<{
  memory: IncomeTaxCalculationMemory;
  totalLabel: string;
  showHeaderSummary?: boolean;
  pensionLabel?: string;
}> = ({ memory, totalLabel, showHeaderSummary = false, pensionLabel = 'Previdência oficial (PSS)' }) => {
  const rateLabel = formatBracketRate(memory.aliquotaFaixa);
  const hasSimplified = Boolean(memory.deducoes.descontoSimplificado);
  const deductionRows: Array<[string, number]> = hasSimplified
    ? [['(−) Desconto simplificado', memory.deducoes.total]]
    : ([
        [`(−) ${pensionLabel}`, memory.deducoes.pss ?? 0],
        ['(−) Previdência oficial (INSS)', memory.deducoes.inss ?? 0],
        ['(−) Previdência complementar (Funpresp)', memory.deducoes.funpresp ?? 0],
        ['(−) Dependentes (IR)', memory.deducoes.dependentes ?? 0],
        ['(−) Previdência retroativa', memory.deducoes.retroativos ?? 0],
        ['(−) Pensão alimentícia', memory.deducoes.pensaoAlimenticia ?? 0],
      ] as Array<[string, number]>).filter(([, value]) => value > 0);
  const tableLabel =
    memory.aliquotaFaixa === 0
      ? 'Imposto pela tabela (faixa isenta)'
      : `Imposto pela tabela: base × ${rateLabel} − ${formatCurrency(memory.parcelaDeduzir)}`;
  const reductionLabel =
    memory.redutorValor === 0 && memory.redutorLimiteSuperior
      ? `(−) Redutor Lei 15.270/2025 (rendimentos acima de ${formatCurrency(memory.redutorLimiteSuperior)}: sem redução)`
      : '(−) Redutor Lei 15.270/2025';

  return (
    <div className="space-y-1.5 text-body-xs">
      {showHeaderSummary && (
        <dl className="space-y-1">
          <div className="flex flex-wrap justify-between gap-2 text-neutral-600 dark:text-neutral-300">
            <dt>Alíquota da faixa</dt>
            <dd className="whitespace-nowrap font-mono font-semibold tabular-nums text-neutral-800 dark:text-neutral-100">
              {rateLabel}
            </dd>
          </div>
          {memory.rendimentosTributaveis > 0 && (
            <div className="flex flex-wrap justify-between gap-2 text-neutral-600 dark:text-neutral-300">
              <dt>Alíquota efetiva</dt>
              <dd className="whitespace-nowrap font-mono font-semibold tabular-nums text-neutral-800 dark:text-neutral-100">
                {`${formatEffectiveRate(memory.aliquotaEfetiva)} (efetiva)`}
              </dd>
            </div>
          )}
        </dl>
      )}
      <p className="text-neutral-600 dark:text-neutral-400">Fórmula: Base × alíquota da faixa − parcela a deduzir</p>
      <dl className="space-y-1">
        <div className="flex flex-wrap justify-between gap-2 font-medium text-neutral-800 dark:text-neutral-200">
          <dt>Rendimentos tributáveis</dt>
          <dd className="whitespace-nowrap font-mono font-semibold tabular-nums">
            {formatCurrency(memory.rendimentosTributaveis)}
          </dd>
        </div>
        {deductionRows.map(([label, value]) => (
          <div key={label} className="flex flex-wrap justify-between gap-2 text-neutral-600 dark:text-neutral-300">
            <dt>{label}</dt>
            <dd className="whitespace-nowrap font-mono font-semibold tabular-nums text-neutral-800 dark:text-neutral-100">
              {formatCurrency(value)}
            </dd>
          </div>
        ))}
        {memory.deducoes.deducoesLegais !== undefined && memory.deducoes.descontoSimplificadoValor !== undefined && (
          <p className="text-neutral-600 dark:text-neutral-400">
            Comparativo: legais {formatCurrency(memory.deducoes.deducoesLegais)} vs simplificado {formatCurrency(memory.deducoes.descontoSimplificadoValor)}
            {' '}({memory.deducoes.empateDeducoes ? 'empate, mantido método legal' : `venceu ${memory.deducoes.metodoAplicado === 'simplificado' ? 'simplificado' : 'legal'}`}).
          </p>
        )}
        <div className="flex flex-wrap justify-between gap-2 border-t border-neutral-200 pt-1 font-medium text-neutral-800 dark:border-neutral-700 dark:text-neutral-200">
          <dt>Base de cálculo</dt>
          <dd className="whitespace-nowrap font-mono font-semibold tabular-nums">{formatCurrency(memory.baseCalculo)}</dd>
        </div>
        <div className="flex flex-wrap justify-between gap-2 text-neutral-600 dark:text-neutral-300">
          <dt>{tableLabel}</dt>
          <dd className="whitespace-nowrap font-mono font-semibold tabular-nums text-neutral-800 dark:text-neutral-100">
            {formatCurrency(memory.impostoTabela)}
          </dd>
        </div>
        {memory.redutorAplicavel && (
          <div className="flex flex-wrap justify-between gap-2 text-neutral-600 dark:text-neutral-300">
            <dt>{reductionLabel}</dt>
            <dd className="whitespace-nowrap font-mono font-semibold tabular-nums text-neutral-800 dark:text-neutral-100">
              {formatCurrency(memory.redutorValor)}
            </dd>
          </div>
        )}
        {memory.dejemImpact && (
          <div className="mt-1.5 rounded-lg border border-brand-blue/20 bg-brand-blue/5 p-2 text-neutral-700 dark:border-brand-sky/25 dark:bg-brand-sky/10 dark:text-neutral-200">
            <p className="font-semibold text-brand-ink dark:text-white">
              Impacto incremental da DEJEM ({formatCurrency(memory.dejemImpact.dejemGross)})
            </p>
            {memory.dejemImpact.excecaoJudicial ? (
              <p className="mt-0.5">
                Exceção individual judicial marcada: sem IRRF adicional. Ganho líquido incremental: <strong>{formatCurrency(memory.dejemImpact.ganhoLiquidoIncremental)}</strong>.
              </p>
            ) : (
              <p className="mt-0.5">
                IRRF {formatCurrency(memory.dejemImpact.irrfSemDejem)} → {formatCurrency(memory.dejemImpact.irrfComDejem)} (+{formatCurrency(memory.dejemImpact.acrescimoIrrf)} já integrado ao IRRF mensal, sem segundo desconto).
                {' '}Redutor: {formatCurrency(memory.dejemImpact.redutorSemDejem)} → {formatCurrency(memory.dejemImpact.redutorComDejem)}.
                {' '}Ganho líquido incremental: <strong>{formatCurrency(memory.dejemImpact.ganhoLiquidoIncremental)}</strong>.
              </p>
            )}
          </div>
        )}
      </dl>
      <div className="flex flex-wrap justify-between gap-2 border-t border-neutral-200 pt-1.5 font-semibold text-neutral-900 dark:border-neutral-700 dark:text-white">
        <dt>{totalLabel}</dt>
        <dd className="whitespace-nowrap font-mono tabular-nums">{formatCurrency(memory.impostoRetido)}</dd>
      </div>
    </div>
  );
};

export const IrEaCalculationMemoryBlock: React.FC<{ memory: IrEaMemory }> = ({ memory }) => {
  const rate = memory.aliquotaFaixa ?? 0;
  const rateLabel = formatBracketRate(rate);
  const effectiveRate = memory.aliquotaEfetiva ?? (memory.baseBruta > 0 ? memory.imposto / memory.baseBruta : 0);
  const tableLabel =
    rate === 0
      ? 'Imposto pela tabela RRA (faixa isenta)'
      : `Imposto pela tabela RRA: base × ${rateLabel} − ${formatCurrency(memory.parcelaDeduzir ?? 0)}`;
  const reductionLabel =
    memory.reducao === 0 && memory.redutorLimiteSuperior
      ? `(−) Redutor Lei 15.270/2025 (rendimentos acima de ${formatCurrency(memory.redutorLimiteSuperior)}: sem redução)`
      : '(−) Redutor Lei 15.270/2025';

  return (
    <div className="space-y-1.5 text-body-xs">
      <dl className="space-y-1">
        {memory.competencias.length > 0 && (
          <div className="flex flex-wrap justify-between gap-2 text-neutral-600 dark:text-neutral-300">
            <dt>Competências (RRA)</dt>
            <dd className="font-mono font-semibold tabular-nums text-neutral-800 dark:text-neutral-100">
              {memory.competencias.join(', ')}
            </dd>
          </div>
        )}
        <div className="flex flex-wrap justify-between gap-2 text-neutral-600 dark:text-neutral-300">
          <dt>Número de meses (NM)</dt>
          <dd className="whitespace-nowrap font-mono font-semibold tabular-nums text-neutral-800 dark:text-neutral-100">
            {memory.meses}
          </dd>
        </div>
        {memory.mesPagamento && (
          <div className="flex flex-wrap justify-between gap-2 text-neutral-600 dark:text-neutral-300">
            <dt>Mês de pagamento</dt>
            <dd className="whitespace-nowrap font-mono font-semibold tabular-nums text-neutral-800 dark:text-neutral-100">
              {memory.mesPagamento}
            </dd>
          </div>
        )}
        {memory.aliquotaFaixa !== undefined && (
          <div className="flex flex-wrap justify-between gap-2 text-neutral-600 dark:text-neutral-300">
            <dt>Alíquota da faixa</dt>
            <dd className="whitespace-nowrap font-mono font-semibold tabular-nums text-neutral-800 dark:text-neutral-100">
              {rateLabel}
            </dd>
          </div>
        )}
        {memory.baseBruta > 0 && (
          <div className="flex flex-wrap justify-between gap-2 text-neutral-600 dark:text-neutral-300">
            <dt>Alíquota efetiva</dt>
            <dd className="whitespace-nowrap font-mono font-semibold tabular-nums text-neutral-800 dark:text-neutral-100">
              {`${formatEffectiveRate(effectiveRate)} (efetiva)`}
            </dd>
          </div>
        )}
      </dl>
      <p className="text-neutral-600 dark:text-neutral-400">
        Fórmula RRA: Base × alíquota da faixa − (parcela a deduzir × NM)
      </p>
      <dl className="space-y-1">
        <div className="flex flex-wrap justify-between gap-2 font-medium text-neutral-800 dark:text-neutral-200">
          <dt>Rendimentos tributáveis EA</dt>
          <dd className="whitespace-nowrap font-mono font-semibold tabular-nums">
            {formatCurrency(memory.baseBruta)}
          </dd>
        </div>
        {memory.deducoes > 0 && (
          <div className="flex flex-wrap justify-between gap-2 text-neutral-600 dark:text-neutral-300">
            <dt>(−) Deduções da base RRA</dt>
            <dd className="whitespace-nowrap font-mono font-semibold tabular-nums text-neutral-800 dark:text-neutral-100">
              {formatCurrency(memory.deducoes)}
            </dd>
          </div>
        )}
        {(memory.dependentesValor ?? 0) > 0 && (
          <div className="flex flex-wrap justify-between gap-2 pl-3 text-neutral-500 dark:text-neutral-400">
            <dt>Dependentes deduzidos ({memory.dependentesDeduzidos ?? 0})</dt>
            <dd className="whitespace-nowrap font-mono tabular-nums">{formatCurrency(memory.dependentesValor ?? 0)}</dd>
          </div>
        )}
        <div className="flex flex-wrap justify-between gap-2 border-t border-neutral-200 pt-1 font-medium text-neutral-800 dark:border-neutral-700 dark:text-neutral-200">
          <dt>Base de cálculo RRA</dt>
          <dd className="whitespace-nowrap font-mono font-semibold tabular-nums">
            {formatCurrency(memory.baseCalculo)}
          </dd>
        </div>
        <div className="flex flex-wrap justify-between gap-2 text-neutral-600 dark:text-neutral-300">
          <dt>{tableLabel}</dt>
          <dd className="whitespace-nowrap font-mono font-semibold tabular-nums text-neutral-800 dark:text-neutral-100">
            {formatCurrency(memory.impostoAntesReducao)}
          </dd>
        </div>
        {memory.redutorAplicavel && (
          <div className="flex flex-wrap justify-between gap-2 text-neutral-600 dark:text-neutral-300">
            <dt>{reductionLabel}</dt>
            <dd className="whitespace-nowrap font-mono font-semibold tabular-nums text-neutral-800 dark:text-neutral-100">
              {formatCurrency(memory.reducao)}
            </dd>
          </div>
        )}
      </dl>
      <div className="flex flex-wrap justify-between gap-2 border-t border-neutral-200 pt-1.5 font-semibold text-neutral-900 dark:border-neutral-700 dark:text-white">
        <dt>Imposto retido (EA / RRA)</dt>
        <dd className="whitespace-nowrap font-mono tabular-nums">{formatCurrency(memory.imposto)}</dd>
      </div>
    </div>
  );
};

export const MilitaryContributionMemoryBlock: React.FC<{
  base: number;
  rate: number;
  amount: number;
  totalLabel: string;
  advanceAmount?: number;
  totalContribution?: number;
  source?: string;
}> = ({ base, rate, amount, totalLabel, advanceAmount, totalContribution, source }) => (
  <div className="space-y-1.5 text-body-xs">
    <dl className="space-y-1">
      <div className="flex flex-wrap justify-between gap-2 font-medium text-neutral-800 dark:text-neutral-200">
        <dt>Base de cálculo</dt>
        <dd className="whitespace-nowrap font-mono font-semibold tabular-nums">{formatCurrency(base)}</dd>
      </div>
      <div className="flex flex-wrap justify-between gap-2 text-neutral-600 dark:text-neutral-300">
        <dt>Alíquota</dt>
        <dd className="whitespace-nowrap font-mono font-semibold tabular-nums text-neutral-800 dark:text-neutral-100">
          {formatBracketRate(rate)}
        </dd>
      </div>
      {totalContribution !== undefined && advanceAmount !== undefined && (
        <>
          <div className="flex flex-wrap justify-between gap-2 text-neutral-600 dark:text-neutral-300">
            <dt>Total sobre o 13º</dt>
            <dd className="whitespace-nowrap font-mono font-semibold tabular-nums text-neutral-800 dark:text-neutral-100">
              {formatCurrency(totalContribution)}
            </dd>
          </div>
          <div className="flex flex-wrap justify-between gap-2 text-neutral-600 dark:text-neutral-300">
            <dt>(−) Descontado na 1ª parte</dt>
            <dd className="whitespace-nowrap font-mono font-semibold tabular-nums text-neutral-800 dark:text-neutral-100">
              {formatCurrency(advanceAmount)}
            </dd>
          </div>
        </>
      )}
    </dl>
    <div className="flex flex-wrap justify-between gap-2 border-t border-neutral-200 pt-1.5 font-semibold text-neutral-900 dark:border-neutral-700 dark:text-white">
      <dt>{totalLabel}</dt>
      <dd className="whitespace-nowrap font-mono tabular-nums">{formatCurrency(amount)}</dd>
    </div>
    {source && (
      <p className="pt-0.5">
        <a className="underline text-secondary-700 dark:text-secondary-400" href={source} target="_blank" rel="noreferrer">
          Consultar a norma
        </a>
      </p>
    )}
  </div>
);
