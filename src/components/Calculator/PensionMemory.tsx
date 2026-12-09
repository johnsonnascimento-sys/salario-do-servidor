import React from 'react';
import { ChevronDown } from 'lucide-react';
import type { RemunerationModelMemory } from '../../types/remunerationModel';
import { remunerationComponentLabel } from '../../utils/remunerationPresentation';
import type { PensionMemory as PensionMemoryData, PensionCalculationMemory } from '../../types/pension';

const money = (value: number) => value.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
const percent = (value: number) => `${(value * 100).toLocaleString('pt-BR', { maximumFractionDigits: 6 })}%`;
const componentLabels: Record<string, string> = {
  vencimento: 'Vencimento',
  gaj: 'GAJ',
  aqTitulo: 'AQ de titulação',
  vantagens: 'Vantagens pessoais',
  rubricas: 'Rubricas manuais com incidência',
  fc: 'FC/CJ',
  gratificacao: 'Gratificação específica (GAS/GAE)',
  aqTreino: 'AQ de treinamento',
};
const participationLabels = {
  nao: 'Não participa',
  patrocinado: 'Patrocinada',
  vinculado: 'Vinculada, sem patrocínio',
};

const Calculation: React.FC<{ memory: PensionCalculationMemory; model?: RemunerationModelMemory }> = ({
  memory,
  model,
}) => {
  const lines: Array<[string, string]> = [
    ['Base RPPS antes do teto', money(memory.baseRppsIntegral)],
    ['Teto RGPS da competência', money(memory.teto)],
    ['Base efetiva RPPS', money(memory.baseRpps)],
    ['Base própria Funpresp antes do teto', money(memory.baseComplementarIntegral)],
    ['Base efetiva Funpresp', money(memory.baseComplementar)],
    ['Alíquota normal', percent(memory.aliquotaNormal)],
    ['Contribuição normal do participante', money(memory.normal)],
    ['Alíquota facultativa', percent(memory.aliquotaFacultativa)],
    ['Facultativa regular total (inclui pagamentos externos)', money(memory.facultativa)],
    ['Deste total: facultativa externa (informativa)', money(memory.facultativaExterna)],
    ['Aporte em folha', money(memory.aporteFolha)],
    ['Aporte externo', money(memory.aporteExterno)],
    ['Contrapartida patronal (informativa)', money(memory.patrocinador)],
    ['Desconto Funpresp na folha', money(memory.descontoFolha)],
    ['Funpresp deduzida da base de IR da folha', money(memory.dedutivelIRFolha)],
    ['Parcela sujeita ao limite anual de dedução', money(memory.deducaoSujeitaLimiteAnual)],
  ];

  return (
    <section className="mt-4 border-t border-neutral-200 pt-3.5 first:mt-0 first:border-0 first:pt-0 dark:border-neutral-700/60">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h4 className="text-overline text-neutral-700 dark:text-neutral-300">
          {memory.tipo === '13' ? '13º salário' : 'Folha mensal'} — {memory.competencia}
        </h4>
        <span className="rounded-md border border-neutral-200 bg-white px-2 py-0.5 text-body-xs font-medium text-neutral-700 dark:border-neutral-700 dark:bg-neutral-900 dark:text-neutral-200">
          Participação: <strong className="font-semibold">{participationLabels[memory.participacao]}</strong>
        </span>
      </div>

      {memory.avisos?.map((warning, index) => (
        <p
          key={index}
          role="status"
          className="mt-2.5 rounded-lg border border-warning-300 bg-warning-50 p-2.5 text-body-xs text-warning-900 dark:border-warning-700/60 dark:bg-warning-900/25 dark:text-warning-200"
        >
          {warning}
        </p>
      ))}

      <dl className="mt-2.5 divide-y divide-neutral-200/60 text-body-xs dark:divide-neutral-700/50">
        {lines.map(([label, value]) => (
          <div key={label} className="flex flex-wrap items-baseline justify-between gap-2 py-1.5">
            <dt className="text-neutral-600 dark:text-neutral-400">{label}</dt>
            <dd className="font-mono font-medium tabular-nums text-neutral-900 dark:text-neutral-100">
              {value}
            </dd>
          </div>
        ))}
      </dl>

      {memory.participacao === 'patrocinado' && (
        <details className="group/base mt-3 overflow-hidden rounded-lg border border-neutral-200 bg-white text-body-xs dark:border-neutral-700 dark:bg-neutral-900/70">
          <summary className="flex cursor-pointer list-none items-center justify-between gap-2 bg-transparent px-3 py-2.5 font-semibold text-neutral-700 transition-colors hover:bg-neutral-50 dark:bg-transparent dark:text-neutral-200 dark:hover:bg-neutral-800/60 select-none">
            <span>Rubricas da base própria da Funpresp</span>
            <ChevronDown
              size={15}
              aria-hidden="true"
              className="shrink-0 text-neutral-500 transition-transform duration-200 group-open/base:rotate-180 dark:text-neutral-400"
            />
          </summary>
          <div className="border-t border-neutral-200 px-3 py-2.5 dark:border-neutral-700">
            <dl className="divide-y divide-neutral-100 dark:divide-neutral-800">
              {Object.entries(memory.componentes).flatMap(([key, value]) => {
                const label = remunerationComponentLabel(key, model);
                return label === undefined
                  ? []
                  : [
                      <div key={key} className="flex flex-wrap items-baseline justify-between gap-2 py-1.5">
                        <dt className="text-neutral-600 dark:text-neutral-400">
                          {componentLabels[label] ?? label}
                          {value === 0 ? ' (sem valor incluído)' : ''}
                        </dt>
                        <dd className="font-mono font-medium tabular-nums text-neutral-900 dark:text-neutral-100">
                          {money(Number(value))}
                        </dd>
                      </div>,
                    ];
              })}
            </dl>
            <p className="mt-2.5 text-body-xs text-neutral-500 dark:text-neutral-400">
              Parcelas opcionais sem inclusão ficam fora desta base. Confira as escolhas no formulário; uma parcela com
              valor zero também pode não ter sido recebida.
            </p>
          </div>
        </details>
      )}
    </section>
  );
};

