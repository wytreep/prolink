import assert from 'node:assert/strict';
import { test } from 'node:test';
import { roleOf } from '../src/lib/auth';
import type { User } from '../src/types';

const user = (overrides: Partial<User> = {}): User => ({
  id: '1',
  name: 'Laura Gomez',
  email: 'laura@uniajc.edu.co',
  ...overrides,
});

test('un usuario guardado antes de los roles se trata como estudiante', () => {
  assert.equal(roleOf(user()), 'estudiante');
});

test('una empresa conserva su rol', () => {
  assert.equal(roleOf(user({ role: 'empresa', company: 'Nexora Labs' })), 'empresa');
});

test('sin sesion se asume estudiante', () => {
  assert.equal(roleOf(null), 'estudiante');
});
