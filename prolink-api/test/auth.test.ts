import assert from 'node:assert/strict';
import { after, before, describe, test } from 'node:test';
import jwt from 'jsonwebtoken';
import { api, registerUser, startTestServer, type TestServer } from './helpers';
import { TEST_JWT_SECRET } from './setup';

/**
 * Nota: /auth tiene un limite de 20 peticiones por 15 min (anti fuerza bruta).
 * Cada archivo de prueba corre en su propio proceso, asi que aqui el contador
 * empieza en 0. Este archivo hace menos de 20 llamadas a /auth; si agregas
 * muchas pruebas nuevas, cuentalas.
 */
describe('auth', () => {
  let srv: TestServer;
  before(async () => {
    srv = await startTestServer();
  }, { timeout: 300_000 }); // La primera vez descarga MongoDB en memoria: puede tardar.
  after(async () => {
    await srv.stop();
  });

  test('health responde 200 con la base arriba', async () => {
    const res = await api(srv.baseUrl, 'GET', '/health');
    assert.equal(res.status, 200);
    assert.equal(res.body.status, 'ok');
  });

  describe('registro', () => {
    test('registro valido => 201, token y usuario, sin exponer la clave', async () => {
      const res = await api(srv.baseUrl, 'POST', '/auth/register', {
        body: { name: 'Ronaldo', email: 'ronaldo@prolink.test', password: 'Clave-segura-123' },
      });
      assert.equal(res.status, 201);
      assert.equal(typeof res.body.token, 'string');
      assert.equal(res.body.user.email, 'ronaldo@prolink.test');
      assert.equal(res.body.user.name, 'Ronaldo');
      const raw = JSON.stringify(res.body);
      assert.ok(!raw.includes('passwordHash'), 'no debe devolver el hash');
      assert.ok(!raw.includes('Clave-segura-123'), 'no debe devolver la clave');
    });

    test('correo repetido => 409', async () => {
      const body = { name: 'Dup', email: 'repetido@prolink.test', password: 'Clave-segura-123' };
      assert.equal((await api(srv.baseUrl, 'POST', '/auth/register', { body })).status, 201);
      const res = await api(srv.baseUrl, 'POST', '/auth/register', { body });
      assert.equal(res.status, 409);
      assert.equal(res.body.error, 'El correo ya esta registrado');
    });

    test('clave corta => 400 con detalle del campo password', async () => {
      const res = await api(srv.baseUrl, 'POST', '/auth/register', {
        body: { name: 'Corta', email: 'corta@prolink.test', password: '1234567' },
      });
      assert.equal(res.status, 400);
      assert.ok(res.body.details.some((d: { path: string }) => d.path === 'password'));
    });

    test('correo invalido => 400', async () => {
      const res = await api(srv.baseUrl, 'POST', '/auth/register', {
        body: { name: 'Mal Correo', email: 'esto-no-es-un-correo', password: 'Clave-segura-123' },
      });
      assert.equal(res.status, 400);
      assert.ok(res.body.details.some((d: { path: string }) => d.path === 'email'));
    });

    test('falta el nombre => 400', async () => {
      const res = await api(srv.baseUrl, 'POST', '/auth/register', {
        body: { email: 'sinnombre@prolink.test', password: 'Clave-segura-123' },
      });
      assert.equal(res.status, 400);
      assert.ok(res.body.details.some((d: { path: string }) => d.path === 'name'));
    });
  });

  describe('login', () => {
    test('login valido => 200 con token; el correo no distingue mayusculas', async () => {
      await api(srv.baseUrl, 'POST', '/auth/register', {
        body: { name: 'Mayus', email: 'Mayus@Prolink.Test', password: 'Clave-segura-123' },
      });
      const res = await api(srv.baseUrl, 'POST', '/auth/login', {
        body: { email: 'MAYUS@prolink.test', password: 'Clave-segura-123' },
      });
      assert.equal(res.status, 200);
      assert.equal(typeof res.body.token, 'string');
      assert.equal(res.body.user.email, 'mayus@prolink.test');
    });

    test('clave incorrecta y usuario inexistente => 401 con el MISMO mensaje', async () => {
      const wrongPass = await api(srv.baseUrl, 'POST', '/auth/login', {
        body: { email: 'ronaldo@prolink.test', password: 'otra-clave-123' },
      });
      const noUser = await api(srv.baseUrl, 'POST', '/auth/login', {
        body: { email: 'no-existe@prolink.test', password: 'Clave-segura-123' },
      });
      assert.equal(wrongPass.status, 401);
      assert.equal(noUser.status, 401);
      // Mismo mensaje: evita que alguien descubra que correos estan registrados.
      assert.equal(wrongPass.body.error, noUser.body.error);
    });

    test('faltan campos => 400', async () => {
      const res = await api(srv.baseUrl, 'POST', '/auth/login', { body: { email: 'ronaldo@prolink.test' } });
      assert.equal(res.status, 400);
    });

    test('correo con formato invalido => 400', async () => {
      const res = await api(srv.baseUrl, 'POST', '/auth/login', { body: { email: 'xxx', password: 'lo-que-sea' } });
      assert.equal(res.status, 400);
    });
  });

  describe('proteccion de rutas (tokens)', () => {
    const PROTECTED = '/finance/summary?month=2026-11';
    let userId: string;
    let validToken: string;

    before(async () => {
      const u = await registerUser(srv.baseUrl, 'tokens');
      userId = u.id;
      validToken = u.token;
    });

    test('token valido => 200 (control)', async () => {
      const res = await api(srv.baseUrl, 'GET', PROTECTED, { token: validToken });
      assert.equal(res.status, 200);
    });

    test('sin header Authorization => 401', async () => {
      const res = await api(srv.baseUrl, 'GET', PROTECTED);
      assert.equal(res.status, 401);
      assert.equal(res.body.error, 'Token requerido');
    });

    test('header sin la palabra Bearer => 401', async () => {
      const res = await api(srv.baseUrl, 'GET', PROTECTED, { rawAuthHeader: validToken });
      assert.equal(res.status, 401);
    });

    test('token basura => 401', async () => {
      const res = await api(srv.baseUrl, 'GET', PROTECTED, { token: 'esto.no.es-un-jwt' });
      assert.equal(res.status, 401);
      assert.equal(res.body.error, 'Token invalido o expirado');
    });

    test('token expirado => 401', async () => {
      const expired = jwt.sign({ exp: Math.floor(Date.now() / 1000) - 60 }, TEST_JWT_SECRET, {
        subject: userId,
        algorithm: 'HS256',
      });
      const res = await api(srv.baseUrl, 'GET', PROTECTED, { token: expired });
      assert.equal(res.status, 401);
    });

    test('token firmado con otro secreto => 401', async () => {
      const forged = jwt.sign({}, 'otro-secreto-distinto-0123456789abcdef', {
        subject: userId,
        algorithm: 'HS256',
        expiresIn: '1h',
      });
      const res = await api(srv.baseUrl, 'GET', PROTECTED, { token: forged });
      assert.equal(res.status, 401);
    });

    test('token sin firma (alg none) => 401', async () => {
      const b64 = (o: object): string => Buffer.from(JSON.stringify(o)).toString('base64url');
      const noneToken = `${b64({ alg: 'none', typ: 'JWT' })}.${b64({ sub: userId })}.`;
      const res = await api(srv.baseUrl, 'GET', PROTECTED, { token: noneToken });
      assert.equal(res.status, 401);
    });
  });
});
