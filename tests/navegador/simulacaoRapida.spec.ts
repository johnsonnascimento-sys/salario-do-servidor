import { expect, test, type Page } from '@playwright/test';
import { NET_BASELINE } from '../fixtures/tstNetBaseline';
import { irPara, mockDatabase, semRolagemLateral } from './apoio/calculadora';

const useFixture = !process.env.E2E_BASE_URL || Boolean(process.env.SEO_BUILD_CHECK);
const dataFixa = new Date('2026-12-29T12:00:00-03:00');
const orgaos = ['tst', 'jmu', 'cjf', 'mpu'] as const;
const regimes = {
  antigo: 'Sem limite do teto do INSS',
  rpc: 'Limitada ao teto do INSS',
  nao_sei: 'Não sei',
} as const;
const reais = (value: number) => new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(value);
// O resultado aparece uma vez só: no quadro lateral (1280 px ou mais) ou na barra de baixo.
const net = (page: Page) => (page.viewportSize()?.width ?? 0) >= 1280
  ? page.getByRole('complementary', { name: 'Resumo em tempo real do contracheque' })
  : page.locator('[data-calculator-results-bar]').filter({ visible: true });
const netValue = (page: Page) => net(page).getByText('Líquido do contracheque', { exact: true })
  .locator('xpath=following-sibling::p').filter({ hasText: /R\$/ });
const regimeNets = (page: Page) => page.getByRole('form', { name: 'Dados da simulação' })
  .getByLabel('Líquido do contracheque nos dois regimes');
const barTotal = (page: Page, label: 'Bruto' | 'Descontos') => page.locator('.calculator-mobile-only[data-calculator-results-bar]')
  .getByText(label, { exact: true }).locator('xpath=following-sibling::p');
const orgField = (page: Page) => page.getByRole('combobox', { name: 'Órgão', exact: true });
const answerField = (page: Page, regime: keyof typeof regimes) => page.getByRole('radio', { name: regimes[regime], exact: true });
const addItems = (page: Page) => modeMenu(page).getByRole('link', { name: 'Avançada' });

async function openQuick(page: Page, slug: string) {
  if (useFixture) await mockDatabase(page, slug);
  await page.clock.setFixedTime(dataFixa);
  await page.goto('/simulacao-rapida', { waitUntil: 'domcontentloaded' });
  await orgField(page).selectOption(slug);
}

async function chooseQuickCareer(page: Page, cargo: string, padrao: string) {
  await page.getByLabel('Cargo', { exact: true }).selectOption(cargo);
  await page.getByLabel('Classe e padrão').selectOption(padrao);
}

const scenarios = [
  { year: '2025', month: '12', fullMonth: 'DEZEMBRO', cargo: 'tecnico', padrao: 'A1', regime: 'antigo', fc: false, aq: true, dependents: 1 },
  { year: '2026', month: '01', fullMonth: 'JANEIRO', cargo: 'analista', padrao: 'C13', regime: 'rpc', fc: false, aq: false, dependents: 0 },
  { year: '2026', month: '02', fullMonth: 'FEVEREIRO', cargo: 'tecnico', padrao: 'C13', regime: 'rpc', fc: true, aq: true, dependents: 2 },
  { year: '2026', month: '06', fullMonth: 'JUNHO', cargo: 'analista', padrao: 'C13', regime: 'antigo', fc: true, aq: true, dependents: 1 },
  { year: '2026', month: '07', fullMonth: 'JULHO', cargo: 'analista', padrao: 'C13', regime: 'antigo', fc: true, aq: true, dependents: 1 },
  { year: '2026', month: '12', fullMonth: 'DEZEMBRO', cargo: 'tecnico', padrao: 'A1', regime: 'antigo', fc: false, aq: false, dependents: 0 },
] as const;

const fullTotals = ['Total Créditos (Contracheque)', 'Total Débitos (Contracheque)', 'Total Líquido (Contracheque)'] as const;
function fullTotal(page: Page, label: typeof fullTotals[number]) {
  return page.locator('#detalhamento').getByText(label, { exact: true }).filter({ visible: true }).locator('xpath=following-sibling::*[1]');
}

async function quickTotals(page: Page) {
  await expect(netValue(page)).toBeVisible();
  const fields = [barTotal(page, 'Bruto'), barTotal(page, 'Descontos'), netValue(page)];
  return await Promise.all(fields.map(async field => (await field.textContent() ?? '').trim()));
}

