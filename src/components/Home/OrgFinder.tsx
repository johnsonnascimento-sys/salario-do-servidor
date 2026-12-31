import React, { useId, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Search } from 'lucide-react';
import { searchWorkplaces, workplaceLevelText, workplaceSearchNotice, type Workplace, type WorkplaceMatch } from '../../services/config/workplaceDirectory';

interface OrgFinderProps {
  workplaces: Workplace[];
  /** Botão com a busca vazia: leva à lista completa. */
  onShowAll: () => void;
}

export const OrgFinder: React.FC<OrgFinderProps> = ({ workplaces, onShowAll }) => {
  const navigate = useNavigate();
  const id = useId();
  const [query, setQuery] = useState('');
  const [open, setOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(-1);

  const matches = useMemo(() => searchWorkplaces(workplaces, query), [workplaces, query]);
  const isSearching = query.trim().length > 0;
  const showList = open && matches.length > 0;
  const optionId = (index: number) => `${id}-option-${index}`;

  const openMatch = (match?: WorkplaceMatch) => {
    if (match?.path) navigate(match.path);
  };

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    if (!isSearching) return onShowAll();
    if (matches[activeIndex]) return openMatch(matches[activeIndex]);
    if (matches.length === 1) return openMatch(matches[0]);
    setOpen(true);
  };

  const handleKeyDown = (event: React.KeyboardEvent) => {
    if (event.key === 'Escape') {
      setOpen(false);
      setActiveIndex(-1);
      return;
    }
    if (matches.length === 0 || (event.key !== 'ArrowDown' && event.key !== 'ArrowUp')) return;
    event.preventDefault();
    setOpen(true);
    const step = event.key === 'ArrowDown' ? 1 : -1;
    setActiveIndex((index) => (index < 0 && step < 0 ? matches.length - 1 : (index + step + matches.length) % matches.length));
  };

  const statusText = !isSearching
    ? ''
    : matches.length === 0
      ? workplaceSearchNotice(query) ?? 'Nenhum resultado. Busque um órgão do Poder Judiciário da União ou do Ministério Público da União. Se buscou uma cidade, tente o estado.'
      : matches.length === 1
        ? '1 opção encontrada'
        : `${matches.length} opções. Escolha onde você trabalha.`;

  return (
    <form role="search" onSubmit={handleSubmit} className="relative max-w-xl">
      <label htmlFor={`${id}-input`} className="mb-2 block text-body-lg font-semibold text-white">
        Onde você trabalha?
      </label>
      <div className="flex flex-col gap-2 sm:flex-row">
        <div className="relative flex-1">
          <div className="relative">
            <Search className="pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-neutral-500 dark:text-neutral-400" aria-hidden="true" />
            <input
              id={`${id}-input`}
              type="text"
              inputMode="search"
              enterKeyHint="go"
              autoComplete="off"
              role="combobox"
              aria-autocomplete="list"
              aria-expanded={showList}
              aria-controls={`${id}-list`}
              aria-activedescendant={showList && activeIndex >= 0 ? optionId(activeIndex) : undefined}
              aria-describedby={`${id}-status`}
              value={query}
              onChange={(event) => {
                setQuery(event.target.value);
                setActiveIndex(-1);
                setOpen(true);
              }}
              onFocus={() => setOpen(true)}
              onBlur={() => setOpen(false)}
              onKeyDown={handleKeyDown}
              placeholder="Ex.: TRT 2, 2ª CJM, estado ou cargo"
              className="min-h-12 w-full rounded-xl border border-white/20 bg-white py-3 pl-12 pr-4 text-body-lg text-neutral-900 placeholder:text-neutral-500 focus:outline-none focus:ring-2 focus:ring-brand-sky dark:border-neutral-700 dark:bg-neutral-900 dark:text-white dark:placeholder:text-neutral-400"
            />
          </div>
          {/* No celular a lista empurra o botão para baixo, em vez de cobri-lo. */}
          {showList && (
            <ul
              id={`${id}-list`}
              role="listbox"
              aria-label="Opções encontradas"
              className="mt-2 max-h-60 overflow-y-auto rounded-xl border border-neutral-200 bg-white p-1.5 text-neutral-900 shadow-floating sm:absolute sm:inset-x-0 sm:top-full sm:z-30 sm:max-h-96 dark:border-neutral-700 dark:bg-neutral-900 dark:text-white"
            >
              {matches.map((match, index) => (
                <li
                  key={match.workplace.id}
                  id={optionId(index)}
                  role="option"
                  aria-selected={index === activeIndex}
                  aria-disabled={!match.path}
                  onMouseEnter={() => setActiveIndex(index)}
                  // Evita que o campo perca o foco e a lista feche antes do clique.
                  onMouseDown={(event) => event.preventDefault()}
                  onClick={() => openMatch(match)}
                  className={`cursor-pointer rounded-lg px-3 py-2.5 ${index === activeIndex ? 'bg-brand-blue/10 dark:bg-brand-sky/15' : ''}`}
                >
                  <span className="block text-body-lg font-semibold">{match.workplace.name}</span>
                  <span className="block text-body text-neutral-600 dark:text-neutral-300">
                    {match.region ?? match.workplace.scope} · {workplaceLevelText(match.workplace).title}
                    {match.careers.length > 0 && ` · ${match.careers.join(', ')}`}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </div>
        <button
          type="submit"
          // No celular a lista empurra o botão: sem isto, ela fecha antes de o toque chegar nele.
          onMouseDown={(event) => event.preventDefault()}
          className="inline-flex min-h-12 items-center justify-center rounded-xl bg-brand-blue px-7 text-body-lg font-bold text-white transition-colors hover:bg-brand-blue-dark focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-sky"
        >
          Simular
        </button>
      </div>
      <p
        id={`${id}-status`}
        role="status"
        className={isSearching && matches.length === 0 ? 'mt-2 text-body font-medium text-warning-300' : 'sr-only'}
      >
        {statusText}
      </p>
    </form>
  );
};
