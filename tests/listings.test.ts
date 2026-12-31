import assert from 'node:assert/strict';
import test from 'node:test';
import { createClient } from '@supabase/supabase-js';
import { createPayslip, deletePayslip, getPayslipById, listPayslipYears, listPayslips } from '../src/services/user/payslipService';
import { AdminService } from '../src/services/admin/AdminService';
import { UserAdminService } from '../src/services/admin/UserAdminService';

const userId = '14000000-0000-4000-8000-000000000001';
const historical = {
  id: '14000000-0000-4000-8000-000000000002', user_id: userId,
  title: 'Contracheque de ensaio', agency_slug: 'ensaio', agency_name: 'Órgão de ensaio',
  month_ref: 'JANEIRO', year_ref: 2018, notes: 'Histórico sintético', tags: [],
  calculator_state: { anoRef: 2018 }, result_rows: [{ label: 'Linha histórica', valor: 100 }],
  liquido: 100, total_bruto: 120, total_descontos: 20,
};

const json = (data: unknown, headers: HeadersInit = {}, status = 200) => Response.json(data, { headers, status });
const client = (fetchFixture: (request: Request) => Response | Promise<Response>) => {
  const stub = createClient('https://example.invalid', 'sb_publishable_fixture', {
    global: { fetch: (input, init) => Promise.resolve(fetchFixture(new Request(input, init))) },
    auth: { persistSession: false, autoRefreshToken: false },
  });
  // Provide the synthetic authenticated user while exercising the real PostgREST client.
  Object.assign(globalThis, { __listingClient: {
    from: stub.from.bind(stub), rpc: stub.rpc.bind(stub), auth: {
      getUser: async () => ({ data: { user: { id: userId } }, error: null }),
    },
  } });
};

test('contracheques enviam somente o resumo e mantêm filtros e ordenação por competência', async () => {
  client(request => {
    const url = new URL(request.url);
    const params = url.searchParams;
    assert.equal(url.pathname, '/rest/v1/user_payslips');
    assert.equal(params.get('offset'), '10');
    assert.equal(params.get('limit'), '10');
    assert.equal(params.get('order'), 'year_ref.desc,month_ref_order.desc.nullslast,updated_at.desc,id.asc');
    assert.equal(params.get('year_ref'), 'eq.2018');
    assert.equal(params.get('month_ref'), 'eq.JANEIRO');
    assert.match(params.get('or') ?? '', /notes\.ilike/);
    const [columns, regimeColumns] = [false, true].map(fromJson =>
      (params.get('select')?.split(',') ?? []).filter(column => column.includes('calculator_state') === fromJson));
    assert.deepEqual(columns, ['id', 'title', 'agency_slug', 'agency_name', 'month_ref', 'year_ref', 'notes', 'liquido']);
    // Do preenchimento vem só o que diz o regime usado no líquido.
    assert.deepEqual(regimeColumns, [
      'regimePrev:calculator_state->>regimePrev', 'regimePrevConfirmacao:calculator_state->>regimePrevConfirmacao',
      'funprespParticipacao:calculator_state->>funprespParticipacao', 'commissionProfile:calculator_state->commissionProfile',
      'military:calculator_state->military', 'stateCivil:calculator_state->stateCivil',
    ]);
    const values: Record<string, unknown> = historical;
    return json([Object.fromEntries(columns.map(column => [column, values[column]]))], { 'content-range': '10-10/11' });
  });
  const result = await listPayslips({ page: 2, query: 'Histórico', year: 2018, month: 'JANEIRO',
    sortBy: 'reference', sortDirection: 'desc' });
  assert.equal(result.count, 11);
  assert.equal(result.data[0].id, historical.id);
  assert.equal('calculator_state' in result.data[0], false);
});

test('as opções incluem anos antigos, independentemente dos filtros da listagem', async () => {
  client(request => {
    const params = new URL(request.url).searchParams;
    assert.equal(params.get('select'), 'year_ref');
    assert.equal(params.get('order'), 'year_ref.desc');
    assert.equal(params.get('limit'), '1');
    assert.equal(params.has('or'), false);
    const next = new Map([[null, 2026], ['lt.2026', 2018], ['lt.2018', 2005]]);
    const year = next.get(params.get('year_ref'));
    return json(year ? [{ year_ref: year }] : []);
  });
  assert.deepEqual(await listPayslipYears(), [2026, 2018, 2005]);
});

