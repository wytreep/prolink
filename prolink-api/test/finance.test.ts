import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { after, before, describe, test } from 'node:test';
import { api, registerUser, startTestServer, type TestServer } from './helpers';

const MONTH = '2026-11';

/** Transaccion valida por defecto (gasto de necesidades en noviembre, hora Colombia). */
const tx = (over: Record<string, unknown> = {}): Record<string, unknown> => ({
  clientId: randomUUID(),
  type: 'expense',
  bucket: 'needs',
  amountCop: 50_000,
  description: 'Arriendo',
  date: '2026-11-10T12:00:00-05:00',
  ...over,
});

describe('finanzas', () => {
  let srv: TestServer;
  before(async () => {
    srv = await startTestServer();
  }, { timeout: 300_000 }); // La primera vez descarga MongoDB en memoria: puede tardar.
  after(async () => {
    await srv.stop();
  });

  const post = (token: string, path: string, body: unknown) => api(srv.baseUrl, 'POST', path, { token, body });
  const list = async (token: string, month = MONTH) => {
    const res = await api(srv.baseUrl, 'GET', `/finance/transactions?month=${month}`, { token });
    assert.equal(res.status, 200);
    return res.body.items as Array<{ description: string; clientId: string }>;
  };

  describe('crear movimiento (POST /finance/transactions)', () => {
    let token: string;
    before(async () => {
      token = (await registerUser(srv.baseUrl, 'crear')).token;
    });

    test('gasto valido => 201', async () => {
      const res = await post(token, '/finance/transactions', tx());
      assert.equal(res.status, 201);
      assert.equal(res.body.type, 'expense');
      assert.equal(res.body.bucket, 'needs');
      assert.equal(res.body.amountCop, 50_000);
    });

    test('ingreso valido (sin bucket) => 201', async () => {
      const res = await post(token, '/finance/transactions', tx({ type: 'income', bucket: undefined, description: 'Sueldo' }));
      assert.equal(res.status, 201);
      assert.equal(res.body.bucket, undefined);
    });

    const invalidCases: Array<[string, Record<string, unknown>]> = [
      ['gasto sin bucket', { bucket: undefined }],
      ['ingreso con bucket', { type: 'income', bucket: 'needs' }],
      ['bucket desconocido', { bucket: 'lujos' }],
      ['monto cero', { amountCop: 0 }],
      ['monto negativo', { amountCop: -5 }],
      ['monto con decimales', { amountCop: 10.5 }],
      ['monto sobre el maximo', { amountCop: 10_000_000_001 }],
      ['clientId que no es UUID', { clientId: 'abc' }],
      ['descripcion vacia', { description: '   ' }],
      ['descripcion de mas de 120 caracteres', { description: 'x'.repeat(121) }],
      ['fecha invalida', { date: 'no-es-una-fecha' }],
      ['tipo desconocido', { type: 'prestamo' }],
    ];
    for (const [name, over] of invalidCases) {
      test(`${name} => 400`, async () => {
        const res = await post(token, '/finance/transactions', tx(over));
        assert.equal(res.status, 400);
        assert.equal(res.body.error, 'Datos invalidos');
      });
    }

    test('mismo clientId dos veces no duplica el registro (idempotente)', async () => {
      const t = tx({ description: 'Pago unico' });
      const first = await post(token, '/finance/transactions', t);
      const second = await post(token, '/finance/transactions', t);
      // Comportamiento actual: ambas responden 201. Si el equipo cambia el
      // segundo a 200, hay que actualizar esta linea.
      assert.equal(first.status, 201);
      assert.equal(second.status, 201);
      assert.equal(first.body._id, second.body._id);
      const items = await list(token);
      assert.equal(items.filter((i) => i.description === 'Pago unico').length, 1);
    });
  });

  describe('sincronizacion offline (POST /finance/transactions/sync)', () => {
    let token: string;
    before(async () => {
      token = (await registerUser(srv.baseUrl, 'sync')).token;
    });

    test('lote nuevo => received/created correctos; reenviarlo => todo duplicado', async () => {
      const batch = [tx({ description: 'S1' }), tx({ description: 'S2' }), tx({ description: 'S3' })];
      const first = await post(token, '/finance/transactions/sync', { transactions: batch });
      assert.equal(first.status, 200);
      assert.deepEqual(first.body, { received: 3, created: 3, duplicates: 0 });

      const retry = await post(token, '/finance/transactions/sync', { transactions: batch });
      assert.equal(retry.status, 200);
      assert.deepEqual(retry.body, { received: 3, created: 0, duplicates: 3 });

      const items = await list(token);
      assert.equal(items.filter((i) => ['S1', 'S2', 'S3'].includes(i.description)).length, 3);
    });

    test('lote mixto (1 nuevo + 2 ya enviados) => created 1, duplicates 2', async () => {
      const old1 = tx({ description: 'M1' });
      const old2 = tx({ description: 'M2' });
      await post(token, '/finance/transactions/sync', { transactions: [old1, old2] });
      const res = await post(token, '/finance/transactions/sync', {
        transactions: [old1, old2, tx({ description: 'M3' })],
      });
      assert.deepEqual(res.body, { received: 3, created: 1, duplicates: 2 });
    });

    test('lote vacio => 400', async () => {
      const res = await post(token, '/finance/transactions/sync', { transactions: [] });
      assert.equal(res.status, 400);
    });

    test('lote de mas de 100 => 400', async () => {
      const big = Array.from({ length: 101 }, () => tx());
      const res = await post(token, '/finance/transactions/sync', { transactions: big });
      assert.equal(res.status, 400);
    });

    test('un solo item invalido rechaza todo el lote y no guarda nada', async () => {
      const countBefore = (await list(token)).length;
      const res = await post(token, '/finance/transactions/sync', {
        transactions: [tx({ description: 'valido-no-se-guarda' }), tx({ amountCop: -1 })],
      });
      assert.equal(res.status, 400);
      assert.equal((await list(token)).length, countBefore);
    });
  });

  describe('listar por mes (GET /finance/transactions)', () => {
    let token: string;
    before(async () => {
      token = (await registerUser(srv.baseUrl, 'listar')).token;
      await post(token, '/finance/transactions/sync', {
        transactions: [
          tx({ description: 'oct-fin', date: '2026-10-31T23:59:59-05:00' }),
          tx({ description: 'nov-inicio', date: '2026-11-01T00:00:00-05:00' }),
          tx({ description: 'nov-medio', date: '2026-11-15T12:00:00-05:00' }),
          tx({ description: 'nov-fin', date: '2026-11-30T23:59:59-05:00' }),
          tx({ description: 'dic-inicio', date: '2026-12-01T00:00:00-05:00' }),
        ],
      });
    });

    test('solo trae noviembre (limites en hora Colombia) y ordenado del mas nuevo al mas viejo', async () => {
      const items = await list(token, '2026-11');
      assert.deepEqual(items.map((i) => i.description), ['nov-fin', 'nov-medio', 'nov-inicio']);
    });

    test('octubre y diciembre traen solo lo suyo', async () => {
      assert.deepEqual((await list(token, '2026-10')).map((i) => i.description), ['oct-fin']);
      assert.deepEqual((await list(token, '2026-12')).map((i) => i.description), ['dic-inicio']);
    });

    for (const bad of ['2026-13', '2026-1', '2026-00', 'noviembre', '']) {
      test(`mes invalido "${bad}" => 400`, async () => {
        const res = await api(srv.baseUrl, 'GET', `/finance/transactions?month=${bad}`, { token });
        assert.equal(res.status, 400);
      });
    }

    test('sin parametro month => 400', async () => {
      const res = await api(srv.baseUrl, 'GET', '/finance/transactions', { token });
      assert.equal(res.status, 400);
    });
  });

  describe('resumen 50/30/20 (GET /finance/summary)', () => {
    let token: string;
    before(async () => {
      token = (await registerUser(srv.baseUrl, 'resumen')).token;
      await post(token, '/finance/transactions/sync', {
        transactions: [
          tx({ type: 'income', bucket: undefined, amountCop: 600_000, description: 'Sueldo' }),
          tx({ type: 'income', bucket: undefined, amountCop: 400_000, description: 'Freelance' }),
          tx({ bucket: 'needs', amountCop: 300_000, description: 'Arriendo' }),
          tx({ bucket: 'wants', amountCop: 240_000, description: 'Salidas' }),
          tx({ bucket: 'savings', amountCop: 250_000, description: 'Ahorro' }),
          // Otro mes: no debe contarse en noviembre.
          tx({ bucket: 'needs', amountCop: 999_999, description: 'Octubre', date: '2026-10-15T12:00:00-05:00' }),
        ],
      });
    });

    test('suma ingresos, calcula metas y estados ok / warning / exceeded', async () => {
      const res = await api(srv.baseUrl, 'GET', `/finance/summary?month=${MONTH}`, { token });
      assert.equal(res.status, 200);
      assert.equal(res.body.month, MONTH);
      assert.equal(res.body.incomeCop, 1_000_000);

      type BucketRow = { bucket: string; targetCop: number; spentCop: number; remainingCop: number; status: string };
      const by = Object.fromEntries(
        (res.body.buckets as BucketRow[]).map((b) => [b.bucket, b]),
      ) as Record<string, BucketRow>;

      assert.equal(by.needs?.targetCop, 500_000);
      assert.equal(by.needs?.spentCop, 300_000);
      assert.equal(by.needs?.status, 'ok');
      assert.equal(by.wants?.targetCop, 300_000);
      assert.equal(by.wants?.status, 'warning'); // 240.000 / 300.000 = 80 %
      assert.equal(by.savings?.targetCop, 200_000);
      assert.equal(by.savings?.remainingCop, -50_000);
      assert.equal(by.savings?.status, 'exceeded');
    });

    test('mes sin movimientos => ingreso 0 y todo en cero', async () => {
      const res = await api(srv.baseUrl, 'GET', '/finance/summary?month=2026-01', { token });
      assert.equal(res.status, 200);
      assert.equal(res.body.incomeCop, 0);
      for (const b of res.body.buckets as Array<{ spentCop: number; status: string }>) {
        assert.equal(b.spentCop, 0);
        assert.equal(b.status, 'ok');
      }
    });

    test('mes invalido => 400', async () => {
      const res = await api(srv.baseUrl, 'GET', '/finance/summary?month=2026-99', { token });
      assert.equal(res.status, 400);
    });
  });

  describe('aislamiento entre usuarios', () => {
    let a: { token: string };
    let b: { token: string };
    const sharedClientId = randomUUID();

    before(async () => {
      a = await registerUser(srv.baseUrl, 'usuario-a');
      b = await registerUser(srv.baseUrl, 'usuario-b');
      await post(a.token, '/finance/transactions/sync', {
        transactions: [
          tx({ clientId: sharedClientId, description: 'gasto de A' }),
          tx({ type: 'income', bucket: undefined, amountCop: 1_000_000, description: 'ingreso de A' }),
        ],
      });
    });

    test('B no ve los movimientos de A', async () => {
      assert.deepEqual(await list(b.token), []);
      assert.equal((await list(a.token)).length, 2);
    });

    test('B no ve el resumen de A', async () => {
      const res = await api(srv.baseUrl, 'GET', `/finance/summary?month=${MONTH}`, { token: b.token });
      assert.equal(res.body.incomeCop, 0);
      for (const bucket of res.body.buckets as Array<{ spentCop: number }>) assert.equal(bucket.spentCop, 0);
    });

    test('B puede usar el mismo clientId que A sin pisar ni duplicar los datos de A', async () => {
      const res = await post(b.token, '/finance/transactions', tx({ clientId: sharedClientId, description: 'gasto de B' }));
      assert.equal(res.status, 201);

      const itemsB = await list(b.token);
      assert.deepEqual(itemsB.map((i) => i.description), ['gasto de B']);

      const itemsA = await list(a.token);
      assert.ok(itemsA.some((i) => i.description === 'gasto de A'), 'A conserva su movimiento');
      assert.ok(!itemsA.some((i) => i.description === 'gasto de B'), 'A no recibe el de B');
    });
  });
});
