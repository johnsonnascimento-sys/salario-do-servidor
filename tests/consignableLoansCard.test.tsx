import assert from 'node:assert/strict';
import test from 'node:test';
import React, { useState } from 'react';
import { MemoryRouter } from 'react-router-dom';
import { act, create } from 'react-test-renderer';
import { ConsignableLoansCard } from '../src/components/Calculator/cards/ConsignableLoansCard';
import { buildPresetHelpContent } from '../src/components/Calculator/presetInstanceHelp';
import { INITIAL_STATE, type CalculatorState, type CourtConfig } from '../src/types';

const courtConfig: CourtConfig = {
  orgSlug: 'jmu',
  powerName: 'PJU',
  bases: { salario: {}, funcoes: {} },
  historico_pss: {},
  historico_ir: {},
  values: { deducao_dep: 189.59 },
  consignableMargin: {
    facultative_rate: 0.45,
    global_cap_rate: 0.70,
    slices: { loans: 0.35, credit_card: 0.05, benefit_card: 0.05 },
    default_health_plan_mode: 'global_only',
    source: 'Lei nº 14.509/2022, arts. 2º e 5º.',
  },
} as CourtConfig;

const styles = {
  input: 'input',
  label: 'label',
  checkbox: 'checkbox',
  checkboxLabel: 'checkbox-label',
};

const Harness: React.FC<{ initial?: Partial<CalculatorState> }> = ({ initial }) => {
  const [state, setState] = useState<CalculatorState>({
    ...INITIAL_STATE,
    vencimento: 5000,
    gaj: 7000,
    pensaoAlimenticiaAtiva: true,
    pensao: 1800,
    pensaoVoluntaria: 0,
    planoSaudeAtivo: true,
    planoSaudeValor: 800,
    rubricasExtras: [
      { id: 'c1', descricao: 'Crédito Extra Teste', valor: 1000, tipo: 'C', incideIR: false, incidePSS: false, isEA: false },
      { id: 'd1', descricao: 'Débito Extra Teste', valor: 300, tipo: 'D', incideIR: false, incidePSS: false, isEA: false },
    ],
    emprestimosConsignadosAtivo: true,
    emprestimosConsignadosLista: [{ id: 'l1', descricao: 'Banco Inicial', valor: 1000 }],
    ...initial,
  });

  const update = (field: keyof CalculatorState, value: any) => {
    setState(prev => ({ ...prev, [field]: value }));
  };

  return (
    <ConsignableLoansCard
      state={state}
      update={update}
      courtConfig={courtConfig}
      calculationReady={true}
      styles={styles}
    />
  );
};

test('abre com margem padrão 45%, permite adicionar/remover empréstimos e abrir Personalizar Cálculo', () => {
  let renderer: ReturnType<typeof create>;
  act(() => {
    renderer = create(<Harness />);
  });

  const root = renderer!.root;
  const text = JSON.stringify(renderer!.toJSON());
  assert.match(text, /Empréstimos e demais facultativos/);
  assert.match(text, /45%/);
  assert.match(text, /70%/);
  assert.match(text, /35%/);
  assert.match(text, /5%/);

  // Adicionar empréstimo
  const addButton = root.findAllByType('button').find(btn =>
    btn.children.some(child => String(child).includes('Adicionar empréstimo')),
  );
  assert.ok(addButton, 'botão Adicionar empréstimo deve existir');
  act(() => {
    addButton.props.onClick();
  });
  const textInputs = root.findAllByType('input').filter(input => input.props.placeholder === 'Ex.: Banco do Brasil');
  assert.equal(textInputs.length, 2);

  // Abrir Personalizar Cálculo e confirmar presença de Pensão Alimentícia e cards manuais
  const customButton = root.findAllByType('button').find(btn =>
    btn.children.some(child => String(child).includes('Personalizar Cálculo')),
  );
  assert.ok(customButton, 'botão Personalizar Cálculo deve existir');
  act(() => {
    customButton.props.onClick();
  });

  const customText = JSON.stringify(renderer!.toJSON());
  assert.match(customText, /Personalizar cálculo da margem consignável/);
  assert.match(customText, /Pensão Alimentícia/);
  assert.match(customText, /Crédito Extra Teste/);
  assert.match(customText, /Débito Extra Teste/);
});

