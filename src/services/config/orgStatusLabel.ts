import type { OrgCatalogStatus } from '../../types';

const labels: Record<OrgCatalogStatus, string> = {
    active: 'Validado',
    beta: 'Em beta',
    coming_soon: 'Em preparação',
    archived: 'Encerrado',
};

export const orgStatusLabel = (status: OrgCatalogStatus, general = false) => general ? 'Regra geral' : labels[status];
