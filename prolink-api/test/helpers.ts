import './setup'; // Siempre primero: define las variables de entorno antes de cargar la app.
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import type { Server } from 'node:http';
import type { AddressInfo } from 'node:net';
import { MongoMemoryServer } from 'mongodb-memory-server';
import mongoose from 'mongoose';
import { app } from '../src/app';
import { Transaction } from '../src/models/Transaction';
import { User } from '../src/models/User';

export interface TestServer {
  baseUrl: string;
  stop: () => Promise<void>;
}

/** Levanta MongoDB en memoria + la API en un puerto libre. Nada toca la base real. */
export async function startTestServer(): Promise<TestServer> {
  const mongo = await MongoMemoryServer.create();
  await mongoose.connect(mongo.getUri('prolink-test'));
  // Construye los indices unicos antes de probar (email, userId+clientId).
  await Promise.all([User.init(), Transaction.init()]);

  const server = await new Promise<Server>((resolve) => {
    const s = app.listen(0, () => resolve(s));
  });
  const { port } = server.address() as AddressInfo;

  return {
    baseUrl: `http://127.0.0.1:${port}/api/v1`,
    stop: async () => {
      server.closeAllConnections();
      await new Promise<void>((resolve) => server.close(() => resolve()));
      await mongoose.disconnect();
      await mongo.stop();
    },
  };
}

export interface ApiResponse {
  status: number;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  body: any;
}

/** Llamada HTTP real a la API (sin mocks). */
export async function api(
  baseUrl: string,
  method: 'GET' | 'POST',
  path: string,
  opts: { token?: string; body?: unknown; rawAuthHeader?: string } = {},
): Promise<ApiResponse> {
  const headers: Record<string, string> = {};
  if (opts.body !== undefined) headers['content-type'] = 'application/json';
  if (opts.rawAuthHeader !== undefined) headers.authorization = opts.rawAuthHeader;
  else if (opts.token) headers.authorization = `Bearer ${opts.token}`;

  const res = await fetch(`${baseUrl}${path}`, {
    method,
    headers,
    body: opts.body !== undefined ? JSON.stringify(opts.body) : undefined,
  });
  const text = await res.text();
  let body: unknown = null;
  try {
    body = text ? JSON.parse(text) : null;
  } catch {
    body = text;
  }
  return { status: res.status, body };
}

/** Registra un usuario nuevo (correo unico) y devuelve su token. */
export async function registerUser(
  baseUrl: string,
  label = 'user',
): Promise<{ token: string; id: string; email: string }> {
  const email = `${label}-${randomUUID()}@prolink.test`;
  const res = await api(baseUrl, 'POST', '/auth/register', {
    body: { name: 'Usuario Prueba', email, password: 'Clave-segura-123' },
  });
  assert.equal(res.status, 201, `El registro fallo: ${JSON.stringify(res.body)}`);
  return { token: res.body.token, id: res.body.user.id, email };
}
