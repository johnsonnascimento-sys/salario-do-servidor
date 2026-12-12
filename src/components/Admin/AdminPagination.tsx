import React from 'react';

export default function AdminPagination({ page, hasNext, disabled, onChange }: {
  page: number;
  hasNext: boolean;
  disabled?: boolean;
  onChange: (page: number) => void;
}) {
  if (page === 1 && !hasNext) return null;
  const button = 'rounded-md border px-3 py-2 disabled:opacity-50';
  return (
    <nav aria-label="Paginação" className="flex flex-wrap items-center justify-end gap-3 py-3 text-body-sm">
      <button type="button" className={button} disabled={disabled || page === 1}
        onClick={() => onChange(page - 1)}>Anterior</button>
      <span aria-live="polite">Página {page}</span>
      <button type="button" className={button} disabled={disabled || !hasNext}
        onClick={() => onChange(page + 1)}>Próxima</button>
    </nav>
  );
}
