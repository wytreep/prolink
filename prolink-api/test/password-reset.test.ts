import assert from 'node:assert/strict';
import { test } from 'node:test';
import { forgotSchema, resetSchema } from '../src/schemas/password-reset';
import {
  canAttempt,
  createResetCode,
  hashResetCode,
  isCodeValid,
  isExpired,
  RESET_MAX_ATTEMPTS,
  RESET_TTL_MS,
} from '../src/services/password-reset.service';

test('el codigo tiene 6 digitos', () => {
  for (let i = 0; i < 20; i += 1) assert.match(createResetCode(), /^\d{6}$/);
});

test('el hash no expone el codigo y valida solo el correcto', () => {
  const code = createResetCode();
  const hash = hashResetCode(code);
  assert.notEqual(hash, code);
  assert.equal(isCodeValid(code, hash), true);
  assert.equal(isCodeValid(code === '000000' ? '111111' : '000000', hash), false);
});

test('el codigo vence a los 15 minutos', () => {
  const now = new Date('2026-12-06T12:00:00Z');
  assert.equal(isExpired(new Date(now.getTime() + RESET_TTL_MS), now), false);
  assert.equal(isExpired(now, now), true);
  assert.equal(isExpired(new Date(now.getTime() - 1), now), true);
});

test('bloquea despues de 5 intentos', () => {
  assert.equal(canAttempt(RESET_MAX_ATTEMPTS - 1), true);
  assert.equal(canAttempt(RESET_MAX_ATTEMPTS), false);
});

test('exige codigo de 6 digitos y clave de 8 o mas', () => {
  const base = { email: 'laura@uniajc.edu.co', code: '123456', password: 'Clave12345' };
  assert.equal(resetSchema.safeParse(base).success, true);
  assert.equal(resetSchema.safeParse({ ...base, code: '12345' }).success, false);
  assert.equal(resetSchema.safeParse({ ...base, code: 'abcdef' }).success, false);
  assert.equal(resetSchema.safeParse({ ...base, password: 'corta' }).success, false);
});

test('normaliza el correo en la solicitud', () => {
  const parsed = forgotSchema.parse({ email: '  LAURA@UNIAJC.EDU.CO ' });
  assert.equal(parsed.email, 'laura@uniajc.edu.co');
});
