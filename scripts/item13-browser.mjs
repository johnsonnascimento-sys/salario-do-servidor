import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { createHash } from 'node:crypto';
import { mkdtemp, readFile, rm } from 'node:fs/promises';
import { createServer } from 'node:http';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { setTimeout as delay } from 'node:timers/promises';
import { build } from 'esbuild';

const md5 = value => createHash('md5').update(value).digest('hex');
const uuid = hex => hex.replace(/^(........)(....)(....)(....)(............)$/, '$1-$2-$3-$4-$5');
const rows = (length, make) => Array.from({ length }, (_, i) => make(i + 1));
const user = '13000000-0000-4000-8000-000000000001';
const date = n => new Date(Date.UTC(2026, 10, 1, 0, 0, n)).toISOString();
const payslips = rows(100, i => ({
  id: uuid(md5('item13:' + i)), user_id: user, title: 'Holerite sintético ' + i,
  agency_slug: 'ensaio-item13-1', agency_name: 'Órgão sintético 1', month_ref: 'NOVEMBRO', year_ref: 2026,
  tags: [], notes: '', calculator_state: { nome: 'Ensaio sintético', anoRef: 2026, mesRef: 'NOVEMBRO',
    rubricasExtras: rows(10, j => ({
      id: 'r' + j, descricao: 'Crédito sintético ' + j, tipo: 'C', valor: 100 + j,
      incideIR: true, incidePSS: false, isEA: false, pssCompetenciaSeparada: false,
    })) },
  result_rows: rows(20, j => ({ label: 'Linha sintética ' + j, valor: 100 + j })),
  liquido: 1000, total_bruto: 1200, total_descontos: 200,
  created_at: date(i), updated_at: date(i), month_ref_order: 11,
})).reverse();
const orgs = rows(104, i => ({
  id: uuid(md5('org:' + i)), org_slug: 'ensaio-item13-' + i, org_name: 'Órgão sintético ' + i,
  power_name: 'PJU', configuration: { bench: Object.fromEntries(rows(500, j =>
    ['chave_' + j, md5(i + ':' + j) + md5(j + ':' + i)])) },
  created_at: date(0), updated_at: date(0), sphere: 'federal', branch: 'pju', status: 'active',
  short_name: null, description: null, display_order: 1000,
})).sort((a, b) => a.org_slug.localeCompare(b.org_slug, 'en'));
const bundle = await build({
  entryPoints: ['scripts/item13-browser.jsx'], bundle: true, minify: true, write: false,
  define: { 'process.env.NODE_ENV': '"production"' },
  plugins: [{
    name: 'supabase-ensaio-local',
    setup(api) {
      api.onResolve({ filter: /lib\/supabase$/ }, () => ({ path: 'supabase', namespace: 'item13' }));
      api.onLoad({ filter: /^supabase$/, namespace: 'item13' }, () => ({
        resolveDir: process.cwd(),
        contents: "import {createClient} from '@supabase/supabase-js';"
          + "export const supabasePublicUrl=location.origin;"
          + "export const supabase=createClient(location.origin,'sb_publishable_item13',{auth:{persistSession:false}});",
      }));
    },
  }],
});

const responses = [];
const server = createServer((req, res) => {
  const url = new URL(req.url, 'http://localhost');
  if (url.pathname === '/') {
    res.setHeader('content-type', 'text/html; charset=utf-8');
    res.end('<!doctype html><meta name="viewport" content="width=device-width, initial-scale=1"><div id="root"></div><script src="/item13.js"></script>');
    return;
  }
  if (url.pathname === '/item13.js') {
    res.setHeader('content-type', 'application/javascript');
    res.end(bundle.outputFiles[0].contents);
    return;
  }
  const source = {
    '/rest/v1/user_payslips': payslips, '/rest/v1/org_config': orgs,
  }[url.pathname];
  if (!source) { res.writeHead(404).end(); return; }
  const offset = Number(url.searchParams.get('offset') ?? 0);
  const limit = Number(url.searchParams.get('limit') ?? source.length);
  const select = url.searchParams.get('select') ?? '*';
  // Projeções planas para permitir a mesma coleta após o Item 14.
  const projected = source.slice(offset, offset + limit).map(row => select === '*' ? row :
    Object.fromEntries(select.split(',').map(key => [key, row[key]])));
  const body = Buffer.from(JSON.stringify(projected));
  responses.push({ resource: url.pathname, offset, select, rows: projected.length, bytes: body.length });
  res.writeHead(200, { 'content-type': 'application/json', 'content-length': body.length,
    'content-range': `${offset}-${offset + projected.length - 1}/${source.length}`,
    'cache-control': 'no-store' });
  res.end(body);
});

