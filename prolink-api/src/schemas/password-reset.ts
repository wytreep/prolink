import { z } from 'zod';

const email = z.string().trim().toLowerCase().email();

export const forgotSchema = z.object({ email });

export const resetSchema = z.object({
  email,
  code: z.string().trim().regex(/^\d{6}$/, 'El código debe tener 6 dígitos'),
  password: z.string().min(8).max(72), // 72 bytes: limite real de bcrypt
});
