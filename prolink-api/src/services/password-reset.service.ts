import { createHash, randomInt, timingSafeEqual } from 'node:crypto';

export const RESET_TTL_MS = 15 * 60 * 1000;
export const RESET_MAX_ATTEMPTS = 5;

/** Codigo de 6 digitos; se guarda hasheado, nunca en texto plano. */
export function createResetCode(): string {
  return randomInt(0, 1_000_000).toString().padStart(6, '0');
}

export function hashResetCode(code: string): string {
  return createHash('sha256').update(code).digest('hex');
}

export function isCodeValid(code: string, codeHash: string): boolean {
  const candidate = Buffer.from(hashResetCode(code), 'hex');
  const expected = Buffer.from(codeHash, 'hex');
  return candidate.length === expected.length && timingSafeEqual(candidate, expected);
}

export function isExpired(expiresAt: Date, now: Date = new Date()): boolean {
  return expiresAt.getTime() <= now.getTime();
}

export function canAttempt(attempts: number): boolean {
  return attempts < RESET_MAX_ATTEMPTS;
}
