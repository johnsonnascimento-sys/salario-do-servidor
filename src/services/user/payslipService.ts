import { supabase } from '../../lib/supabase';
import {
  CreatePayslipDTO,
  PayslipListFilters,
  PayslipListResult,
  PayslipSummary,
  UpdatePayslipDTO,
  UserPayslip,
} from '../../types/user';

const sanitizeTags = (tags: string[] | undefined) =>
  (tags || [])
    .map((tag) => tag.trim())
    .filter(Boolean)
    .slice(0, 20);

/** O líquido da lista vem com o regime usado: só os campos do holerite que dizem isso, sem o resto do preenchimento. */
const SUMMARY_COLUMNS = 'id,title,agency_slug,agency_name,month_ref,year_ref,notes,liquido,' +
  'regimePrev:calculator_state->>regimePrev,regimePrevConfirmacao:calculator_state->>regimePrevConfirmacao,' +
  'funprespParticipacao:calculator_state->>funprespParticipacao,commissionProfile:calculator_state->commissionProfile,' +
  'military:calculator_state->military,stateCivil:calculator_state->stateCivil';

/**
 * Builds the PostgREST `.or()` filter for free-text search without letting the term
 * alter the predicate: the pattern is double-quoted (commas/parentheses become literal),
 * LIKE wildcards (`%`, `_`, `\`) are escaped, and `*` (PostgREST wildcard alias) is dropped.
 */
export const buildPayslipSearchFilter = (rawTerm: string): string => {
  const likeEscaped = rawTerm.replace(/\*/g, '').replace(/[\\%_]/g, (char) => `\\${char}`);
  const quoted = `"%${likeEscaped.replace(/[\\"]/g, (char) => `\\${char}`)}%"`;
  return ['title', 'agency_name', 'notes'].map((column) => `${column}.ilike.${quoted}`).join(',');
};

export const createPayslip = async (payload: CreatePayslipDTO): Promise<UserPayslip> => {
  const {
    data: { user },
    error: userError,
  } = await supabase.auth.getUser();

  if (userError) throw new Error(userError.message);
  if (!user) throw new Error('Usuário não autenticado.');

  const insertPayload = {
    user_id: user.id,
    title: payload.title.trim(),
    agency_slug: payload.agency_slug,
    agency_name: payload.agency_name,
    month_ref: payload.month_ref,
    year_ref: payload.year_ref,
    tags: sanitizeTags(payload.tags),
    notes: payload.notes || '',
    calculator_state: payload.calculator_state,
    result_rows: payload.result_rows,
    liquido: payload.liquido,
    total_bruto: payload.total_bruto,
    total_descontos: payload.total_descontos,
  };

  const { data, error } = await supabase
    .from('user_payslips')
    .insert(insertPayload)
    .select('*')
    .single();

  if (error) throw new Error(error.message);
  return data as UserPayslip;
};

export const listPayslips = async (filters: PayslipListFilters = {}): Promise<PayslipListResult> => {
  const page = Math.max(1, filters.page || 1);
  const pageSize = Math.min(50, Math.max(1, filters.pageSize || 10));
  const from = (page - 1) * pageSize;
  const to = from + pageSize - 1;

  let query = supabase
    .from('user_payslips')
    .select<string, PayslipSummary>(SUMMARY_COLUMNS, { count: 'exact' });

  const sortBy = filters.sortBy || 'updated_at';
  const ascending = filters.sortDirection ? filters.sortDirection === 'asc' : sortBy !== 'updated_at';
  if (sortBy === 'reference') {
    query = query
      .order('year_ref', { ascending })
      .order('month_ref_order', { ascending, nullsFirst: false });
  } else {
    query = query.order(sortBy, { ascending });
  }
  if (sortBy !== 'updated_at') {
    query = query.order('updated_at', { ascending: false });
  }
  query = query.order('id', { ascending: true });

  if (filters.year) {
    query = query.eq('year_ref', filters.year);
  }

  if (filters.month) {
    query = query.eq('month_ref', filters.month);
  }

  if (filters.query?.trim()) {
    const term = filters.query.trim();
    query = query.or(buildPayslipSearchFilter(term));
  }

  const { data, error, count } = await query.range(from, to);
  // PostgREST returns 416 when a concurrent deletion removes the requested page.
  if (error?.code === 'PGRST103' && page > 1) {
    const first = await listPayslips({ ...filters, page: 1 });
    return { data: [], count: first.count, page, pageSize };
  }
  if (error) throw new Error(error.message);

  return {
    data: data ?? [],
    count: count || 0,
    page,
    pageSize,
  };
};

export const listPayslipYears = async (): Promise<number[]> => {
  const years: number[] = [];
  let before: number | undefined;
  // Jump directly to the next distinct year, with the same owner RLS as the list.
  for (;;) {
    let query = supabase.from('user_payslips').select('year_ref')
      .order('year_ref', { ascending: false }).limit(1);
    if (before !== undefined) query = query.lt('year_ref', before);
    const { data, error } = await query.maybeSingle();
    if (error) throw new Error(error.message);
    if (!data) return years;
    before = data.year_ref;
    years.push(data.year_ref);
  }
};

export const getPayslipById = async (id: string): Promise<UserPayslip | null> => {
  const { data, error } = await supabase
    .from('user_payslips')
    .select('*')
    .eq('id', id)
    .maybeSingle();

  if (error) throw new Error(error.message);
  return (data as UserPayslip | null) ?? null;
};

export const updatePayslip = async (id: string, payload: UpdatePayslipDTO): Promise<UserPayslip> => {
  const updatePayload: Record<string, unknown> = {
    ...(payload.title !== undefined ? { title: payload.title.trim() } : {}),
    ...(payload.agency_slug !== undefined ? { agency_slug: payload.agency_slug } : {}),
    ...(payload.agency_name !== undefined ? { agency_name: payload.agency_name } : {}),
    ...(payload.month_ref !== undefined ? { month_ref: payload.month_ref } : {}),
    ...(payload.year_ref !== undefined ? { year_ref: payload.year_ref } : {}),
    ...(payload.notes !== undefined ? { notes: payload.notes } : {}),
    ...(payload.tags !== undefined ? { tags: sanitizeTags(payload.tags) } : {}),
    ...(payload.calculator_state !== undefined ? { calculator_state: payload.calculator_state } : {}),
    ...(payload.result_rows !== undefined ? { result_rows: payload.result_rows } : {}),
    ...(payload.liquido !== undefined ? { liquido: payload.liquido } : {}),
    ...(payload.total_bruto !== undefined ? { total_bruto: payload.total_bruto } : {}),
    ...(payload.total_descontos !== undefined ? { total_descontos: payload.total_descontos } : {}),
  };

  const { data, error } = await supabase
    .from('user_payslips')
    .update(updatePayload)
    .eq('id', id)
    .select('*')
    .single();

  if (error) throw new Error(error.message);
  return data as UserPayslip;
};

export const deletePayslip = async (id: string): Promise<void> => {
  const { error } = await supabase
    .from('user_payslips')
    .delete()
    .eq('id', id);

  if (error) throw new Error(error.message);
};
