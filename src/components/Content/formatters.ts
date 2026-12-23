const currencyFormatter = new Intl.NumberFormat('pt-BR', {
  style: 'currency',
  currency: 'BRL',
});

const percentFormatter = new Intl.NumberFormat('pt-BR', {
  style: 'percent',
  minimumFractionDigits: 1,
  maximumFractionDigits: 2,
});

export function formatBRL(value: number | undefined | null): string {
  if (typeof value !== 'number' || !Number.isFinite(value)) return '—';
  return currencyFormatter.format(value);
}

export function formatPercentRate(rate: number | undefined | null, scale: 'auto' | 'ratio' = 'auto'): string {
  if (typeof rate !== 'number' || !Number.isFinite(rate)) return '—';
  const normalized = scale === 'auto' && rate > 1 ? rate / 100 : rate;
  return percentFormatter.format(normalized);
}

export function formatValidityDate(raw: string | undefined | null): string {
  if (!raw) return '';
  const match = raw.match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (!match) return raw;
  return `${match[3]}/${match[2]}/${match[1]}`;
}

export function pickLatestRecordKey(keys: string[]): string | undefined {
  if (keys.length === 0) return undefined;
  return [...keys].sort((a, b) => {
    const aNum = Number(a.replace(/[^\d.]/g, ''));
    const bNum = Number(b.replace(/[^\d.]/g, ''));
    if (Number.isFinite(aNum) && Number.isFinite(bNum) && aNum !== bNum) {
      return bNum - aNum;
    }
    return b.localeCompare(a);
  })[0];
}

export function brazilianDate(): string {
  return new Intl.DateTimeFormat('sv-SE', { timeZone: 'America/Sao_Paulo' }).format(new Date());
}
