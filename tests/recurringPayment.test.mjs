import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import ts from 'typescript';
import fs from 'node:fs';
const require = createRequire(import.meta.url);
require.extensions['.ts'] = (module, filename) => module._compile(ts.transpileModule(fs.readFileSync(filename, 'utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS } }).outputText, filename);
const { recurringAdjustment } = require('../lib/expensePayment.ts');
const { payExpense, previewForecast } = require('../lib/expensePaymentApi.ts');
test('prévia, confirmação sem débito e pagamento usam revisão e omitem propagação',async t=>{
  const adjustment=recurringAdjustment({value:200,estimateRevision:2},22050);
  assert.deepEqual(adjustment,{expectedAmount:200,confirmedAmount:220.5,estimateRevision:2});
  const calls=[];
  t.mock.method(globalThis,'fetch',async(url,init)=>{
    calls.push([new URL(url).pathname, JSON.parse(init.body)]);
    assert.equal(init.headers.Authorization,'Bearer token');
    return Response.json({forecastAmount:210,basis:[]});
  });
  const paymentDate='2027-03-01';
  const preview={confirmedAmount:220.5,estimateRevision:2,paymentDate};
  assert.equal((await previewForecast('e',preview,'token',new AbortController().signal)).forecastAmount,210);
  const payload={paymentDate,adjustment,paidFromAccountId:'a',paymentMethod:'PIX'};
  await payExpense('e',{...payload,confirmOnly:true},'token');
  await payExpense('e',payload,'token');
  assert.deepEqual(calls,[['/expenses/e/forecast-preview',preview],['/expenses/e/confirm-amount',adjustment],['/expenses/e/pay',payload]]);
});
