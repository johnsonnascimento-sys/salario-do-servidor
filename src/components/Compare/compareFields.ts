export const FIELD =
  'mt-1 min-h-11 w-full rounded-xl border border-neutral-200 bg-white px-3 text-body text-neutral-900 focus-visible:outline focus-visible:outline-2 focus-visible:outline-brand-blue disabled:opacity-60 dark:border-neutral-700 dark:bg-neutral-950 dark:text-neutral-100';
export const LABEL = 'block text-body-sm font-semibold text-neutral-700 dark:text-neutral-300';
export const HELP = 'mt-1 text-caption text-neutral-600 dark:text-neutral-400';

export const wholeNumber = (value: number, max = Infinity) => Math.min(max, Math.max(0, Math.floor(value) || 0));
