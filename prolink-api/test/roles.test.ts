import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { NextFunction, Request, Response } from 'express';
import { requireRole } from '../src/middleware/auth';
import { applicationInput, companyStatusInput } from '../src/schemas/application';
import { registerSchema } from '../src/schemas/auth';
import { AppError } from '../src/utils/errors';

const base = { name: 'Laura Gomez', email: 'laura@uniajc.edu.co', password: 'Clave12345' };
const offer = {
  offerId: 'oferta-1',
  offerTitle: 'Practicante de desarrollo',
  company: 'Nexora Labs',
  matchPct: 82,
};

test('una cuenta sin rol sigue siendo estudiante (APK anteriores)', () => {
  const parsed = registerSchema.parse(base);
  assert.equal(parsed.role, 'estudiante');
  assert.equal(parsed.company, undefined);
});

test('una empresa debe indicar su empresa', () => {
  assert.equal(registerSchema.safeParse({ ...base, role: 'empresa' }).success, false);
});

test('una empresa con empresa es valida', () => {
  const parsed = registerSchema.parse({ ...base, role: 'empresa', company: 'Nexora Labs' });
  assert.equal(parsed.company, 'Nexora Labs');
});

test('el autorregistro no permite el rol admin', () => {
  assert.equal(registerSchema.safeParse({ ...base, role: 'admin' }).success, false);
});

test('rechaza una postulacion con match fuera de rango', () => {
  assert.equal(applicationInput.safeParse({ ...offer, matchPct: 101 }).success, false);
  assert.equal(applicationInput.safeParse(offer).success, true);
});

test('la empresa no puede devolver una postulacion a enviada', () => {
  assert.equal(companyStatusInput.safeParse({ status: 'enviada' }).success, false);
  assert.equal(companyStatusInput.safeParse({ status: 'entrevista' }).success, true);
});

function permite(role: string | undefined, required: string): boolean {
  const res = { locals: role ? { role } : {} } as unknown as Response;
  let called = false;
  requireRole(required)({} as Request, res, (() => {
    called = true;
  }) as NextFunction);
  return called;
}

test('un estudiante no entra a una ruta de empresa', () => {
  assert.throws(
    () => permite('estudiante', 'empresa'),
    (error: unknown) => error instanceof AppError && error.status === 403,
  );
});

test('un token viejo sin rol se trata como estudiante', () => {
  assert.throws(
    () => permite(undefined, 'empresa'),
    (error: unknown) => error instanceof AppError && error.status === 403,
  );
});

test('una empresa si entra a su ruta', () => {
  assert.equal(permite('empresa', 'empresa'), true);
});
