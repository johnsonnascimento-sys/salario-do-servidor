export const configurationToday = () => new Intl.DateTimeFormat('en-CA', {
  timeZone: 'America/Sao_Paulo', year: 'numeric', month: '2-digit', day: '2-digit',
}).format(new Date());

export const isConfigDate = (value: unknown): value is string =>
  typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value) &&
  Number.isFinite(Date.parse(`${value}T12:00:00Z`)) &&
  new Date(`${value}T12:00:00Z`).toISOString().slice(0, 10) === value;

export const validateConfigStartDate = (
  nextDate: string,
  today = configurationToday(),
): string | null => {
  if (!isConfigDate(nextDate)) {
    return 'Informe uma data válida para o início da nova versão.';
  }
  if (nextDate > today) return 'O agendamento de versões futuras não está disponível.';
  return null;
};

export const validateConfigVersionDate = (
  previous: { valid_from: string; valid_to: string | null },
  nextDate: string,
  today = configurationToday(),
): string | null => {
  if (previous.valid_to !== null) return 'Somente a versão ativa pode originar uma nova versão.';
  const startDateError = validateConfigStartDate(nextDate, today);
  if (startDateError) return startDateError;
  if (nextDate <= previous.valid_from) return 'A nova versão deve iniciar após a data da versão atual; não são permitidas duas versões no mesmo dia.';
  return null;
};