test('detalhe e cópia preservam os dados do snapshot histórico e só operam sobre o ID solicitado', async () => {
  let copy: Record<string, unknown> | undefined;
  client(async request => {
    const params = new URL(request.url).searchParams;
    if (request.method === 'POST') {
      copy = await request.json() as Record<string, unknown>;
      return json({ ...copy, id: 'copia' });
    }
    if (request.method === 'DELETE') {
      assert.equal(params.get('id'), 'eq.copia');
      return new Response(null, { status: 204 });
    }
    assert.equal(params.get('select'), '*');
    return json(params.get('id') === `eq.${historical.id}` ? [historical] : []);
  });
  const snapshot = await getPayslipById(historical.id);
  assert.ok(snapshot);
  assert.deepEqual(snapshot.result_rows, historical.result_rows);
  const created = await createPayslip({ ...snapshot, title: 'Cópia sintética' });
  assert.equal(copy?.user_id, userId);
  assert.deepEqual(created.calculator_state, historical.calculator_state);
  assert.deepEqual(created.result_rows, historical.result_rows);
  await deletePayslip(created.id);
  assert.equal(await getPayslipById('ausente'), null);
});

test('órgãos filtram antes da paginação e só solicitam o JSON ao abrir o editor', async () => {
  client(request => {
    const params = new URL(request.url).searchParams;
    if (params.get('select') === '*') {
      assert.equal(params.get('id'), 'eq.org-26');
      return json({ id: 'org-26', configuration: { ensaio: true } });
    }
    assert.equal(params.get('select'), 'id,org_slug,org_name,power_name,status');
    assert.equal(params.get('offset'), '25');
    assert.equal(params.get('limit'), '25');
    assert.equal(params.get('order'), 'org_slug.asc');
    assert.equal(params.get('or'), '(org_slug.imatch."ensaio",org_name.imatch."ensaio")');
    return json([{ id: 'org-26', org_slug: 'ensaio-26', org_name: 'Ensaio 26', power_name: 'Teste' }],
      { 'content-range': '25-25/26' });
  });
  const result = await AdminService.listOrgConfigs(2, 'ensaio');
  assert.equal(result.hasNext, false);
  assert.deepEqual((await AdminService.getOrgConfigById(result.data[0].id))?.configuration, { ensaio: true });
});

test('RPCs administrativas paginam em ordem estável e propagam a recusa de acesso', async () => {
  client(request => {
    const url = new URL(request.url);
    const params = url.searchParams;
    assert.equal(request.headers.get('prefer'), 'count=exact');
    assert.equal(params.get('limit'), '25');
    if (url.pathname.endsWith('admin_list_users')) {
      assert.equal(params.get('offset'), '0');
      assert.equal(params.get('order'), 'created_at.desc.nullslast,user_id.asc');
      return json([{ user_id: userId }], { 'content-range': '0-0/26' });
    }
    assert.equal(params.get('offset'), '25');
    assert.equal(params.get('order'), 'created_at.desc,cpf.asc');
    return json([{ full_name: 'Pessoa sintética' }], { 'content-range': '25-25/26' });
  });
  assert.equal((await UserAdminService.listUsers()).hasNext, true);
  const second = await UserAdminService.listSignupAllowlist(2);
  assert.equal(second.page, 2);
  assert.equal(second.hasNext, false);
  assert.equal(second.data[0].full_name, 'Pessoa sintética');

  client(request => {
    const params = new URL(request.url).searchParams;
    assert.equal(params.get('order'), 'created_at.desc,cpf.asc');
    if (params.get('offset') === '25') return json({ code: 'PGRST103', message: 'Página ausente' }, {}, 416);
    return json([{ full_name: 'Pessoa sintética' }], { 'content-range': '0-0/1' });
  });
  assert.equal((await UserAdminService.listSignupAllowlist(2)).page, 1);

  client(() => json({ code: '42501', message: 'Acesso negado' }, {}, 403));
  await assert.rejects(UserAdminService.listUsers(), /Acesso negado/);
  await assert.rejects(UserAdminService.listSignupAllowlist(), /Acesso negado/);
  await assert.rejects(getPayslipById(historical.id), /Acesso negado/);
});
