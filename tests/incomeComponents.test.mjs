import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import ts from 'typescript';
import fs from 'node:fs';
const require = createRequire(import.meta.url);
require.extensions['.tsx'] = (module, filename) => module._compile(ts.transpileModule(fs.readFileSync(filename, 'utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.ReactJSX } }).outputText, filename);
const { createElement } = require('react');
const { renderToStaticMarkup } = require('react-dom/server');
const accounts = [{ accountId: 'checking', name: 'Corrente', accountType: 'CHECKING_ACCOUNT' }, { accountId: 'card', name: 'Cartão', accountType: 'CREDIT_CARD' }];
const sources = [{ id: 'source', name: 'Salário' }];
const pending = { id: 'pending', incomeSourceId: 'source', accountId: 'checking', competence: '2026-09', amount: 500, expectedDate: '2026-10-05', receivedDate: null, status: 'PENDING' };
const list = props => renderToStaticMarkup(createElement(require('../components/IncomeList.tsx').IncomeList, { incomes: [pending], accounts, sources, loading: false, error: '', receivingId: null, disabled: false, onReceive() {}, onEdit() {}, ...props }));
test('listagem apresenta competência, previsão, saldo de renda e checkbox pendente', () => {
  const html = list({});
  assert.match(html, /09\/2026/); assert.match(html, /05\/10\/2026/); assert.match(html, /Salário/); assert.match(html, /Corrente/);
  assert.match(html, /type="checkbox"/); assert.doesNotMatch(html, /checked=""/);
  assert.match(html, /Excluir/); assert.match(html, /Editar/); assert.match(html, /Pendente/);
});
test('recebido permanece marcado, desabilitado e sem botão editar', () => {
  const html = list({ incomes: [{ ...pending, receivedDate: '2026-10-12', status: 'RECEIVED' }] });
  assert.match(html, /checked=""/); assert.match(html, /disabled=""/); assert.doesNotMatch(html, />(Editar|Excluir)</);
  assert.match(html, /12\/10\/2026/);
});
test('requisição em andamento desabilita checkbox sem marcar antecipadamente', () => {
  const html = list({ receivingId: 'pending', disabled: true });
  assert.match(html, /disabled=""/); assert.doesNotMatch(html, /checked=""/); assert.match(html, /Confirmando/);
});
test('listagem informa carregamento, falha e ausência de registros', () => {
  assert.match(list({ incomes: [], loading: true }), /Carregando/);
  assert.match(list({ incomes: [], error: 'Falha na consulta' }), /role="alert"/);
  assert.match(list({ incomes: [] }), /Nenhum recebimento/);
});
test('formulário oferece apenas conta corrente e mantém campos obrigatórios', () => {
  const html = renderToStaticMarkup(createElement(require('../components/IncomeForm.tsx').IncomeForm, {
    values: { incomeSourceId: '', accountId: '', competence: '', amount: '', expectedDate: '' },
    accounts, sources, editing: false, disabled: false, submitting: false, error: '', onChange() {}, onSubmit() {}, onCancel() {},
  }));
  assert.match(html, /Corrente/); assert.doesNotMatch(html, /Cartão/);
  assert.equal((html.match(/required=""/g) ?? []).length, 5);
  assert.match(html, /Salvar recebimento/);
});

test('recebimentos mantêm a lista durante uma atualização e oferecem nova tentativa se a consulta falhar', () => {
  assert.match(list({ loading: true }), /Atualizando recebimentos…/);
  assert.match(list({ loading: true }), /Salário/);
  const failed = list({ error: 'Falha na consulta', onRetry() {} });
  assert.match(failed, /Tentar novamente/);
  assert.match(failed, /Salário/);
  assert.match(list({ incomes: [], filtered: true }), /esses filtros/);
});
test('interrupção disponível inclusive após recebimento e oculta após cancelamento', () => {
  const item = { ...pending, recurrenceId: 'serie' };
  assert.match(list({ incomes: [item] }), /Excluir este/);
  assert.match(list({ incomes: [{ ...item, status: 'RECEIVED' }] }), /Interromper recorrência/);
  const cancelled = list({ incomes: [{ ...item, recurrenceCancelledOn: '2026-10-08' }] });
  assert.match(cancelled, /interrompida em 08\/10\/2026/);
  assert.doesNotMatch(cancelled, /Interromper recorrência/);
  assert.doesNotMatch(list({}), /Interromper recorrência/);
});
test('duração mensal aparece apenas no cadastro recorrente', () => {
  const render = editing => renderToStaticMarkup(createElement(require('../components/IncomeForm.tsx').IncomeForm,
    { accounts, sources, editing, values: { ...pending, recurrenceMonths: '12' } }));
  assert.match(render(false), /Total de meses/);
  assert.doesNotMatch(render(true), /Repetir mensalmente|Total de meses/);
});

test('imposto usa a alíquota do lançamento, arredonda meio centavo e preserva isentos', () => {
  const props = { sources: [{ ...sources[0], taxRate: 8 }] };
  assert.doesNotMatch(list(props), /Imposto/);
  const html = list({ ...props, incomes: [{ ...pending, amount: 15000, taxRate: 6 }] });
  assert.match(html, /Imposto.*6%.*900,00/);
  assert.match(html, /Líquido.*14\.100,00/);
  assert.match(list({ incomes: [{ ...pending, amount: 0.25, taxRate: 6 }] }), /0,02.*0,23/);
  assert.doesNotMatch(list({ incomes: [{ ...pending, amount: 0.08, taxRate: 6 }] }), /Imposto/);
});