test('exibe alerta visual quando empréstimos ultrapassam a margem', () => {
  let renderer: ReturnType<typeof create>;
  act(() => {
    renderer = create(
      <Harness
        initial={{
          emprestimosConsignadosLista: [{ id: 'l1', descricao: 'Empréstimo Alto', valor: 7000 }],
        }}
      />,
    );
  });

  const alert = renderer!.root.findAllByProps({ role: 'alert' });
  assert.equal(alert.length > 0, true);
  assert.match(JSON.stringify(renderer!.toJSON()), /Margem para empréstimos excedida/);
});

test('trocar o tipo para cartão libera a margem de empréstimo, e desconto avulso gera aviso', () => {
  let renderer: ReturnType<typeof create>;
  act(() => {
    renderer = create(<Harness initial={{ pensaoAlimenticiaAtiva: false, emprestimosConsignadosLista: [{ id: 'l1', descricao: 'Banco', valor: 4500 }] }} />);
  });
  assert.match(JSON.stringify(renderer!.toJSON()), /Margem para empréstimos excedida/);
  assert.match(JSON.stringify(renderer!.toJSON()), /1 desconto avulso/);
  act(() => {
    renderer!.root.findByType('select').props.onChange({ target: { value: 'credit_card' } });
  });
  const text = JSON.stringify(renderer!.toJSON());
  assert.doesNotMatch(text, /Margem para empréstimos excedida/);
  assert.match(text, /O cartão de crédito consignado passou/);
});

test('ajuda do card explica a margem com os percentuais da configuração', () => {
  const helpText = (consignableMargin: CourtConfig['consignableMargin']) => {
    const config = { ...courtConfig, consignableMargin };
    const header = { title: 'Empréstimos', normBadge: 'Lei nº 14.509/2022' };
    const help = buildPresetHelpContent('emprestimos', header, config, INITIAL_STATE);
    let renderer: ReturnType<typeof create>;
    act(() => { renderer = create(<MemoryRouter>{help!.content}</MemoryRouter>); });
    return JSON.stringify(renderer!.toJSON());
  };
  const text = helpText({ ...courtConfig.consignableMargin!, facultative_rate: 0.4, slices: { loans: 0.3, credit_card: 0.06, benefit_card: 0.04 } });
  for (const part of [/até /, /40% da base/, /6% são só/, /4% só para/, /Restam 30%/, /de 70%/, /só na trava global/, /l14509\.htm/]) assert.match(text, part);
  assert.doesNotMatch(helpText(undefined), /\d%/);
});

test('preserva percentual salvo abaixo das reservas e oculta a estimativa até restaurar', () => {
  let renderer: ReturnType<typeof create>;
  act(() => {
    renderer = create(<Harness initial={{ margemConsignavelPercentual: 8 }} />);
  });

  assert.match(JSON.stringify(renderer!.toJSON()), /pelo menos 10%/);
  assert.doesNotMatch(JSON.stringify(renderer!.toJSON()), /Ainda cabe de parcela/);
  const restore = renderer!.root.findAllByType('button').find(button => button.children.filter(child => typeof child === 'string').join('').includes('Restaurar 45%'));
  assert.ok(restore);
  act(() => restore.props.onClick());
  assert.match(JSON.stringify(renderer!.toJSON()), /Ainda cabe de parcela/);
});

test('rotula a margem zerada e a margem excedida', () => {
  for (const [valor, label] of [[4200, 'Sem margem disponível'], [4300, 'Margem excedida']] as const) {
    let renderer: ReturnType<typeof create>;
    act(() => {
      renderer = create(<Harness initial={{ emprestimosConsignadosLista: [{ id: 'l1', descricao: '', valor }] }} />);
    });
    assert.ok(renderer!.root.findAllByType('dt').some(node => node.children.includes(label)));
  }
});

test('explica qual teto limita a margem', () => {
  const cases: Array<[Partial<CalculatorState>, RegExp]> = [
    [{}, /O limite para empréstimos e demais facultativos determina a margem/],
    [{ irMensal: 6000 }, /A trava global limita a margem/],
    [{ emprestimosConsignadosLista: [
      { id: 'cc', descricao: '', valor: 1500, tipo: 'credit_card' },
      { id: 'cb', descricao: '', valor: 1500, tipo: 'benefit_card' },
    ] }, /O teto facultativo total limita a margem/],
  ];
  for (const [initial, explanation] of cases) {
    let renderer: ReturnType<typeof create>;
    act(() => {
      renderer = create(<Harness initial={initial} />);
    });
    assert.match(JSON.stringify(renderer!.toJSON()), explanation);
  }
});
