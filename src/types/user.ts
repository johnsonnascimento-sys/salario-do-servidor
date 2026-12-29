import { CalculatorState } from '../types';
import type { PensionRegimeSource } from '../utils/pensionRegimeStatus';

export interface UserProfile {
  id: string;
  full_name: string;
  cpf: string;
  email: string;
  is_beta_enabled: boolean;
  created_at: string;
  updated_at: string;
}

export interface PayslipResultRow {
  label: string;
  value: number;
  type: 'C' | 'D';
  displayGroup?: 'thirteenth-credit' | 'thirteenth-advance' | 'health-plan';
  paymentGroup?: 'dailies';
}

export interface UserPayslip {
  id: string;
  user_id: string;
  title: string;
  agency_slug: string;
  agency_name: string;
  month_ref: string;
  year_ref: number;
  tags: string[];
  notes: string;
  calculator_state: Partial<CalculatorState>;
  result_rows: PayslipResultRow[];
  liquido: number;
  total_bruto: number;
  total_descontos: number;
  created_at: string;
  updated_at: string;
}

export interface CreatePayslipDTO {
  title: string;
  agency_slug: string;
  agency_name: string;
  month_ref: string;
  year_ref: number;
  tags?: string[];
  notes?: string;
  calculator_state: Partial<CalculatorState>;
  result_rows: PayslipResultRow[];
  liquido: number;
  total_bruto: number;
  total_descontos: number;
}

export interface UpdatePayslipDTO {
  title?: string;
  agency_slug?: string;
  agency_name?: string;
  month_ref?: string;
  year_ref?: number;
  tags?: string[];
  notes?: string;
  calculator_state?: Partial<CalculatorState>;
  result_rows?: PayslipResultRow[];
  liquido?: number;
  total_bruto?: number;
  total_descontos?: number;
}

export type PayslipSortField = 'title' | 'reference' | 'agency_name' | 'liquido' | 'updated_at';
export type PayslipSortDirection = 'asc' | 'desc';

export interface PayslipListFilters {
  page?: number;
  pageSize?: number;
  year?: number;
  month?: string;
  query?: string;
  sortBy?: PayslipSortField;
  sortDirection?: PayslipSortDirection;
}

export type PayslipSummary = Pick<UserPayslip,
  'id' | 'title' | 'agency_slug' | 'agency_name' | 'month_ref' | 'year_ref' | 'notes' | 'liquido'
> & PensionRegimeSource;

export interface PayslipListResult {
  data: PayslipSummary[];
  count: number;
  page: number;
  pageSize: number;
}
