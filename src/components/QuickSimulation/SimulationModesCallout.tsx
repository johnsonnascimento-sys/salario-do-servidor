import { useEffect, useLayoutEffect, useRef, useState, type MouseEventHandler } from 'react';
import { ArrowRight, HelpCircle } from 'lucide-react';
import { Link } from 'react-router-dom';
import { SIMULATION_MODES } from './simulationModesText';

// Fechado vale enquanto a página estiver aberta; nada é gravado no navegador.
let dismissed = false;

/** Balão ligado ao seletor “Rápida / Avançada”, com a diferença entre os dois modos. */
export function SimulationModesCallout({ current, to, state, onSwitchMode }: {
  current: 'quick' | 'advanced';
  to: string;
  state?: unknown;
  onSwitchMode?: MouseEventHandler<HTMLAnchorElement>;
}) {
  const [open, setOpen] = useState(!dismissed);
  const balloonRef = useRef<HTMLDivElement>(null);
  const [arrow, setArrow] = useState<number>();

  const point = () => {
    const balloon = balloonRef.current?.getBoundingClientRect();
    const selector = document.querySelector('nav[aria-label="Modo de simulação"]')?.getBoundingClientRect();
    if (!balloon || !selector) return;
    setArrow(Math.round(Math.min(balloon.width - 24, Math.max(24, selector.left + selector.width / 2 - balloon.left))));
  };

  // Sem lista de dependências: o nome do órgão muda a posição do seletor no cabeçalho.
  useLayoutEffect(point);

  useEffect(() => {
    if (!open) return;
    let active = true;
    const update = () => { if (active) point(); };
    window.addEventListener('resize', update);
    void document.fonts?.ready.then(update);
    return () => { active = false; window.removeEventListener('resize', update); };
  }, [open]);

  if (!open) {
    return (
      <button type="button" onClick={() => { dismissed = false; setOpen(true); }}
        className="mb-4 inline-flex min-h-11 items-center gap-2 rounded-lg text-left text-body-sm font-semibold text-brand-blue underline underline-offset-4 transition-colors hover:text-brand-blue-dark focus-visible:outline focus-visible:outline-2 focus-visible:outline-brand-blue dark:text-brand-sky dark:hover:text-white dark:focus-visible:outline-brand-sky">
        <HelpCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
        Qual a diferença entre a Simulação Rápida e a Avançada?
      </button>
    );
  }

  return (
    <div ref={balloonRef} role="note" aria-label="Duas formas de abrir a calculadora" data-modes-callout
      className="relative mb-5 rounded-2xl border-2 border-brand-blue bg-white p-4 dark:border-brand-sky dark:bg-neutral-800">
      {arrow !== undefined && (
        <span aria-hidden="true" style={{ left: arrow }}
          className="absolute -top-2 h-3.5 w-3.5 -translate-x-1/2 rotate-45 border-l-2 border-t-2 border-brand-blue bg-white dark:border-brand-sky dark:bg-neutral-800" />
      )}
      <p className="text-body-lg font-bold text-brand-ink dark:text-white">Há duas formas de abrir a calculadora</p>
      <dl className="mt-2 grid gap-3 sm:grid-cols-2">
        {SIMULATION_MODES.map(mode => (
          <div key={mode.id} className="rounded-xl bg-neutral-100 p-3 dark:bg-neutral-900">
            <dt className="text-body font-bold text-brand-ink dark:text-white">
              {mode.title}{mode.id === current && ' (você está aqui)'}
            </dt>
            <dd className="mt-1 text-body-sm text-neutral-700 dark:text-neutral-300">
              <strong>{mode.summary}</strong> {mode.details}
            </dd>
          </div>
        ))}
      </dl>
      <div className="mt-3 flex flex-wrap items-center gap-3">
        <button type="button" onClick={() => { dismissed = true; setOpen(false); }}
          className="inline-flex min-h-11 items-center justify-center rounded-xl bg-brand-blue px-5 text-body-sm font-bold text-white hover:bg-brand-blue-dark">
          Entendi
        </button>
        <Link to={to} state={state} onClick={onSwitchMode}
          className="inline-flex min-h-11 items-center gap-1.5 rounded-lg text-body-sm font-semibold text-brand-blue underline underline-offset-4 transition-colors hover:text-brand-blue-dark focus-visible:outline focus-visible:outline-2 focus-visible:outline-brand-blue dark:text-brand-sky dark:hover:text-white dark:focus-visible:outline-brand-sky">
          {current === 'quick' ? 'Ir para a Avançada' : 'Ir para a Rápida'} <ArrowRight className="h-4 w-4 shrink-0" aria-hidden="true" />
        </Link>
      </div>
    </div>
  );
}