const temp = await mkdtemp(join(tmpdir(), 'item13-chrome-'));
const chromePath = process.env.ITEM13_CHROME || 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const chrome = spawn(chromePath, ['--headless=new', '--remote-debugging-port=0', '--no-first-run',
  '--disable-background-networking', `--user-data-dir=${temp}`, 'about:blank'], { windowsHide: true });
const closed = new Promise(resolve => chrome.once('close', resolve));
let socket;
try {
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  let port;
  for (let i = 0; i < 100 && !port; i++) {
    port = (await readFile(join(temp, 'DevToolsActivePort'), 'utf8').catch(() => '')).split('\n')[0];
    if (!port) await delay(100);
  }
  assert.ok(port, 'Chrome não iniciou');
  const targets = await fetch(`http://127.0.0.1:${port}/json/list`).then(r => r.json());
  socket = new WebSocket(targets.find(target => target.type === 'page').webSocketDebuggerUrl);
  await new Promise((resolve, reject) => {
    socket.addEventListener('open', resolve, { once: true });
    socket.addEventListener('error', reject, { once: true });
  });
  let sequence = 0;
  const pending = new Map();
  socket.addEventListener('message', ({ data }) => {
    const message = JSON.parse(data);
    const handlers = pending.get(message.id);
    if (handlers) {
      pending.delete(message.id);
      if (message.error) handlers.reject(new Error(JSON.stringify(message.error)));
      else handlers.resolve(message.result);
    }
  });
  const call = (method, params = {}) => new Promise((resolve, reject) => {
    const id = ++sequence;
    pending.set(id, { resolve, reject });
    socket.send(JSON.stringify({ id, method, params }));
  });
  const evaluate = async expression => {
    const result = await call('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true });
    if (result.exceptionDetails) throw new Error(result.exceptionDetails.exception?.description ?? result.exceptionDetails.text);
    return result.result.value;
  };
  async function waitFor(expression) {
    for (let i = 0; i < 100; i++) {
      const value = await evaluate(expression);
      if (value) return value;
      await delay(100);
    }
    throw new Error('Sem resposta de ' + expression);
  }
  await call('Network.enable');
  await call('Network.setCacheDisabled', { cacheDisabled: true });
  const version = await call('Browser.getVersion');
  const results = {};
  for (const mobile of [false, true]) {
    await call('Emulation.setDeviceMetricsOverride', mobile ?
      { width: 390, height: 844, deviceScaleFactor: 3, mobile } :
      { width: 1440, height: 900, deviceScaleFactor: 1, mobile });
    await call('Emulation.setTouchEmulationEnabled', { enabled: mobile });
    await call('Emulation.setCPUThrottlingRate', { rate: mobile ? 4 : 1 });
    await call('Network.emulateNetworkConditions', { offline: false, latency: mobile ? 150 : 0,
      downloadThroughput: mobile ? 200000 : -1, uploadThroughput: mobile ? 93750 : -1,
      connectionType: mobile ? 'cellular3g' : 'ethernet' });
    await call('Page.navigate', { url: `http://127.0.0.1:${server.address().port}/?mobile=${mobile}` });
    await waitFor('Boolean(window.item13)');
    const cpu = await evaluate('item13.measureCpu()');
    await evaluate('item13.mount()');
    const status = await waitFor("window.item13UI && !['idle','calculating'].includes(item13UI.status) && item13UI");
    const field = 'document.querySelector(\'input[id$="-dependentes"]\')';
    await evaluate(`${field}.scrollIntoView(); ${field}.focus(); ${field}.select()`);
    await delay(250);
    const keys = [];
    for (const digit of '123456') {
      const before = await evaluate('({ commits: item13.commits.length, renders: item13UI.renders })');
      await call('Input.insertText', { text: digit });
      await waitFor(`Number(${field}.value) === ${'123456'.slice(0, keys.length + 1)}`);
      await delay(500);
      keys.push(await evaluate(`({ commits: item13.commits.slice(${before.commits}),
        renders: item13UI.renders - ${before.renders}, value: ${field}.value })`));
    }
    assert.ok(keys.every(key => key.commits.some(commit => commit.id === 'DynamicPayrollForm')));
    const firstResponse = responses.length;
    await evaluate('item13.measureNetwork()');
    results[mobile ? 'mobile' : 'desktop'] = { ...cpu, status, keys, network: responses.slice(firstResponse) };
  }
  console.log(JSON.stringify({ version, node: process.version, results }, null, 2));
} finally {
  socket?.close();
  server.close();
  chrome.kill();
  await closed;
  await rm(temp, { recursive: true, force: true, maxRetries: 5, retryDelay: 250 });
}
