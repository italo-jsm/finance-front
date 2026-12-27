import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import ts from 'typescript';
import fs from 'node:fs';
const require = createRequire(import.meta.url);
require.extensions['.ts'] = (module, filename) => module._compile(ts.transpileModule(fs.readFileSync(filename, 'utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS } }).outputText, filename);
const { buildAccountPayload, recurrenceDraft } = require('../lib/accountForm.ts');
const fixed = { name:'Energia', accountType:'FIXED_BILL', dueDay:'15' };
test('adesão é opcional e tipos não fixos ignoram a regra', () => {
  assert.equal(recurrenceDraft().enabled,false);
  assert.equal(buildAccountPayload(fixed,true).recurrence,undefined);
  assert.equal(buildAccountPayload({...fixed,accountType:'CREDIT_CARD',recurrence:{enabled:true}},true).recurrence,undefined);
});
test('envia seleção, revisão e janela só na média', () => {
  const recurrence = {...recurrenceDraft(),enabled:true, revision:0, category:'HOUSING',initialAmount:'25,30',startMonth:'2027-01',forecastType:'MOVING_AVERAGE',selectedExpenseIds:['e'], acknowledgedExpenseIds:['d']};
  const build = () => buildAccountPayload({...fixed,recurrence},true).recurrence;
  assert.deepEqual(build(),{...recurrence,frequency:'MONTHLY',initialAmount:25.3,averageWindow:3,endMonth:null});
  recurrence.forecastType='FIXED';
  assert.equal(build().averageWindow,undefined);
  recurrence.enabled=false;
  assert.deepEqual(build(),{enabled:false,revision:0,endMonth:null});
});
test('cada cobrança em conflito precisa de uma decisão explícita',()=>{
  const { unresolvedMonths } = require('../lib/accountForm.ts');
  const preview={conflicts:['2027-01'],candidates:['a','b'].map(id=>({id,competence:'2027-01'}))};
  const rule={...recurrenceDraft(),selectedExpenseIds:['a']};
  assert.deepEqual(unresolvedMonths(preview,rule),['2027-01']);
  assert.deepEqual(unresolvedMonths(preview,{...rule,acknowledgedExpenseIds:['b']}),[]);
});
