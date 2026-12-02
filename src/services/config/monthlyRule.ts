type Period = { valid_from: string; valid_to: string | null; source: string };
export const validCompetence = (value: unknown): value is string => typeof value === 'string' && /^\d{4}-(0[1-9]|1[0-2])$/.test(value);
const validDate = (value: unknown): value is string => {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(`${value}T00:00:00Z`);
  return Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === value;
};

/** Requires one complete, unambiguous monthly period; never extends a known value into uncovered time. */
export function resolveMonth<T extends Period>(versions: T[] | undefined, competence: string): T | undefined {
  if (!validCompetence(competence) || !Array.isArray(versions) || !versions.length) return undefined;
  if (versions.some(version => !version || !validDate(version.valid_from) ||
    (version.valid_to !== null && (!validDate(version.valid_to) || version.valid_to < version.valid_from)) || !version.source?.trim())) return undefined;
  const [year, month] = competence.split('-').map(Number);
  const start = `${competence}-01`;
  const end = `${competence}-${new Date(Date.UTC(year, month, 0)).getUTCDate()}`;
  const intersecting = versions.filter(version => version.valid_from <= end && (version.valid_to === null || version.valid_to >= start));
  return intersecting.length === 1 && intersecting[0].valid_from <= start &&
    (intersecting[0].valid_to === null || intersecting[0].valid_to >= end) ? intersecting[0] : undefined;
}
