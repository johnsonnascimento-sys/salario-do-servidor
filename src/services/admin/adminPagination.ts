export const ADMIN_PAGE_SIZE = 25;

export interface AdminPage<T> {
  data: T[];
  page: number;
  hasNext: boolean;
}

type PageResponse<T> = {
  data: T[] | null;
  error: { message: string; code: string } | null;
  count: number | null;
};

export async function readAdminPage<T>(
  page: number,
  fetchRange: (from: number, to: number) => PromiseLike<PageResponse<T>>,
): Promise<AdminPage<T>> {
  const offset = (page - 1) * ADMIN_PAGE_SIZE;
  const { data, error, count } = await fetchRange(offset, offset + ADMIN_PAGE_SIZE - 1);
  if (page > 1 && (error?.code === 'PGRST103' || (!error && !data?.length))) {
    // A deletion or external change can leave the selected page empty.
    return readAdminPage(1, fetchRange);
  }
  if (error) throw new Error(error.message);
  const rows = data ?? [];
  return { data: rows, page, hasNext: offset + rows.length < (count ?? 0) };
}
