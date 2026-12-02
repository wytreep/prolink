import assert from 'node:assert/strict';
import { test } from 'node:test';
import { buildLocalSummary, buildSummary, computeTargets } from '../src/lib/budget';
import { emptyCV, isSeededCV, SEEDED_CITY, SEEDED_HEADLINE, SEEDED_SUMMARY } from '../src/lib/cv';
import {
  currentMonth,
  formatCOP,
  inputDateToIso,
  monthOf,
  parseAmountInput,
  shiftMonth,
} from '../src/lib/format';
import { matchScore, matchedSkills, missingSkills } from '../src/data/offers';
import type { Offer, Transaction } from '../src/types';

const offer = (skills: string[]): Offer => ({ skills }) as Offer;

const tx = (
  date: string,
  type: 'income' | 'expense',
  amountCop: number,
  bucket?: 'needs' | 'wants' | 'savings',
): Transaction =>
  ({ clientId: 'x', date, type, amountCop, bucket, description: 'x', pending: false, createdAt: date }) as Transaction;

// ---------- format.ts ----------

test('parseAmountInput limpia separadores y simbolos', () => {
  assert.equal(parseAmountInput('1.025.000'), 1_025_000);
  assert.equal(parseAmountInput('$ 200.000'), 200_000);
  assert.equal(parseAmountInput(''), 0);
  assert.equal(parseAmountInput('abc'), 0);
});

test('inputDateToIso acepta DD/MM/AAAA', () => {
  const iso = inputDateToIso('01/12/2026');
  assert.ok(iso);
  const d = new Date(iso);
  assert.equal(d.getDate(), 1);
  assert.equal(d.getMonth(), 11);
  assert.equal(d.getFullYear(), 2026);
});

test('inputDateToIso rechaza fechas inexistentes y formatos raros', () => {
  assert.equal(inputDateToIso('31/02/2026'), null);
  assert.equal(inputDateToIso('2026-12-01'), null);
  assert.equal(inputDateToIso(''), null);
});

test('monthOf toma el mes del ISO', () => {
  assert.equal(monthOf('2026-12-01T17:00:00.000Z'), '2026-12');
});

test('shiftMonth cruza el ano en ambos sentidos', () => {
  assert.equal(shiftMonth('2026-12', 1), '2027-01');
  assert.equal(shiftMonth('2026-01', -1), '2025-12');
});

test('currentMonth usa la fecha local', () => {
  assert.equal(currentMonth(new Date(2026, 11, 15)), '2026-12');
});

test('formatCOP muestra separador de miles', () => {
  assert.ok(formatCOP(2_050_000).includes('2.050.000'));
});

// ---------- budget.ts (regla 50/30/20) ----------

test('computeTargets reparte 2.050.000 en 50/30/20 exacto', () => {
  assert.deepEqual(computeTargets(2_050_000), { needs: 1_025_000, wants: 615_000, savings: 410_000 });
});

test('computeTargets deja el residuo en ahorro', () => {
  const t = computeTargets(1_000_001);
  assert.equal(t.needs + t.wants + t.savings, 1_000_001);
  assert.equal(t.savings, 200_001);
});

test('buildSummary marca ok, warning y exceeded', () => {
  const s = buildSummary(1_000_000, { needs: 300_000, wants: 240_000, savings: 250_000 });
  assert.deepEqual(s.map((b) => b.status), ['ok', 'warning', 'exceeded']);
  assert.equal(s[1]?.usedPct, 80);
});

test('buildSummary sin ingreso no divide por cero', () => {
  const s = buildSummary(0, { needs: 5_000, wants: 0, savings: 0 });
  assert.equal(s[0]?.status, 'exceeded');
  assert.equal(s[1]?.usedPct, 0);
});

test('buildLocalSummary solo cuenta el mes pedido', () => {
  const summary = buildLocalSummary('2026-12', [
    tx('2026-12-01T17:00:00.000Z', 'income', 1_000_000),
    tx('2026-12-02T17:00:00.000Z', 'expense', 200_000, 'needs'),
    tx('2026-11-30T17:00:00.000Z', 'expense', 999_999, 'wants'),
  ]);
  assert.equal(summary.incomeCop, 1_000_000);
  assert.equal(summary.totalSpentCop, 200_000);
  assert.equal(summary.balanceCop, 800_000);
});

test('buildLocalSummary incluye pendientes offline', () => {
  const pending = { ...tx('2026-12-03T17:00:00.000Z', 'expense', 50_000, 'wants'), pending: true };
  const summary = buildLocalSummary('2026-12', [pending]);
  assert.equal(summary.totalSpentCop, 50_000);
});

// ---------- matchScore ----------

test('matchScore: oferta sin habilidades da 100', () => {
  assert.equal(matchScore(offer([]), []), 100);
});

test('matchScore: sin habilidades en el CV da 40', () => {
  assert.equal(matchScore(offer(['React', 'Node.js', 'SQL', 'Git', 'Ingles']), []), 40);
});

test('matchScore: todas las habilidades da 100', () => {
  assert.equal(matchScore(offer(['React', 'Node.js']), ['React', 'Node.js']), 100);
});

test('matchScore: 4 de 5 da 88', () => {
  assert.equal(matchScore(offer(['React', 'Node.js', 'SQL', 'Git', 'Ingles']), ['React', 'Node.js', 'SQL', 'Git']), 88);
});

test('matchScore ignora mayusculas y espacios', () => {
  assert.equal(matchScore(offer(['React']), ['  react ']), 100);
});

test('matchedSkills y missingSkills separan correctamente', () => {
  const o = offer(['React', 'Node.js', 'SQL']);
  assert.deepEqual(matchedSkills(o, ['react']), ['React']);
  assert.deepEqual(missingSkills(o, ['react']), ['Node.js', 'SQL']);
});

// ---------- hoja de vida ----------

test('un usuario nuevo empieza con la hoja de vida vacia', () => {
  const cv = emptyCV('Juan Perez', 'juan@uniajc.edu.co');
  assert.equal(cv.fullName, 'Juan Perez');
  assert.equal(cv.email, 'juan@uniajc.edu.co');
  assert.equal(cv.headline, '');
  assert.equal(cv.phone, '');
  assert.equal(cv.city, '');
  assert.equal(cv.summary, '');
  assert.deepEqual(cv.skills, []);
  assert.deepEqual(cv.experience, []);
  assert.deepEqual(cv.education, []);
});

test('detecta el CV de ejemplo sembrado en cuentas reales', () => {
  const seeded = {
    ...emptyCV('x', 'x@x.co'),
    headline: SEEDED_HEADLINE,
    city: SEEDED_CITY,
    summary: SEEDED_SUMMARY,
  };
  assert.equal(isSeededCV(seeded), true);
});

test('no confunde un CV editado con el de ejemplo', () => {
  const cv = { ...emptyCV('x', 'x@x.co'), headline: 'Desarrollador junior', summary: 'Mi resumen propio.' };
  assert.equal(isSeededCV(cv), false);
});

test('un CV vacio solo cumple el correo y el nombre', () => {
  const cv = emptyCV('Juan Perez', 'juan@uniajc.edu.co');
  const checks = [
    cv.fullName.trim().length > 2,
    cv.headline.trim().length > 3,
    /\S+@\S+\.\S+/.test(cv.email),
    cv.phone.trim().length >= 7,
    cv.city.trim().length > 2,
    cv.summary.trim().length >= 40,
    cv.skills.length >= 3,
    cv.experience.length > 0,
    cv.education.length > 0,
  ];
  assert.equal(checks.filter(Boolean).length, 2);
});