export const PensionMemory: React.FC<{ memory: PensionMemoryData; model?: RemunerationModelMemory }> = ({
  memory,
  model,
}) => (
  <details className="group overflow-hidden rounded-xl border border-neutral-200 bg-neutral-50/70 dark:border-neutral-700 dark:bg-neutral-800/50">
    <summary className="flex cursor-pointer list-none items-center justify-between gap-3 bg-transparent px-4 py-3 text-body-xs font-semibold text-neutral-800 transition-colors hover:bg-neutral-100/70 dark:bg-transparent dark:text-neutral-100 dark:hover:bg-neutral-800 select-none">
      <span>Memória previdenciária: bases, opções e descontos</span>
      <ChevronDown
        size={16}
        aria-hidden="true"
        className="shrink-0 text-neutral-500 transition-transform duration-200 group-open:rotate-180 dark:text-neutral-400"
      />
    </summary>
    <div className="space-y-3 border-t border-neutral-200 px-4 py-3.5 dark:border-neutral-700">
      <p className="text-body-xs text-neutral-600 dark:text-neutral-400">
        Apuração mensal e do 13º separadas. Contrapartida patronal e pagamentos externos são informativos e não reduzem
        o líquido desta folha.
      </p>
      <Calculation memory={memory.mensal} model={model} />
      {memory.thirteenth && <Calculation memory={memory.thirteenth} model={model} />}
      {memory.retroativos.length > 0 && (
        <section className="mt-4 border-t border-neutral-200 pt-3.5 text-body-xs dark:border-neutral-700/60">
          <h4 className="text-overline text-neutral-700 dark:text-neutral-300">Retroativos por competência</h4>
          <div className="mt-2 space-y-2.5">
            {memory.retroativos.map((entry) => (
              <div
                key={entry.id}
                className="space-y-1 rounded-lg border border-neutral-200 bg-white p-3 dark:border-neutral-700 dark:bg-neutral-900/70"
              >
                <p className="font-semibold text-neutral-800 dark:text-neutral-100">
                  {entry.competencia} — {entry.tipo === '13' ? '13º salário' : 'Mensal'} —{' '}
                  {entry.modo === 'manual' ? 'Ajuste informado' : 'Recalculado por competência'}
                </p>
                <p className="font-mono font-medium tabular-nums text-neutral-700 dark:text-neutral-300">
                  RPPS: {money(entry.rpps)} · Funpresp: {money(entry.complementar)}
                </p>
                {entry.entrada?.vinculos && (
                  <p className="text-neutral-600 dark:text-neutral-400">
                    Rubricas vinculadas: {entry.entrada.vinculos.length}
                  </p>
                )}
                {entry.fonteHistorica && (
                  <p className="text-neutral-600 dark:text-neutral-400">Fonte histórica: {entry.fonteHistorica}</p>
                )}
                <p className="text-neutral-600 dark:text-neutral-400">
                  Dedução de IR:{' '}
                  {entry.destinoIR === 'mensal'
                    ? 'Folha mensal'
                    : entry.destinoIR === '13'
                      ? '13º salário'
                      : 'Exercícios anteriores (EA)'}
                </p>
                {entry.justificativa && (
                  <p className="italic text-neutral-600 dark:text-neutral-400">{entry.justificativa}</p>
                )}
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  </details>
);
