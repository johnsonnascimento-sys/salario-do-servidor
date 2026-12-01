import type { FederalMaxBasicSalaryReference } from '../../types/gecc';

const dateIsValid = (value: unknown): value is string => typeof value === 'string' &&
  /^\d{4}-\d{2}-\d{2}$/.test(value) && Number.isFinite(Date.parse(`${value}T12:00:00Z`)) &&
  new Date(`${value}T12:00:00Z`).toISOString().slice(0, 10) === value;

export function validateFederalSalaryReference(value: unknown): asserts value is FederalMaxBasicSalaryReference {
  const versions = (value as FederalMaxBasicSalaryReference)?.versions;
  if (!Array.isArray(versions) || !versions.length) throw new Error('Cadastre ao menos uma vigência da referência federal.');
  versions.forEach((version, index) => {
    if (!dateIsValid(version.valid_from) ||
      (version.valid_to !== null && (!dateIsValid(version.valid_to) || version.valid_to < version.valid_from)) ||
      !Number.isFinite(version.amount) || version.amount <= 0 ||
      typeof version.source !== 'string' || !/^https:\/\//.test(version.source) ||
      (version.publication_date !== undefined && !dateIsValid(version.publication_date))) {
      throw new Error('Confira valor positivo, datas e fonte HTTPS de cada referência federal.');
    }
    const previous = versions[index - 1];
    if (previous && (previous.valid_to === null || previous.valid_to >= version.valid_from)) {
      throw new Error('As vigências da referência federal devem estar ordenadas e sem sobreposição.');
    }
  });
}

export function preserveFederalSalaryReferenceHistory(previous: unknown, next: unknown) {
  validateFederalSalaryReference(previous);
  validateFederalSalaryReference(next);
  if (next.versions.length < previous.versions.length) throw new Error('Preserve o histórico da referência federal.');
  previous.versions.forEach((version, index) => {
    const candidate = next.versions[index];
    const mayClose = index === previous.versions.length - 1 && version.valid_to === null && next.versions.length > previous.versions.length;
    if (candidate.valid_from !== version.valid_from || candidate.amount !== version.amount ||
      candidate.source !== version.source || candidate.publication_date !== version.publication_date ||
      (!mayClose && candidate.valid_to !== version.valid_to) || (mayClose && candidate.valid_to === null)) {
      throw new Error('Preserve valores, fontes e datas anteriores; apenas encerre a última vigência ao acrescentar outra.');
    }
  });
}
