import { z } from 'zod';

export const registerSchema = z
  .object({
    name: z.string().trim().min(2).max(80),
    email: z.string().trim().toLowerCase().email(),
    password: z.string().min(8).max(72), // 72 bytes: limite real de bcrypt
    // Sin rol, la cuenta es de estudiante: los APK anteriores siguen funcionando.
    role: z.enum(['estudiante', 'empresa']).default('estudiante'),
    company: z.string().trim().min(2).max(80).optional(),
  })
  .superRefine((value, ctx) => {
    if (value.role === 'empresa' && !value.company) {
      ctx.addIssue({ code: 'custom', path: ['company'], message: 'Selecciona la empresa' });
    }
  });

export const loginSchema = z.object({
  email: z.string().trim().toLowerCase().email(),
  password: z.string().min(1),
});
