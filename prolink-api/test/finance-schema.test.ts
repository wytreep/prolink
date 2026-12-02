import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { test } from 'node:test';
import { batchInput, monthQuery, txInput } from '../src/schemas/finance';
import { monthRange } from '../src/services/budget.service';

const CLIENT_ID = '3f2504e0-4f89-41d3-9a0c-0305e82c3301';

const income = {
  clientId: CLIENT_ID,
  type: 'income',
  amountCop: 2_050_000,
  description: 'Salario',
  date: '2026-12-01',
};

const expense = { ...income, type: 'expense', bucket: 'needs' };

test('acepta un ingreso valido sin bucket', () => {
  assert.equal(txInput.safeParse(income).success, true);
});

test('acepta un gasto valido con bucket', () => {
  assert.equal(txInput.safeParse(expense).success, true);
});

test('rechaza gasto sin bucket', () => {
  const { bucket, ...sinBucket } = expense;
  assert.equal(txInput.safeParse(sinBucket).success, false);
});

test('rechaza ingreso con bucket', () => {
  assert.equal(txInput.safeParse({ ...income, bucket: 'wants' }).success, false);
});

test('rechaza tipo distinto de income/expense', () => {
  assert.equal(txInput.safeParse({ ...income, type: 'transfer' }).success, false);
});

for (const amountCop of [0, -1, 1.5, 10_000_000_001]) {
  test(`rechaza monto invalido ${amountCop}`, () => {
    assert.equal(txInput.safeParse({ ...income, amountCop }).success, false);
  });
}

for (const amountCop of [1, 10_000_000_000]) {
  test(`acepta monto limite ${amountCop}`, () => {
    assert.equal(txInput.safeParse({ ...income, amountCop }).success, true);
  });
}

for (const description of ['', '   ', 'x'.repeat(121)]) {
  test(`rechaza descripcion ${JSON.stringify(description.slice(0, 12))}`, () => {
    assert.equal(txInput.safeParse({ ...income, description }).success, false);
  });
}

test('acepta descripcion de 120 caracteres y la recorta', () => {
  const parsed = txInput.parse({ ...income, description: `  ${'x'.repeat(120)}  ` });
  assert.equal(parsed.description.length, 120);
});

test('rechaza clientId que no es UUID', () => {
  assert.equal(txInput.safeParse({ ...income, clientId: 'abc' }).success, false);
});

test('rechaza fecha invalida', () => {
  assert.equal(txInput.safeParse({ ...income, date: 'no-es-fecha' }).success, false);
});

test('acepta fecha ISO y la convierte a Date', () => {
  const parsed = txInput.parse(income);
  assert.ok(parsed.date instanceof Date);
  assert.equal(parsed.date.toISOString().slice(0, 10), '2026-12-01');
});

test('una fecha sin hora se interpreta al mediodia de Colombia', () => {
  const parsed = txInput.parse({ ...income, date: '2026-12-01' });
  assert.equal(parsed.date.toISOString(), '2026-12-01T17:00:00.000Z');
});

test('una fecha sin hora cae dentro del mes correcto', () => {
  const parsed = txInput.parse({ ...income, date: '2026-12-01' });
  const { start, end } = monthRange('2026-12');
  assert.ok(parsed.date >= start && parsed.date < end);
});

test('rechaza lote vacio', () => {
  assert.equal(batchInput.safeParse({ transactions: [] }).success, false);
});

test('acepta lote de 100 movimientos', () => {
  const transactions = Array.from({ length: 100 }, () => ({ ...income, clientId: randomUUID() }));
  assert.equal(batchInput.safeParse({ transactions }).success, true);
});

test('rechaza lote de 101 movimientos', () => {
  const transactions = Array.from({ length: 101 }, () => ({ ...income, clientId: randomUUID() }));
  assert.equal(batchInput.safeParse({ transactions }).success, false);
});

test('rechaza lote con un movimiento invalido', () => {
  const transactions = [income, { ...income, clientId: 'no-uuid' }];
  assert.equal(batchInput.safeParse({ transactions }).success, false);
});

for (const month of ['2026-01', '2026-12']) {
  test(`acepta mes ${month}`, () => {
    assert.equal(monthQuery.safeParse({ month }).success, true);
  });
}

for (const month of ['2026-13', '2026-00', '2026-1', '26-12', '']) {
  test(`rechaza mes ${JSON.stringify(month)}`, () => {
    assert.equal(monthQuery.safeParse({ month }).success, false);
  });
}