for (const org of orgaos) {
  for (const scenario of scenarios) {
    test(`${org.toUpperCase()} ${scenario.month}/${scenario.year}: líquido, bruto e descontos iguais aos da calculadora`, async ({ page }) => {
      const { year, month, fullMonth, cargo, padrao, regime, fc, aq, dependents } = scenario;
      await openQuick(page, org);
      await page.getByLabel('Ano da folha').selectOption(year);
      await page.getByLabel('Mês da folha').selectOption(month);
      await chooseQuickCareer(page, cargo, padrao);
      if (fc) await page.getByLabel('Função ou cargo em comissão').selectOption('fc1');

      let title = '0';
      let training = '0';
      if (aq) {
        // As opções são escolhidas pelos nomes, para exercitar as modalidades
        // percentual e por valor de referência de cada mês.
        const titles = page.getByLabel('Por título', { exact: true });
        const trainings = page.getByLabel('Por treinamento', { exact: true });
        await titles.selectOption({ label: 'Mestrado' });
        await trainings.selectOption({ label: '120 horas de cursos' });
        title = await titles.inputValue();
        training = await trainings.inputValue();
        expect(Number(title)).toBeGreaterThan(0);
        expect(Number(training)).toBeGreaterThan(0);
      }
      await page.getByLabel('Dependentes para o Imposto de Renda').fill(String(dependents));
      await answerField(page, regime).check();
      const totals = await quickTotals(page);
      expect(new URL(page.url()).search).toBe('');

      // Preenche a calculadora a partir de uma simulação em branco. O teste do
      // botão abaixo cobre separadamente o preenchimento via snapshot.
      await page.goto(`/simulador/${org}`, { waitUntil: 'domcontentloaded' });
      await page.getByLabel('Ano da folha').selectOption(year);
      await page.getByLabel('Mês da folha').selectOption(fullMonth);
      await irPara(page, 'Dados básicos');
      await page.getByLabel('Cargo', { exact: true }).selectOption(cargo);
      await page.getByLabel('Classe/Padrão').selectOption(padrao);
      if (fc) await page.locator('#dados-principais select[id$="-funcao"]').selectOption('fc1');
      await irPara(page, 'Previdência e abono');
      await answerField(page, regime).check();
      if (aq) {
        await irPara(page, 'Adicional de Qualificação (AQ)');
        await page.getByRole('combobox', { name: /^Títulos \(/ }).selectOption(title);
        await page.getByRole('combobox', { name: /^Treinamento \(/ }).selectOption(training);
      }
      if (dependents) {
        await irPara(page, 'Imposto de Renda');
        await page.getByLabel('Dependentes (IR)', { exact: true }).fill(String(dependents));
      }
      await irPara(page, 'Resultado');
      for (const [index, label] of fullTotals.entries()) await expect(fullTotal(page, label)).toHaveText(totals[index]);
    });
  }
}

for (const baseline of NET_BASELINE) {
  test(`${baseline.nome}: referência do TST nos dois regimes`, async ({ page }) => {
    await openQuick(page, 'tst');
    await chooseQuickCareer(page, baseline.cargo, baseline.padrao);
    await expect(netValue(page)).toHaveText(reais(baseline.liquido.antigo));
    await expect(net(page)).toContainText('não confirmado');
    await answerField(page, 'nao_sei').check();
    await expect(regimeNets(page)).toContainText(reais(baseline.liquido.antigo));
    await expect(regimeNets(page)).toContainText(reais(baseline.liquido.rpc));
    await answerField(page, 'rpc').check();
    await expect(netValue(page)).toHaveText(reais(baseline.liquido.rpc));
    await expect(net(page)).toContainText(/teto do INSS \(confirmado\)/i);
  });
}

for (const answer of [undefined, 'antigo', 'rpc', 'nao_sei'] as const) {
  test(`passar para a avançada mantém a simulação e a resposta ${answer ?? 'em branco'}`, async ({ page }) => {
    await openQuick(page, 'tst');
    await page.getByLabel('Mês da folha').selectOption('02');
    await chooseQuickCareer(page, 'analista', 'C13');
    await page.getByLabel('Função ou cargo em comissão').selectOption('fc1');
    await page.getByLabel('Por título').selectOption({ label: 'Mestrado' });
    await page.getByLabel('Por treinamento').selectOption({ label: '120 horas de cursos' });
    await page.getByLabel('Dependentes para o Imposto de Renda').fill('2');
    if (answer) {
      if (answer === 'nao_sei') await answerField(page, 'rpc').check();
      await answerField(page, answer).check();
    }
    const totals = await quickTotals(page);

    await addItems(page).click();
    await expect(page).toHaveURL(/\/simulador\/tst$/);
    await expect(page.getByLabel('Mês da folha')).toHaveValue('FEVEREIRO');
    await expect(page.getByLabel('Ano da folha')).toHaveValue('2026');
    await irPara(page, 'Dados básicos');
    await expect(page.getByLabel('Cargo', { exact: true })).toHaveValue('analista');
    await expect(page.getByLabel('Classe/Padrão')).toHaveValue('C13');
    await expect(page.locator('#dados-principais select[id$="-funcao"]')).toHaveValue('fc1');
    await irPara(page, 'Previdência e abono');
    for (const value of Object.keys(regimes) as Array<keyof typeof regimes>) {
      await expect(answerField(page, value)).toBeChecked({ checked: answer === value });
    }
    await irPara(page, 'Adicional de Qualificação (AQ)');
    await expect(page.getByRole('combobox', { name: /^Títulos \(/ })).toHaveValue('3.5');
    await expect(page.getByRole('combobox', { name: /^Treinamento \(/ })).toHaveValue('0.2');
    await irPara(page, 'Imposto de Renda');
    await expect(page.getByLabel('Dependentes (IR)', { exact: true })).toHaveValue('2');
    await irPara(page, 'Resultado');
    for (const [index, label] of fullTotals.entries()) await expect(fullTotal(page, label)).toHaveText(totals[index]);
  });
}

const activityField = (page: Page) => page.getByLabel('Gratificação de atividade', { exact: true });
const activityPss = (page: Page) => page.getByRole('checkbox', { name: 'Incluir a gratificação no cálculo da previdência (PSS)' });

test('a GAE é opcional e dá os mesmos totais da calculadora completa', async ({ page }) => {
  await openQuick(page, 'tst');
  await expect(page.getByText('INSS significa Instituto Nacional do Seguro Social.')).toHaveCount(0);
  await chooseQuickCareer(page, 'analista', 'C13');
  await expect(activityField(page)).toHaveValue('0');
  await expect(netValue(page)).toHaveText(reais(NET_BASELINE[3].liquido.antigo));
  await activityField(page).selectOption('gae');
  await page.getByLabel('Função ou cargo em comissão').selectOption('fc1');
  await expect(page.getByRole('alert')).toContainText('vedada a percepção da GAE');
  await page.getByLabel('Função ou cargo em comissão').selectOption('0');
  await expect(netValue(page)).not.toHaveText(reais(NET_BASELINE[3].liquido.antigo));
  await expect(activityPss(page)).toBeChecked();
  const totals = await quickTotals(page);

  await page.goto('/simulador/tst', { waitUntil: 'domcontentloaded' });
  await expect(page.getByLabel('Ano da folha')).toHaveValue('2026');
  await irPara(page, 'Dados básicos');
  await page.getByLabel('Cargo', { exact: true }).selectOption('analista');
  await page.getByLabel('Classe/Padrão').selectOption('C13');
  await irPara(page, 'Gratificações e licenças específicas');
  await page.locator('#gratificacao-especifica').getByRole('radio', { name: /Gratificação de Atividade Externa/ }).check();
  await irPara(page, 'Resultado');
  for (const [index, label] of fullTotals.entries()) await expect(fullTotal(page, label)).toHaveText(totals[index]);
});

test('a GAS segue o padrão de previdência do TST e preserva a escolha ao abrir a avançada', async ({ page }) => {
  await openQuick(page, 'tst');
  await chooseQuickCareer(page, 'tecnico', 'A1');
  await activityField(page).selectOption('gas');
  await expect(netValue(page)).not.toHaveText(reais(NET_BASELINE[0].liquido.antigo));
  await expect(activityPss(page)).toBeChecked();
  const withPss = await quickTotals(page);

  await activityPss(page).uncheck();
  const withoutPss = await quickTotals(page);
  expect(withoutPss[0]).toBe(withPss[0]);
  expect(withoutPss[1]).not.toBe(withPss[1]);
  expect(withoutPss[2]).not.toBe(withPss[2]);

  await addItems(page).click();
  await expect(page).toHaveURL(/\/simulador\/tst$/);
  await expect(page.getByLabel('Ano da folha')).toHaveValue('2026');
  await irPara(page, 'Gratificações e licenças específicas');
  await expect(page.locator('#gratificacao-especifica').getByRole('radio', { name: /Gratificação de Atividade de Segurança/ })).toBeChecked();
  await irPara(page, 'Resultado');
  for (const [index, label] of fullTotals.entries()) await expect(fullTotal(page, label)).toHaveText(withoutPss[index]);
});

test('o MPU oferece GAS e aplica seu padrão de previdência na transferência', async ({ page }) => {
  await openQuick(page, 'mpu');
  await chooseQuickCareer(page, 'tecnico', 'A1');
  await expect(activityField(page).locator('option[value="gae"]')).toHaveCount(0);
  await expect(activityField(page).locator('option[value="projeto"], option[value="pericia"]')).toHaveCount(0);
  await activityField(page).selectOption('gas');
  await expect(activityPss(page)).not.toBeChecked();
  await expect(netValue(page)).not.toHaveText(reais(NET_BASELINE[0].liquido.antigo));
  const totals = await quickTotals(page);
  await addItems(page).click();
  await expect(page).toHaveURL(/\/simulador\/mpu$/);
  await expect(page.getByLabel('Ano da folha')).toHaveValue('2026');
  await irPara(page, 'Resultado');
  for (const [index, label] of fullTotals.entries()) await expect(fullTotal(page, label)).toHaveText(totals[index]);
});

test('o seletor de ano da rápida acompanha a avançada e calcula 2027 e 2028 sem travar', async ({ page }) => {
  await openQuick(page, 'tst');
  await chooseQuickCareer(page, 'tecnico', 'A1');
  await expect(netValue(page)).toHaveText(reais(NET_BASELINE[0].liquido.antigo));
  const yearField = page.getByLabel('Ano da folha');
  await expect(yearField.locator('option')).toHaveText(['2025', '2026', '2027', '2028']);
  await yearField.selectOption('2027');
  await expect(net(page)).not.toContainText('Não há tabela disponível para este mês');
  await expect(netValue(page)).toBeVisible();
  const net2027 = await netValue(page).textContent();
  await yearField.selectOption('2028');
  await expect(net(page)).not.toContainText('Não há tabela disponível para este mês');
  await expect(netValue(page)).toBeVisible();
  await yearField.selectOption('2026');
  await expect(netValue(page)).toHaveText(reais(NET_BASELINE[0].liquido.antigo));

  // Confirma que 2027 bate com a calculadora avançada.
  await yearField.selectOption('2027');
  await expect(netValue(page)).toHaveText(net2027!);
  await addItems(page).click();
  await expect(page).toHaveURL(/\/simulador\/tst$/);
  await expect(page.getByLabel('Ano da folha')).toHaveValue('2027');
  await irPara(page, 'Resultado');
  await expect(fullTotal(page, 'Total Líquido (Contracheque)')).toHaveText(net2027!);
});

test('se o motor ficar pendente, nenhum total aparece', async ({ page }) => {
  test.skip(!useFixture, 'Usa uma tabela de teste sem faixas de Imposto de Renda.');
  await mockDatabase(page, 'tst', [], { regrasDoOrgao: { ir_deduction: { '2026_jan': { brackets: [] } } } });
  await page.clock.setFixedTime(dataFixa);
  await page.goto('/simulacao-rapida', { waitUntil: 'domcontentloaded' });
  await orgField(page).selectOption('tst');
  await chooseQuickCareer(page, 'tecnico', 'A1');
  await expect(net(page)).toContainText('a tabela escolhida não tem faixas cadastradas');
  await expect(netValue(page)).toHaveCount(0);
  await expect(barTotal(page, 'Bruto')).toHaveCount(0);
});

test('a Home abre a simulação rápida no órgão escolhido e o menu tem um só link para os simuladores', async ({ page }) => {
  if (useFixture) await mockDatabase(page, 'tst', [], { catalogoCompleto: true });
  await page.clock.setFixedTime(dataFixa);
  await page.goto('/', { waitUntil: 'domcontentloaded' });
  await expect(page.getByRole('link', { name: 'Comparar cargos', exact: true })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Duas formas de simular' })).toBeVisible();
  await expect(page.getByRole('link', { name: 'Simulação rápida', exact: true })).toHaveCount(0);
  await page.getByRole('combobox', { name: 'Onde você trabalha?' }).fill('TST');
  await page.getByRole('button', { name: 'Simular', exact: true }).click();
  await expect(page).toHaveURL(/\/simulacao-rapida\?orgao=tst$/);
  await expect(orgField(page)).toHaveValue('tst');

  const balao = page.getByRole('note', { name: 'Duas formas de abrir a calculadora' });
  await expect(balao).toContainText('Simulação Rápida (você está aqui)');
  await expect(balao).toContainText('Simulação Avançada');
  await expect(balao).toContainText('e muito mais');
  // A seta acompanha o seletor mesmo depois que o nome do órgão entra no cabeçalho.
  // Quando o centro do seletor passa da borda do balão, ela para a 24 px da borda.
  await expect.poll(async () => {
    const [seta, seletor, caixa] = await Promise.all([
      balao.locator(':scope > span').boundingBox(), modeMenu(page).boundingBox(), balao.boundingBox(),
    ]);
    const alvo = Math.min(seletor!.x + seletor!.width / 2, caixa!.x + caixa!.width - 24);
    return Math.abs(seta!.x + seta!.width / 2 - alvo);
  }).toBeLessThan(4);
  await balao.getByRole('button', { name: 'Entendi' }).click();
  await expect(balao).toHaveCount(0);
  await page.getByRole('button', { name: /Qual a diferença/ }).click();
  await expect(balao).toBeVisible();

  await page.getByLabel('Menu do site').click();
  const navigation = page.getByRole('navigation', { name: 'Navegação do site', exact: true });
  await expect(navigation.getByRole('link', { name: 'Simulação rápida' })).toHaveCount(0);
  await expect(navigation.getByRole('link', { name: 'Simuladores' })).toHaveAttribute('href', '/#simulators');
  if (useFixture) {
    for (const slug of orgaos) await expect(orgField(page).locator(`option[value="${slug}"]`)).toHaveCount(1);
    for (const slug of ['pju', 'cnj', 'pmesp', 'tjsp']) await expect(orgField(page).locator(`option[value="${slug}"]`)).toHaveCount(0);
  }
  await page.keyboard.press('Escape');

  await balao.getByRole('link', { name: 'Ir para a Avançada' }).click();
  await expect(page).toHaveURL(/\/simulador\/tst$/);
  await expect(balao).toBeVisible();
  await expect(balao).toContainText('Simulação Avançada (você está aqui)');
  await expect(balao).toContainText('e muito mais');
  await expect(balao.getByRole('link', { name: 'Ir para a Rápida' })).toBeVisible();
  await balao.getByRole('button', { name: 'Entendi' }).click();
  await expect(balao).toHaveCount(0);
  await page.getByRole('button', { name: /Qual a diferença/ }).click();
  await expect(balao).toBeVisible();
});

test('o balão de modos aparece visível ao abrir a calculadora avançada diretamente', async ({ page }) => {
  if (useFixture) await mockDatabase(page, 'tst');
  await page.clock.setFixedTime(dataFixa);
  await page.goto('/simulador/tst', { waitUntil: 'domcontentloaded' });
  const balao = page.getByRole('note', { name: 'Duas formas de abrir a calculadora' });
  await expect(balao).toBeVisible();
  await expect(balao).toContainText('Simulação Avançada (você está aqui)');
  await expect(balao).toContainText('e muito mais');
  await expect(balao.getByRole('link', { name: 'Ir para a Rápida' })).toBeVisible();
});

test('o resultado aparece uma vez só e o demonstrativo abre a etapa Resultado da avançada', async ({ page }, info) => {
  await openQuick(page, 'tst');
  await expect(page.getByText('INSS significa Instituto Nacional do Seguro Social.')).toHaveCount(0);
  await chooseQuickCareer(page, 'analista', 'C13');
  const valor = reais(NET_BASELINE[3].liquido.antigo);
  await expect(netValue(page)).toHaveText(valor);
  await expect(page.getByText('Seu salário no mês')).toHaveCount(0);
  await expect(page.getByText(valor, { exact: true }).filter({ visible: true })).toHaveCount(1);
  if (info.project.name !== 'computador') return;
  await net(page).getByRole('button', { name: 'Ver demonstrativo completo' }).click();
  await expect(page).toHaveURL(/\/simulador\/tst#resultado$/);
  await expect(fullTotal(page, 'Total Líquido (Contracheque)')).toHaveText(valor);
  await page.goBack();
  await expect(page.getByLabel('Cargo', { exact: true })).toHaveValue('analista');
  await expect(netValue(page)).toHaveText(valor);
});

test('o quadro lateral e o rodapé da rápida são os da avançada', async ({ page }, info) => {
  await openQuick(page, 'tst');
  await expect(page.getByText('INSS significa Instituto Nacional do Seguro Social.')).toHaveCount(0);
  await chooseQuickCareer(page, 'analista', 'C13');
  const valor = reais(NET_BASELINE[3].liquido.antigo);
  if (info.project.name === 'celular') {
    const barra = page.locator('[data-calculator-results-bar]').filter({ visible: true });
    await expect(barra).toContainText(valor);
    await barra.getByRole('button', { name: 'Ações' }).click();
    for (const nome of ['Limpar', 'Contracheques', 'Salvar', 'PDF', 'Excel']) {
      await expect(barra.getByRole('button', { name: nome, exact: true })).toBeVisible();
    }
  } else {
    await page.setViewportSize({ width: 1440, height: 900 });
    const lateral = page.getByRole('complementary', { name: 'Resumo em tempo real do contracheque' });
    await expect(lateral).toContainText(valor);
    for (const nome of ['Salvar', 'PDF', 'Excel', 'Contracheques', 'Limpar']) {
      await expect(lateral.getByRole('button', { name: nome })).toBeVisible();
    }
    const download = page.waitForEvent('download');
    await lateral.getByRole('button', { name: 'PDF' }).click();
    expect((await download).suggestedFilename()).toMatch(/\.pdf$/);
  }
});

const modeMenu = (page: Page) => page.getByRole('navigation', { name: 'Modo de simulação' });

test('o seletor alterna entre as telas no mesmo órgão com os mesmos campos e totais', async ({ page }) => {
  await openQuick(page, 'tst');
  await page.getByLabel('Mês da folha').selectOption('02');
  await chooseQuickCareer(page, 'tecnico', 'A1');
  await activityField(page).selectOption('gas');
  await activityPss(page).uncheck();
  await page.getByLabel('Por título').selectOption({ label: 'Mestrado' });
  await answerField(page, 'rpc').check();
  await answerField(page, 'nao_sei').check();
  const totals = await quickTotals(page);
  const captures = process.env.QUICK_MODE_SCREENSHOTS;
  const width = page.viewportSize()?.width;
  if (captures) {
    await page.locator('[data-quick-scroll]').evaluate(scroll => { scroll.scrollTop = 0; });
    await page.evaluate(() => window.scrollTo(0, 0));
    await page.screenshot({ path: `${captures}/simulacao-rapida-${width}px.png` });
  }

  await modeMenu(page).getByRole('link', { name: 'Avançada' }).click();
  await expect(page).toHaveURL(/\/simulador\/tst$/);
  await expect(page.getByLabel('Mês da folha')).toHaveValue('FEVEREIRO');
  await expect(page.locator('[data-calculator-header]')).toHaveCSS('position', 'static');
  await expect(page.locator('[data-calculator-header]')).toContainText('Avançada');
  await expect(page.getByRole('combobox', { name: 'Buscar na calculadora' })).toBeVisible();
  if (captures) {
    await expect(page.getByText(totals[2], { exact: true }).filter({ visible: true }).first()).toBeVisible();
    await page.screenshot({ path: `${captures}/simulacao-avancada-${width}px.png` });
  }
  await irPara(page, 'Resultado');
  for (const [index, label] of fullTotals.entries()) await expect(fullTotal(page, label)).toHaveText(totals[index]);

  await modeMenu(page).getByRole('link', { name: 'Rápida' }).click();
  await expect(page).toHaveURL(/\/simulacao-rapida$/);
  await expect(orgField(page)).toHaveValue('tst');
  await expect(page.getByLabel('Mês da folha')).toHaveValue('02');
  await expect(activityField(page)).toHaveValue('gas');
  await expect(activityPss(page)).not.toBeChecked();
  await expect(answerField(page, 'nao_sei')).toBeChecked();
  expect(await quickTotals(page)).toEqual(totals);
});

test('voltar ao avançado retoma a etapa e os lançamentos e aplica mudanças da rápida', async ({ page }) => {
  await openQuick(page, 'tst');
  await chooseQuickCareer(page, 'tecnico', 'A1');
  await modeMenu(page).getByRole('link', { name: 'Avançada' }).click();
  await expect(page.getByLabel('Mês da folha')).toHaveValue('DEZEMBRO');
  await irPara(page, 'Vantagens pessoais');
  const vpni = page.getByRole('group', { name: 'Lançamento de VPNI 1' }).getByRole('textbox', { name: 'Valor (R$)' });
  await vpni.fill('1.234,00');
  await vpni.blur();
  await irPara(page, 'Observações/Notas');
  const notes = page.locator('#observacoes textarea');
  await notes.fill('Anotação particular de teste');

  await modeMenu(page).getByRole('link', { name: 'Rápida' }).click();
  await expect(page).toHaveURL(/\/simulacao-rapida$/);
  await expect(page.getByText('As parcelas extras ficam guardadas na avançada', { exact: false })).toBeVisible();
  await page.getByLabel('Dependentes para o Imposto de Renda').fill('2');
  await expect(addItems(page)).toBeVisible();
  await modeMenu(page).getByRole('link', { name: 'Avançada' }).click();
  await expect(page).toHaveURL(/\/simulador\/tst$/);
  await expect(notes).toBeVisible();
  await expect(notes).toHaveValue('Anotação particular de teste');
  expect(await page.evaluate(() => JSON.stringify(window.history.state))).not.toContain('Anotação particular de teste');
  await irPara(page, 'Vantagens pessoais');
  await expect(vpni).toHaveValue('1.234,00');
  await irPara(page, 'Imposto de Renda');
  await expect(page.getByLabel('Dependentes (IR)', { exact: true })).toHaveValue('2');
});

const widths = [
  { width: 320, height: 680 }, { width: 390, height: 844 },
  { width: 768, height: 900 }, { width: 1280, height: 900 },
] as const;

for (const viewport of widths) {
  test(`líquido visível e controles livres em ${viewport.width} px`, async ({ page }, info) => {
    test.skip((viewport.width < 1024) !== (info.project.name === 'celular'), 'Usa o perfil de navegador da largura testada.');
    await page.setViewportSize(viewport);
    await openQuick(page, 'tst');
    await chooseQuickCareer(page, 'analista', 'C13');
    await answerField(page, 'nao_sei').check();
    await expect(regimeNets(page)).toContainText(reais(NET_BASELINE[3].liquido.rpc));
    const resumo = viewport.width < 1280
      ? page.locator('[data-calculator-results-bar]').filter({ visible: true })
      : page.getByRole('complementary', { name: 'Resumo em tempo real do contracheque' });
    await expect(resumo).toBeInViewport();
    await semRolagemLateral(page);
    const header = page.locator('[data-calculator-header]');
    await expect(header).toHaveCSS('position', 'static');
    await expect(header.getByRole('navigation', { name: 'Modo de simulação' })).toBeVisible();
    expect(await page.locator('[data-quick-scroll]').evaluate(element => element.scrollWidth - element.clientWidth)).toBeLessThanOrEqual(0);

    const form = page.getByRole('form', { name: 'Dados da simulação' });
    const covered = await page.locator('main').evaluate((main) => {
      const controls = [...main.querySelectorAll<HTMLElement>('form select, form input, form button, a')]
        .filter(control => control.checkVisibility() && !control.matches(':disabled'));
      return controls.flatMap(control => {
        control.scrollIntoView({ block: 'center', behavior: 'instant' });
        const { left, top, width, height } = control.getBoundingClientRect();
        const hit = document.elementFromPoint(left + width / 2, top + height / 2);
        return hit && control.contains(hit) ? [] : [control.id || control.textContent?.trim()];
      });
    });
    expect(covered).toEqual([]);
    if (viewport.width < 1024) await expect(resumo).toBeInViewport();
    await expect(form).toMatchAriaSnapshot(`
      - form "Dados da simulação":
        - combobox "Órgão"
        - combobox "Mês da folha"
        - combobox "Ano da folha"
        - combobox "Cargo"
        - combobox "Classe e padrão"
        - combobox "Função ou cargo em comissão"
        - combobox "Gratificação de atividade"
        - group "Adicional de qualificação":
          - combobox "Por título"
          - combobox "Por treinamento"
        - spinbutton "Dependentes para o Imposto de Renda"
        - region "Regime previdenciário":
          - heading "Regime previdenciário" [level=2]
          - group "Como é a sua contribuição para a previdência (PSS)?":
            - radio "Sem limite do teto do INSS"
            - radio "Limitada ao teto do INSS"
            - radio "Não sei" [checked]
    `);
    const keyboardOrder = [
      'Órgão', 'Mês da folha', 'Ano da folha', 'Cargo', 'Classe e padrão',
      'Função ou cargo em comissão', 'Gratificação de atividade', 'Por título', 'Por treinamento', 'Dependentes para o Imposto de Renda',
    ];
    await orgField(page).focus();
    for (const [index, label] of keyboardOrder.entries()) {
      if (index > 0) await page.keyboard.press('Tab');
      await expect(form.getByLabel(label, { exact: true })).toBeFocused();
    }
    await answerField(page, 'nao_sei').focus();
    await page.keyboard.press('ArrowUp');
    await expect(answerField(page, 'rpc')).toBeChecked();
    await expect(netValue(page)).toHaveText(reais(NET_BASELINE[3].liquido.rpc));
    await page.keyboard.press('Tab');
    await expect(page.getByLabel('Atalhos diretos para o simulador avançado').getByRole('link').first()).toBeFocused();
    if (viewport.width < 1024) {
      await expect(resumo).toBeInViewport();
    }

    if (process.env.QUICK_SCREENSHOTS && viewport.width === (info.project.name === 'celular' ? 390 : 1280)) {
      if (viewport.width === 1280) await page.setViewportSize({ width: 1280, height: 1100 });
      await answerField(page, 'nao_sei').check();
      await expect(net(page)).toContainText(reais(NET_BASELINE[3].liquido.antigo));
      await page.locator('[data-quick-scroll]').evaluate(element => { element.scrollTop = 0; });
      await page.evaluate(() => {
        if (document.activeElement instanceof HTMLElement) document.activeElement.blur();
        window.scrollTo(0, 0);
      });
      await page.screenshot({ path: `${process.env.QUICK_SCREENSHOTS}/simulacao-rapida-${viewport.width}px.png` });
      if (viewport.width === 390) {
        await page.getByLabel('Atalhos diretos para o simulador avançado').evaluate(element => element.scrollIntoView());
        await page.screenshot({ path: `${process.env.QUICK_SCREENSHOTS}/simulacao-rapida-390px-atalhos.png` });
      }
    }
  });
}

const DRAFT_KEY = 'sds_calculator_tab_draft_v1';
const QUICK_DRAFT_KEY = 'sds_quick_simulation_tab_draft_v1';
const draftItem = (page: Page, key: string) => page.evaluate(storageKey => sessionStorage.getItem(storageKey), key);
const bondField = (page: Page) => page.getByLabel('Vínculo funcional', { exact: true });
const advancedFunctionField = (page: Page) => page.locator('#dados-principais select[id$="-funcao"]');
const vpniField = (page: Page) =>
  page.getByRole('group', { name: 'Lançamento de VPNI 1' }).getByRole('textbox', { name: 'Valor (R$)' });

async function openAdvanced(page: Page, slug = 'tst', opcoes: { catalogoCompleto?: boolean } = {}) {
  if (useFixture) await mockDatabase(page, slug, [], opcoes);
  await page.clock.setFixedTime(dataFixa);
  await page.goto(`/simulador/${slug}`, { waitUntil: 'domcontentloaded' });
  await expect(page.getByLabel('Mês da folha')).toHaveValue('DEZEMBRO');
  await expect(page.getByLabel('Ano da folha')).toHaveValue('2026');
}

async function esperarLiquidoAvancado(page: Page, valor: number) {
  const esperado = reais(valor).replace(/\u00a0/g, ' ');
  // A rápida usa o mesmo rótulo: espera a avançada assumir a tela.
  await expect(page.locator('[data-quick-scroll]')).toHaveCount(0);
  await expect(async () => {
    const visivel = await page.getByText('Líquido do contracheque', { exact: true }).filter({ visible: true }).first()
      .locator('xpath=following-sibling::*[1]').innerText();
    expect(visivel.replace(/\u00a0/g, ' ')).toBe(esperado);
  }).toPass({ timeout: 15_000 });
}

test('falha 1: vindo de cargo em comissão sem vínculo no TST, escolher Analista C13 muda o vínculo e dá R$ 17.734,91 nos dois modos', async ({ page }) => {
  await openAdvanced(page, 'tst');
  await irPara(page, 'Dados básicos');
  await bondField(page).selectOption('exclusive_cj');
  await advancedFunctionField(page).selectOption('cj1');
  await esperarLiquidoAvancado(page, 8798.11);

  await modeMenu(page).getByRole('link', { name: 'Rápida' }).click();
  await expect(page).toHaveURL(/\/simulacao-rapida$/);
  await expect(page.getByText('A simulação rápida calcula apenas como servidor efetivo.', { exact: false })).toBeVisible();
  await chooseQuickCareer(page, 'analista', 'C13');
  await page.getByLabel('Função ou cargo em comissão').selectOption('0');
  await expect(netValue(page)).toHaveText(reais(17734.91));

  await modeMenu(page).getByRole('link', { name: 'Avançada' }).click();
  await expect(page).toHaveURL(/\/simulador\/tst$/);
  await expect(bondField(page)).toHaveValue('career');
  await expect(page.getByLabel('Cargo', { exact: true })).toHaveValue('analista');
  await expect(page.getByLabel('Classe/Padrão')).toHaveValue('C13');
  await expect(advancedFunctionField(page)).toHaveValue('0');
  await esperarLiquidoAvancado(page, 17734.91);
});

test('falha 1: vindo de cargo em comissão sem vínculo no TST, verba exclusiva (VPNI) é preservada ao escolher Analista C13', async ({ page }) => {
  await openAdvanced(page, 'tst');
  await irPara(page, 'Vantagens pessoais');
  await vpniField(page).fill('1.234,00');
  await vpniField(page).blur();
  await irPara(page, 'Dados básicos');
  await bondField(page).selectOption('exclusive_cj');
  await advancedFunctionField(page).selectOption('cj1');
  await esperarLiquidoAvancado(page, 8798.11);

  await modeMenu(page).getByRole('link', { name: 'Rápida' }).click();
  await expect(page).toHaveURL(/\/simulacao-rapida$/);
  await expect(page.getByText('A simulação rápida calcula apenas como servidor efetivo.', { exact: false })).toBeVisible();
  await chooseQuickCareer(page, 'analista', 'C13');
  await page.getByLabel('Função ou cargo em comissão').selectOption('0');
  await expect(netValue(page)).toHaveText(reais(17734.91));

  await modeMenu(page).getByRole('link', { name: 'Avançada' }).click();
  await expect(page).toHaveURL(/\/simulador\/tst$/);
  await expect(bondField(page)).toHaveValue('career');
  await expect(page.getByLabel('Cargo', { exact: true })).toHaveValue('analista');
  await expect(page.getByLabel('Classe/Padrão')).toHaveValue('C13');
  await expect(advancedFunctionField(page)).toHaveValue('0');
  await esperarLiquidoAvancado(page, 18481.95);
  await irPara(page, 'Vantagens pessoais');
  await expect(vpniField(page)).toHaveValue('1.234,00');
});

test('falha 1: sem escolher cargo na rápida após vínculo não efetivo mantém o avançado; vale também para externo no PJU e no MPU', async ({ page }) => {
  await openAdvanced(page, 'tst');
  await irPara(page, 'Dados básicos');
  await bondField(page).selectOption('exclusive_cj');
  await advancedFunctionField(page).selectOption('cj1');
  await esperarLiquidoAvancado(page, 8798.11);

  await modeMenu(page).getByRole('link', { name: 'Rápida' }).click();
  await expect(page.getByText('muda para servidor efetivo', { exact: false })).toBeVisible();
  await modeMenu(page).getByRole('link', { name: 'Avançada' }).click();
  await expect(bondField(page)).toHaveValue('exclusive_cj');
  await expect(advancedFunctionField(page)).toHaveValue('cj1');
  await esperarLiquidoAvancado(page, 8798.11);

  // Externo no PJU
  await bondField(page).selectOption('external');
  await advancedFunctionField(page).selectOption('cj1');
  await page.getByLabel('Opção de remuneração do CJ', { exact: true }).selectOption('full');
  await irPara(page, 'Previdência e abono');
  await page.locator('#regime-previdenciario').getByLabel('Regime previdenciário', { exact: true }).selectOption('rgps');
  const pssMensal = page.getByLabel('Contribuição previdenciária mensal nesta folha', { exact: true });
  await pssMensal.fill('0');
  await pssMensal.blur();

  await modeMenu(page).getByRole('link', { name: 'Rápida' }).click();
  await expect(page.getByText('muda para servidor efetivo', { exact: false })).toBeVisible();
  await modeMenu(page).getByRole('link', { name: 'Avançada' }).click();
  await expect(page).toHaveURL(/\/simulador\/tst$/);
  await irPara(page, 'Dados básicos');
  await expect(bondField(page)).toHaveValue('external');
  await expect(advancedFunctionField(page)).toHaveValue('cj1');

  await modeMenu(page).getByRole('link', { name: 'Rápida' }).click();
  await chooseQuickCareer(page, 'analista', 'C13');
  await expect(netValue(page)).toHaveText(reais(17734.91));
  await modeMenu(page).getByRole('link', { name: 'Avançada' }).click();
  await expect(bondField(page)).toHaveValue('career');
  await expect(page.getByLabel('Cargo', { exact: true })).toHaveValue('analista');
  await expect(page.getByLabel('Classe/Padrão')).toHaveValue('C13');
  await expect(advancedFunctionField(page)).toHaveValue('0');
  await esperarLiquidoAvancado(page, 17734.91);
});

test('falha 1: externo no MPU mantém o vínculo sem cargo e muda para efetivo ao escolher cargo na rápida', async ({ page }) => {
  await openAdvanced(page, 'mpu');
  await irPara(page, 'Dados básicos');
  await bondField(page).selectOption('external');
  await advancedFunctionField(page).selectOption('cc1');
  await page.getByLabel('Opção de remuneração do CC/CNE', { exact: true }).selectOption('full');
  await irPara(page, 'Previdência e abono');
  await page.locator('#regime-previdenciario').getByLabel('Regime previdenciário', { exact: true }).selectOption('rgps');
  const pssMensal = page.getByLabel('Contribuição previdenciária mensal nesta folha', { exact: true });
  await pssMensal.fill('0');
  await pssMensal.blur();

  await modeMenu(page).getByRole('link', { name: 'Rápida' }).click();
  await expect(page.getByText('muda para servidor efetivo', { exact: false })).toBeVisible();
  await modeMenu(page).getByRole('link', { name: 'Avançada' }).click();
  await irPara(page, 'Dados básicos');
  await expect(bondField(page)).toHaveValue('external');
  await expect(advancedFunctionField(page)).toHaveValue('cc1');

  await modeMenu(page).getByRole('link', { name: 'Rápida' }).click();
  await chooseQuickCareer(page, 'analista', 'C13');
  const esperado = (await netValue(page).innerText()).replace(/\u00a0/g, ' ');
  await modeMenu(page).getByRole('link', { name: 'Avançada' }).click();
  await expect(bondField(page)).toHaveValue('career');
  await expect(page.getByLabel('Cargo', { exact: true })).toHaveValue('analista');
  await expect(page.getByLabel('Classe/Padrão')).toHaveValue('C13');
  await expect(advancedFunctionField(page)).toHaveValue('0');
  await expect(async () => {
    const visivel = await page.getByText('Líquido do contracheque', { exact: true }).filter({ visible: true }).first()
      .locator('xpath=following-sibling::*[1]').innerText();
    expect(visivel.replace(/\u00a0/g, ' ')).toBe(esperado);
  }).toPass({ timeout: 15_000 });
});

test('falha 2: voltar da rápida para o avançado grava o rascunho e mantém a VPNI ao recarregar', async ({ page }) => {
  await openAdvanced(page, 'tst');
  await irPara(page, 'Dados básicos');
  await page.getByLabel('Cargo', { exact: true }).selectOption('analista');
  await page.getByLabel('Classe/Padrão').selectOption('C13');
  await irPara(page, 'Vantagens pessoais');
  await vpniField(page).fill('1.234,00');
  await vpniField(page).blur();
  await esperarLiquidoAvancado(page, 18481.95);

  await modeMenu(page).getByRole('link', { name: 'Rápida' }).click();
  await expect(netValue(page)).toHaveText(reais(17734.91));
  await modeMenu(page).getByRole('link', { name: 'Avançada' }).click();
  await expect(page).toHaveURL(/\/simulador\/tst$/);
  await expect(page.getByRole('heading', { name: 'Vantagens pessoais', level: 2, exact: true })).toBeVisible();
  await esperarLiquidoAvancado(page, 18481.95);

  await page.reload();
  await expect(page.getByRole('heading', { name: 'Vantagens pessoais', level: 2, exact: true })).toBeVisible();
  await expect(vpniField(page)).toHaveValue('1.234,00');
  await esperarLiquidoAvancado(page, 18481.95);
});

test('falha 2: abrir em branco ou pelo comparador continua sem criar rascunho sozinho', async ({ page }) => {
  if (useFixture) await mockDatabase(page, 'tst', [], { catalogoCompleto: true });
  await page.clock.setFixedTime(dataFixa);
  await page.goto('/simulador/tst', { waitUntil: 'domcontentloaded' });
  await expect(page.getByLabel('Mês da folha')).toHaveValue('DEZEMBRO');
  expect(await draftItem(page, DRAFT_KEY)).toBeNull();

  await page.goto('/comparar', { waitUntil: 'domcontentloaded' });
  const abrir = page.getByRole('link', { name: /Abrir .* no simulador/ }).first();
  await expect(abrir).toBeVisible();
  await abrir.click();
  await expect(page).toHaveURL(/\/simulador\//);
  await expect(page.getByLabel('Mês da folha')).toBeVisible();
  expect(await draftItem(page, DRAFT_KEY)).toBeNull();
});

test('falha 3a: recarregar, voltar e avançar mantêm a rápida; link do site começa em branco', async ({ page }) => {
  await openQuick(page, 'tst');
  await expect(page.getByText('INSS significa Instituto Nacional do Seguro Social.')).toHaveCount(0);
  await chooseQuickCareer(page, 'analista', 'C13');
  await page.getByLabel('Função ou cargo em comissão').selectOption('fc1');
  await page.getByLabel('Dependentes para o Imposto de Renda').fill('2');
  await answerField(page, 'rpc').check();
  const totals = await quickTotals(page);

  await page.reload();
  await expect(orgField(page)).toHaveValue('tst');
  await expect(page.getByLabel('Cargo', { exact: true })).toHaveValue('analista');
  await expect(page.getByLabel('Classe e padrão')).toHaveValue('C13');
  await expect(page.getByLabel('Função ou cargo em comissão')).toHaveValue('fc1');
  await expect(page.getByLabel('Dependentes para o Imposto de Renda')).toHaveValue('2');
  await expect(answerField(page, 'rpc')).toBeChecked();
  expect(await quickTotals(page)).toEqual(totals);

  await page.getByLabel('Menu do site').click();
  await page.getByRole('navigation', { name: 'Navegação do site' }).getByRole('link', { name: 'Quem Somos' }).click();
  await expect(page).toHaveURL(/\/quem-somos$/);
  await page.goBack();
  await expect(page).toHaveURL(/\/simulacao-rapida$/);
  await expect(orgField(page)).toHaveValue('tst');
  expect(await quickTotals(page)).toEqual(totals);

  await page.goForward();
  await expect(page).toHaveURL(/\/quem-somos$/);
  await page.goBack();
  await expect(orgField(page)).toHaveValue('tst');
  expect(await quickTotals(page)).toEqual(totals);

  await page.getByLabel('Menu do site').click();
  await page.getByRole('navigation', { name: 'Navegação do site' }).getByRole('link', { name: 'Início' }).click();
  await expect(page).toHaveURL(/\/$/);
  await page.locator('main').getByRole('link', { name: /^Escolher: Justiça do Trabalho/ }).click();
  await expect(page).toHaveURL(/\/simulacao-rapida\?orgao=tst$/);
  await expect(orgField(page)).toHaveValue('tst');
  await expect(netValue(page)).toHaveCount(0);
});

test('falha 3b: voltar do avançado mantém a rápida, preserva VPNI e aplica campo comum alterado por último', async ({ page }) => {
  await openQuick(page, 'tst');
  await expect(page.getByText('INSS significa Instituto Nacional do Seguro Social.')).toHaveCount(0);
  await chooseQuickCareer(page, 'analista', 'C13');
  await expect(netValue(page)).toHaveText(reais(17734.91));

  await addItems(page).click();
  await expect(page).toHaveURL(/\/simulador\/tst$/);
  await irPara(page, 'Vantagens pessoais');
  await vpniField(page).fill('1.234,00');
  await vpniField(page).blur();
  await esperarLiquidoAvancado(page, 18481.95);

  await page.goBack();
  await expect(page).toHaveURL(/\/simulacao-rapida$/);
  await expect(orgField(page)).toHaveValue('tst');
  await expect(page.getByLabel('Cargo', { exact: true })).toHaveValue('analista');
  await expect(page.getByLabel('Classe e padrão')).toHaveValue('C13');
  await expect(netValue(page)).toHaveText(reais(17734.91));

  await modeMenu(page).getByRole('link', { name: 'Avançada' }).click();
  await expect(page).toHaveURL(/\/simulador\/tst$/);
  await expect(page.getByRole('heading', { name: 'Vantagens pessoais', level: 2, exact: true })).toBeVisible();
  await expect(vpniField(page)).toHaveValue('1.234,00');
  await esperarLiquidoAvancado(page, 18481.95);

  // Muda campo comum no avançado e volta pelo navegador: vale o preenchido por último.
  await irPara(page, 'Dados básicos');
  await page.getByLabel('Cargo', { exact: true }).selectOption('tecnico');
  await page.getByLabel('Classe/Padrão').selectOption('C13');
  await irPara(page, 'Previdência e abono');
  await answerField(page, 'rpc').check();
  await page.goBack();
  await expect(page).toHaveURL(/\/simulacao-rapida$/);
  await expect(page.getByLabel('Cargo', { exact: true })).toHaveValue('tecnico');
  await expect(page.getByLabel('Classe e padrão')).toHaveValue('C13');
  await expect(answerField(page, 'rpc')).toBeChecked();
  await expect(netValue(page)).toHaveText(reais(12695.67));
});

test('falha 3c: avançado com VPNI, ir para Rápido, recarregar e voltar mantém a VPNI e o líquido', async ({ page }) => {
  await openAdvanced(page, 'tst');
  await irPara(page, 'Dados básicos');
  await page.getByLabel('Cargo', { exact: true }).selectOption('analista');
  await page.getByLabel('Classe/Padrão').selectOption('C13');
  await irPara(page, 'Vantagens pessoais');
  await vpniField(page).fill('1.234,00');
  await vpniField(page).blur();
  await esperarLiquidoAvancado(page, 18481.95);

  await modeMenu(page).getByRole('link', { name: 'Rápida' }).click();
  await expect(netValue(page)).toHaveText(reais(17734.91));
  await page.reload();
  await expect(orgField(page)).toHaveValue('tst');
  await expect(page.getByLabel('Cargo', { exact: true })).toHaveValue('analista');
  await expect(page.getByLabel('Classe e padrão')).toHaveValue('C13');
  await expect(netValue(page)).toHaveText(reais(17734.91));

  await modeMenu(page).getByRole('link', { name: 'Avançada' }).click();
  await expect(page).toHaveURL(/\/simulador\/tst$/);
  await expect(page.getByRole('heading', { name: 'Vantagens pessoais', level: 2, exact: true })).toBeVisible();
  await expect(vpniField(page)).toHaveValue('1.234,00');
  await esperarLiquidoAvancado(page, 18481.95);
});

test('trocar de órgão na rápida não leva lançamentos exclusivos de outro órgão', async ({ page }) => {
  test.skip(!useFixture, 'Usa o catálogo completo congelado para trocar entre TST e JMU.');
  await openAdvanced(page, 'tst', { catalogoCompleto: true });
  await irPara(page, 'Dados básicos');
  await page.getByLabel('Cargo', { exact: true }).selectOption('analista');
  await page.getByLabel('Classe/Padrão').selectOption('C13');
  await irPara(page, 'Vantagens pessoais');
  await vpniField(page).fill('1.234,00');
  await vpniField(page).blur();
  await esperarLiquidoAvancado(page, 18481.95);

  await modeMenu(page).getByRole('link', { name: 'Rápida' }).click();
  await orgField(page).selectOption('jmu');
  await chooseQuickCareer(page, 'analista', 'C13');
  const esperado = (await netValue(page).innerText()).replace(/\u00a0/g, ' ');
  await modeMenu(page).getByRole('link', { name: 'Avançada' }).click();
  await expect(page).toHaveURL(/\/simulador\/jmu$/);
  await expect(async () => {
    const visivel = await page.getByText('Líquido do contracheque', { exact: true }).filter({ visible: true }).first()
      .locator('xpath=following-sibling::*[1]').innerText();
    expect(visivel.replace(/\u00a0/g, ' ')).toBe(esperado);
  }).toPass({ timeout: 15_000 });
  await irPara(page, 'Vantagens pessoais');
  await expect(vpniField(page)).toHaveValue('0,00');
});

test('saída, broadcast de outra aba e troca de conta apagam o rascunho da rápida', async ({ page, context }) => {
  test.skip(!useFixture, 'Usa sessões fictícias.');
  await mockDatabase(page, 'tst');
  await page.clock.setFixedTime(dataFixa);
  await page.goto('/acesso?redirect=%2Fsimulador%2Ftst');
  await page.getByLabel('Email', { exact: false }).first().fill('pessoa@example.invalid');
  await page.getByLabel('Senha', { exact: false }).first().fill('senha-ficticia');
  await page.locator('form').getByRole('button', { name: /Entrar/ }).click();
  await expect(page).toHaveURL(/\/simulador\/tst$/);
  await modeMenu(page).getByRole('link', { name: 'Rápida' }).click();
  await expect(page).toHaveURL(/\/simulacao-rapida$/);

  await orgField(page).selectOption('tst');
  await chooseQuickCareer(page, 'analista', 'C13');
  await expect(netValue(page)).toHaveText(reais(17734.91));
  const daContaA = (await draftItem(page, QUICK_DRAFT_KEY))!;
  expect(daContaA).not.toBeNull();
  expect(daContaA).not.toContain('14000000');

  // Broadcast de logout em outra aba limpa a rápida e o rascunho.
  const outraAba = await context.newPage();
  await outraAba.goto('/privacidade');
  await outraAba.evaluate(() => {
    const canal = new BroadcastChannel('sds_auth_session_v1');
    canal.postMessage({ reason: 'logout' });
  });
  await expect.poll(() => draftItem(page, QUICK_DRAFT_KEY)).toBeNull();
  await expect(orgField(page)).toHaveValue('');
  await outraAba.close();

  // Sair pela Minha Área também apaga as duas chaves.
  await orgField(page).selectOption('tst');
  await chooseQuickCareer(page, 'analista', 'C13');
  await expect(netValue(page)).toHaveText(reais(17734.91));
  await modeMenu(page).getByRole('link', { name: 'Avançada' }).click();
  await expect(page).toHaveURL(/\/simulador\/tst$/);
  await page.goto('/minha-area');
  await page.getByRole('button', { name: 'Sair' }).click();
  await expect(page).toHaveURL(/\/acesso/);
  expect(await draftItem(page, QUICK_DRAFT_KEY)).toBeNull();
  expect(await draftItem(page, DRAFT_KEY)).toBeNull();

  // Rascunho da conta A não abre para visitante nem para conta B.
  for (const outra of [null, 'outra@example.invalid']) {
    if (outra) {
      await page.goto('/acesso?redirect=%2Fsimulador%2Ftst');
      await page.getByLabel('Email', { exact: false }).first().fill(outra);
      await page.getByLabel('Senha', { exact: false }).first().fill('senha-ficticia');
      await page.locator('form').getByRole('button', { name: /Entrar/ }).click();
      await expect(page).toHaveURL(/\/simulador\/tst$/);
    }
    await page.goto('/simulacao-rapida');
    await page.evaluate(([chave, valor]) => sessionStorage.setItem(chave, valor), [QUICK_DRAFT_KEY, daContaA]);
    await page.reload();
    await expect(orgField(page)).toBeEnabled();
    await expect(orgField(page)).toHaveValue('');
    await expect(netValue(page)).toHaveCount(0);
    await expect.poll(() => draftItem(page, QUICK_DRAFT_KEY)).toBeNull();
  }
});

test('com sessionStorage bloqueado, rápida e avançada seguem funcionando e mantêm a VPNI na sessão', async ({ page }) => {
  await page.addInitScript(() => {
    const bloquear = (original: (...args: any[]) => any) => function (this: Storage, ...args: any[]) {
      if (this === window.sessionStorage) throw new DOMException('bloqueado', 'QuotaExceededError');
      return original.apply(this, args);
    };
    Storage.prototype.setItem = bloquear(Storage.prototype.setItem);
    Storage.prototype.getItem = bloquear(Storage.prototype.getItem);
    Storage.prototype.removeItem = bloquear(Storage.prototype.removeItem);
  });
  await openQuick(page, 'tst');
  await expect(page.getByText('INSS significa Instituto Nacional do Seguro Social.')).toHaveCount(0);
  await chooseQuickCareer(page, 'analista', 'C13');
  await expect(netValue(page)).toHaveText(reais(17734.91));
  await addItems(page).click();
  await expect(page).toHaveURL(/\/simulador\/tst$/);
  await esperarLiquidoAvancado(page, 17734.91);
  await irPara(page, 'Vantagens pessoais');
  await vpniField(page).fill('1.234,00');
  await vpniField(page).blur();
  await esperarLiquidoAvancado(page, 18481.95);
  await modeMenu(page).getByRole('link', { name: 'Rápida' }).click();
  await expect(netValue(page)).toHaveText(reais(17734.91));
  await modeMenu(page).getByRole('link', { name: 'Avançada' }).click();
  await expect(page.getByRole('heading', { name: 'Vantagens pessoais', level: 2, exact: true })).toBeVisible();
  await esperarLiquidoAvancado(page, 18481.95);
});

test('ajuste 1a: voltar após duas trocas mantém o preenchimento mais recente do avançado', async ({ page }) => {
  await openAdvanced(page, 'tst');
  await irPara(page, 'Dados básicos');
  await page.getByLabel('Cargo', { exact: true }).selectOption('analista');
  await page.getByLabel('Classe/Padrão').selectOption('C13');
  await irPara(page, 'Vantagens pessoais');
  await vpniField(page).fill('1.234,00');
  await vpniField(page).blur();
  await esperarLiquidoAvancado(page, 18481.95);

  await modeMenu(page).getByRole('link', { name: 'Rápida' }).click();
  await expect(page).toHaveURL(/\/simulacao-rapida$/);
  await expect(netValue(page)).toHaveText(reais(17734.91));

  await modeMenu(page).getByRole('link', { name: 'Avançada' }).click();
  await expect(page).toHaveURL(/\/simulador\/tst$/);
  await irPara(page, 'Dados básicos');
  await page.getByLabel('Cargo', { exact: true }).selectOption('tecnico');
  await page.getByLabel('Classe/Padrão').selectOption('C13');
  await irPara(page, 'Vantagens pessoais');
  await vpniField(page).fill('2.000,00');
  await vpniField(page).blur();
  await esperarLiquidoAvancado(page, 13251.81);

  await page.goBack();
  await expect(page).toHaveURL(/\/simulacao-rapida$/);
  await expect(page.getByLabel('Cargo', { exact: true })).toHaveValue('tecnico');
  await expect(page.getByLabel('Classe e padrão')).toHaveValue('C13');

  await modeMenu(page).getByRole('link', { name: 'Avançada' }).click();
  await expect(page).toHaveURL(/\/simulador\/tst$/);
  await irPara(page, 'Vantagens pessoais');
  await expect(vpniField(page)).toHaveValue('2.000,00');
  await esperarLiquidoAvancado(page, 13251.81);
});

test('ajuste 1b: voltar após editar dependentes na rápida mantém os 3 dependentes e o líquido', async ({ page }) => {
  await openAdvanced(page, 'tst');
  await irPara(page, 'Dados básicos');
  await page.getByLabel('Cargo', { exact: true }).selectOption('analista');
  await page.getByLabel('Classe/Padrão').selectOption('C13');
  await esperarLiquidoAvancado(page, 17734.91);

  await modeMenu(page).getByRole('link', { name: 'Rápida' }).click();
  await expect(page).toHaveURL(/\/simulacao-rapida$/);
  await expect(netValue(page)).toHaveText(reais(17734.91));
  await page.getByLabel('Dependentes para o Imposto de Renda').fill('3');
  await expect(netValue(page)).toHaveText(reais(17891.33));

  await modeMenu(page).getByRole('link', { name: 'Avançada' }).click();
  await expect(page).toHaveURL(/\/simulador\/tst$/);
  await esperarLiquidoAvancado(page, 17891.33);

  await page.goBack();
  await expect(page).toHaveURL(/\/simulacao-rapida$/);
  await expect(page.getByLabel('Dependentes para o Imposto de Renda')).toHaveValue('3');
  await expect(netValue(page)).toHaveText(reais(17891.33));
});

test('ajuste 2: trocar de órgão na rápida e voltar ao original retoma verbas e aviso', async ({ page }) => {
  test.skip(!useFixture, 'Usa o catálogo completo congelado para trocar entre TST e JMU.');
  await openAdvanced(page, 'tst', { catalogoCompleto: true });
  await irPara(page, 'Dados básicos');
  await page.getByLabel('Cargo', { exact: true }).selectOption('analista');
  await page.getByLabel('Classe/Padrão').selectOption('C13');
  await irPara(page, 'Vantagens pessoais');
  await vpniField(page).fill('1.234,00');
  await vpniField(page).blur();
  await esperarLiquidoAvancado(page, 18481.95);

  await modeMenu(page).getByRole('link', { name: 'Rápida' }).click();
  await expect(page.getByText('As parcelas extras ficam guardadas na avançada', { exact: false })).toBeVisible();
  await orgField(page).selectOption('jmu');
  await expect(page.getByText('As parcelas extras ficam guardadas na avançada', { exact: false })).toHaveCount(0);

  await orgField(page).selectOption('tst');
  await expect(page.getByText('As parcelas extras ficam guardadas na avançada', { exact: false })).toBeVisible();
  await chooseQuickCareer(page, 'analista', 'C13');
  await expect(netValue(page)).toHaveText(reais(17734.91));

  // Também depois de recarregar a rápida.
  await page.reload();
  await expect(orgField(page)).toHaveValue('tst');
  await expect(page.getByText('As parcelas extras ficam guardadas na avançada', { exact: false })).toBeVisible();
  await expect(netValue(page)).toHaveText(reais(17734.91));

  await modeMenu(page).getByRole('link', { name: 'Avançada' }).click();
  await expect(page).toHaveURL(/\/simulador\/tst$/);
  await esperarLiquidoAvancado(page, 18481.95);
  await irPara(page, 'Vantagens pessoais');
  await expect(vpniField(page)).toHaveValue('1.234,00');
});

/** No celular, as ações ficam atrás de "Ações". */
async function acionar(page: Page, nome: 'Salvar' | 'Contracheques' | 'Limpar') {
  const exportar = page.getByRole('button', { name: 'Ações', exact: true });
  if (await exportar.isVisible() && await exportar.getAttribute('aria-expanded') === 'false') await exportar.click();
  await page.locator('[data-calculator-results-bar], aside').getByRole('button', { name: nome, exact: true }).filter({ visible: true }).first().click();
}

test('ajuste 3: Apagar rascunho e Limpar apagam também o rascunho da rápida', async ({ page }) => {
  await openQuick(page, 'tst');
  await expect(page.getByText('INSS significa Instituto Nacional do Seguro Social.')).toHaveCount(0);
  await chooseQuickCareer(page, 'analista', 'C13');
  await expect(netValue(page)).toHaveText(reais(17734.91));
  await addItems(page).click();
  await expect(page).toHaveURL(/\/simulador\/tst$/);
  await esperarLiquidoAvancado(page, 17734.91);
  expect(await draftItem(page, QUICK_DRAFT_KEY)).not.toBeNull();

  // Testa "Limpar"
  page.once('dialog', dialog => dialog.accept());
  await acionar(page, 'Limpar');
  await expect.poll(() => draftItem(page, QUICK_DRAFT_KEY)).toBeNull();
  await page.goBack();
  await expect(page).toHaveURL(/\/simulacao-rapida$/);
  await expect(orgField(page)).toHaveValue('');

  // Testa "Apagar rascunho" após recarregar o avançado
  await orgField(page).selectOption('tst');
  await chooseQuickCareer(page, 'analista', 'C13');
  await expect(netValue(page)).toHaveText(reais(17734.91));
  await addItems(page).click();
  await expect(page).toHaveURL(/\/simulador\/tst$/);
  await esperarLiquidoAvancado(page, 17734.91);
  expect(await draftItem(page, QUICK_DRAFT_KEY)).not.toBeNull();

  await page.reload();
  await expect(page.getByRole('button', { name: 'Apagar rascunho' })).toBeVisible();
  page.once('dialog', dialog => dialog.accept());
  await page.getByRole('button', { name: 'Apagar rascunho' }).click();
  await expect.poll(() => draftItem(page, QUICK_DRAFT_KEY)).toBeNull();
});

test('ponto 2: Limpar e Apagar rascunho descartam a visita em memória ao voltar', async ({ page }) => {
  await openAdvanced(page, 'tst');
  await irPara(page, 'Dados básicos');
  await page.getByLabel('Cargo', { exact: true }).selectOption('analista');
  await page.getByLabel('Classe/Padrão').selectOption('C13');
  await irPara(page, 'Vantagens pessoais');
  await vpniField(page).fill('1.234,00');
  await vpniField(page).blur();
  await esperarLiquidoAvancado(page, 18481.95);

  await modeMenu(page).getByRole('link', { name: 'Rápida' }).click();
  await expect(page).toHaveURL(/\/simulacao-rapida$/);
  await expect(netValue(page)).toHaveText(reais(17734.91));
  await expect(page.getByText('As parcelas extras ficam guardadas na avançada', { exact: false })).toBeVisible();

  await modeMenu(page).getByRole('link', { name: 'Avançada' }).click();
  await expect(page).toHaveURL(/\/simulador\/tst$/);
  await esperarLiquidoAvancado(page, 18481.95);

  page.once('dialog', dialog => dialog.accept());
  await acionar(page, 'Limpar');
  await page.goBack();
  await expect(page).toHaveURL(/\/simulacao-rapida$/);
  await expect(orgField(page)).toHaveValue('');
  await expect(page.getByText('As parcelas extras ficam guardadas na avançada', { exact: false })).toHaveCount(0);
  await expect(netValue(page)).toHaveCount(0);

  // Também com "Apagar rascunho" após recarregar o avançado.
  await orgField(page).selectOption('tst');
  await chooseQuickCareer(page, 'analista', 'C13');
  await expect(netValue(page)).toHaveText(reais(17734.91));
  await modeMenu(page).getByRole('link', { name: 'Avançada' }).click();
  await expect(page).toHaveURL(/\/simulador\/tst$/);
  await esperarLiquidoAvancado(page, 17734.91);
  await page.reload();
  await expect(page.getByRole('button', { name: 'Apagar rascunho' })).toBeVisible();
  page.once('dialog', dialog => dialog.accept());
  await page.getByRole('button', { name: 'Apagar rascunho' }).click();
  await page.goBack();
  await expect(page).toHaveURL(/\/simulacao-rapida$/);
  await expect(orgField(page)).toHaveValue('');
  await expect(page.getByText('As parcelas extras ficam guardadas na avançada', { exact: false })).toHaveCount(0);
  await expect(netValue(page)).toHaveCount(0);
});

test('ponto 2b: com sessionStorage bloqueado, Limpar também descarta a visita em memória', async ({ page }) => {
  await page.addInitScript(() => {
    const bloquear = (original: (...args: any[]) => any) => function (this: Storage, ...args: any[]) {
      if (this === window.sessionStorage) throw new DOMException('bloqueado', 'QuotaExceededError');
      return original.apply(this, args);
    };
    Storage.prototype.setItem = bloquear(Storage.prototype.setItem);
    Storage.prototype.getItem = bloquear(Storage.prototype.getItem);
    Storage.prototype.removeItem = bloquear(Storage.prototype.removeItem);
  });
  await openAdvanced(page, 'tst');
  await irPara(page, 'Dados básicos');
  await page.getByLabel('Cargo', { exact: true }).selectOption('analista');
  await page.getByLabel('Classe/Padrão').selectOption('C13');
  await irPara(page, 'Vantagens pessoais');
  await vpniField(page).fill('1.234,00');
  await vpniField(page).blur();
  await esperarLiquidoAvancado(page, 18481.95);

  await modeMenu(page).getByRole('link', { name: 'Rápida' }).click();
  await expect(page).toHaveURL(/\/simulacao-rapida$/);
  await expect(netValue(page)).toHaveText(reais(17734.91));
  await expect(page.getByText('As parcelas extras ficam guardadas na avançada', { exact: false })).toBeVisible();

  await modeMenu(page).getByRole('link', { name: 'Avançada' }).click();
  await expect(page).toHaveURL(/\/simulador\/tst$/);
  await esperarLiquidoAvancado(page, 18481.95);

  page.once('dialog', dialog => dialog.accept());
  await acionar(page, 'Limpar');
  await page.goBack();
  await expect(page).toHaveURL(/\/simulacao-rapida$/);
  await expect(orgField(page)).toHaveValue('');
  await expect(page.getByText('As parcelas extras ficam guardadas na avançada', { exact: false })).toHaveCount(0);
  await expect(netValue(page)).toHaveCount(0);
});

test('ponto 3: observações mais recentes são mantidas após voltar sem recarregar', async ({ page }) => {
  await openAdvanced(page, 'tst');
  await irPara(page, 'Dados básicos');
  await page.getByLabel('Cargo', { exact: true }).selectOption('analista');
  await page.getByLabel('Classe/Padrão').selectOption('C13');
  await esperarLiquidoAvancado(page, 17734.91);
  await irPara(page, 'Observações/Notas');
  const notes = page.locator('#observacoes textarea');
  await notes.fill('Anotação particular preservada');

  await modeMenu(page).getByRole('link', { name: 'Rápida' }).click();
  await expect(page).toHaveURL(/\/simulacao-rapida$/);
  await expect(netValue(page)).toHaveText(reais(17734.91));

  await modeMenu(page).getByRole('link', { name: 'Avançada' }).click();
  await expect(page).toHaveURL(/\/simulador\/tst$/);
  await expect(notes).toHaveValue('Anotação particular preservada');
  await irPara(page, 'Dados básicos');
  await page.getByLabel('Cargo', { exact: true }).selectOption('tecnico');
  await page.getByLabel('Classe/Padrão').selectOption('C13');
  await irPara(page, 'Vantagens pessoais');
  await vpniField(page).fill('2.000,00');
  await vpniField(page).blur();
  await esperarLiquidoAvancado(page, 13251.81);
  await irPara(page, 'Observações/Notas');
  await notes.fill('Anotação atualizada após troca');

  await page.goBack();
  await expect(page).toHaveURL(/\/simulacao-rapida$/);
  await expect(page.getByLabel('Cargo', { exact: true })).toHaveValue('tecnico');
  await expect(page.getByLabel('Classe e padrão')).toHaveValue('C13');

  await modeMenu(page).getByRole('link', { name: 'Avançada' }).click();
  await expect(page).toHaveURL(/\/simulador\/tst$/);
  await esperarLiquidoAvancado(page, 13251.81);
  await expect(notes).toHaveValue('Anotação atualizada após troca');
  await irPara(page, 'Vantagens pessoais');
  await expect(vpniField(page)).toHaveValue('2.000,00');

  // Observações continuam fora de sessionStorage, do endereço e do estado de navegação.
  expect(await draftItem(page, DRAFT_KEY)).not.toContain('Anotação');
  expect(await draftItem(page, QUICK_DRAFT_KEY)).not.toContain('Anotação');
  expect(page.url()).not.toContain('Anotação');
  expect(await page.evaluate(() => JSON.stringify(window.history.state))).not.toContain('Anotação');
});

