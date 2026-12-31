import React, { useEffect, useRef, useState } from 'react';
import { formatBRL } from '../Content/formatters';
import type { CompareResultColumn } from './CompareResultTable';

const HEADING_ID = 'compare-difference';

/** "R$ 10,00 a mais", "mesmo líquido" ou nada, quando falta um dos líquidos. */
function monthlyDifference(column: CompareResultColumn, reference: CompareResultColumn) {
  const value = column.figures?.liquido;
  const base = reference.figures?.liquido;
  if (typeof value !== 'number' || typeof base !== 'number') return undefined;
  const difference = Math.round((value - base) * 100) / 100;
  if (difference === 0) return 'Mesmo líquido';
  return `${formatBRL(Math.abs(difference))} a ${difference > 0 ? 'mais' : 'menos'}`;
}

const hasMissingItem = (column: CompareResultColumn) => Object.values(column.figures ?? {}).includes(null);

/** Altura do cabeçalho do site, que fica preso no alto: o que também prende começa abaixo dele. */
export function useSiteHeaderHeight() {
  const [height, setHeight] = useState(0);
  useEffect(() => {
    const header = document.querySelector('header');
    if (!header) return;
    const measure = () => setHeight(header.getBoundingClientRect().height);
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(header);
    return () => observer.disconnect();
  }, []);
  return height;
}

/** Líquido de cada opção e a diferença mensal para a primeira, antes do detalhamento. */
export const CompareHighlight = React.forwardRef<HTMLElement, { columns: CompareResultColumn[]; top: number }>(
  ({ columns, top }, ref) => (
    <section
      ref={ref}
      tabIndex={-1}
      aria-labelledby={HEADING_ID}
      style={{ scrollMarginTop: top + 8 }}
      className="overflow-hidden rounded-2xl border border-white/10 bg-brand-ink text-white shadow-card dark:border-neutral-700 dark:bg-neutral-900"
    >
      <div aria-hidden="true" className="h-1 w-full brand-gradient" />
      <div className="p-4 sm:p-6">
      <h2 id={HEADING_ID} className="text-h3 font-extrabold">Diferença mensal no líquido</h2>
      <ul className={`mt-4 grid gap-3 ${columns.length > 2 ? 'sm:grid-cols-3' : 'sm:grid-cols-2'}`}>
        {columns.map((column, index) => {
          const liquid = column.figures?.liquido;
          const difference = index > 0 ? monthlyDifference(column, columns[0]) : undefined;
          return (
            <li key={column.id} className="min-w-0 rounded-xl border border-white/10 bg-white/5 p-4 dark:bg-neutral-800/80">
              <span className="block text-body-sm font-extrabold text-brand-sky">{column.title}: {column.orgName}</span>
              <span className="block text-caption text-neutral-300">{column.subtitle}</span>
              {difference && (
                <p className="mt-2">
                  <strong className={`block font-mono text-h2 font-extrabold tabular-nums ${difference.endsWith('mais') ? 'text-brand-green' : difference.endsWith('menos') ? 'text-error-300' : 'text-white'}`}>{difference}</strong>
                  <span className="block text-body-sm">por mês que a {columns[0].title}</span>
                </p>
              )}
              {typeof liquid === 'number' && (
                <p className="mt-2 text-body-sm text-neutral-200">
                  Líquido estimado <span className="font-bold tabular-nums">{formatBRL(liquid)}</span>
                  {column.regime && <span className="block text-caption text-neutral-300">{column.regime}</span>}
                </p>
              )}
              {index > 0 && !difference && typeof liquid === 'number' && (
                <p className="mt-1 text-caption text-neutral-300">Sem diferença: falta o líquido da {columns[0].title}.</p>
              )}
              {hasMissingItem(column) && (
                <p className="mt-1 text-caption font-semibold text-warning-300">Há parcela não informada, fora deste líquido.</p>
              )}
              {column.message && (
                <p role="status" className="mt-1 text-caption font-semibold text-warning-300">{column.message}</p>
              )}
            </li>
          );
        })}
      </ul>
      </div>
    </section>
  )
);
CompareHighlight.displayName = 'CompareHighlight';

/**
 * Atalho preso ao pé da tela enquanto o quadro da diferença está fora dela.
 * É `sticky` no fim do comparador: não cobre o rodapé do site nem precisa de espaço reservado.
 */
export function CompareResultBar({ columns, target, top }: {
  columns: CompareResultColumn[];
  target: React.RefObject<HTMLElement>;
  top: number;
}) {
  const [hidden, setHidden] = useState(true);
  const bar = useRef<HTMLDivElement>(null);
  const difference = columns.length === 2 ? monthlyDifference(columns[1], columns[0]) : undefined;

  useEffect(() => {
    if (!target.current) return;
    const observer = new IntersectionObserver(
      ([entry]) => setHidden(entry.isIntersecting),
      { rootMargin: `-${Math.round(top)}px 0px 0px 0px` }
    );
    observer.observe(target.current);
    return () => observer.disconnect();
  }, [target, top]);

  // O campo que recebe o foco pelo teclado não pode parar atrás da barra.
  useEffect(() => {
    const root = document.documentElement;
    root.style.scrollPaddingBottom = `${(bar.current?.offsetHeight ?? 0) + 8}px`;
    return () => { root.style.scrollPaddingBottom = ''; };
  }, [difference]);

  const show = () => {
    target.current?.focus({ preventScroll: true });
    target.current?.scrollIntoView({ block: 'start' });
  };

  return (
    <div ref={bar} className={`sticky bottom-0 z-30 -mx-4 bg-brand-ink px-4 py-2 text-white shadow-2xl sm:mx-0 sm:rounded-t-2xl dark:bg-neutral-800 ${hidden ? 'invisible' : ''}`}>
      <div className="flex items-center justify-between gap-3">
        <p className="min-w-0 text-body-sm">
          {difference ? (
            <>
              <strong className="block text-body-lg tabular-nums">{difference}</strong>
              <span className="block text-caption text-neutral-300">{columns[1].title} x {columns[0].title}, por mês</span>
              <span className="block text-caption text-neutral-300">{columns[1].regime?.replace(/^Regime: /, '')}</span>
            </>
          ) : 'Diferença mensal'}
        </p>
        <button type="button" onClick={show} className="min-h-11 shrink-0 rounded-full bg-white px-4 text-body-sm font-bold text-brand-ink">
          Ver resultado
        </button>
      </div>
    </div>
  );
}
