import { z } from 'zod';

/**
 * Esquemas del modulo Finanzas. Viven aparte del controlador para poder
 * probarlos sin levantar Express ni conectarse a MongoDB.
 */
export const txInput = z
  .object({
    clientId: z.string().uuid(),
    type: z.enum(['income', 'expense']),
    bucket: z.enum(['needs', 'wants', 'savings']).optional(),
    amountCop: z.number().int().positive().max(10_000_000_000),
    description: z.string().trim().min(1).max(120),
    date: z.coerce.date(),
  })
  .refine((t) => (t.type === 'expense' ? t.bucket !== undefined : t.bucket === undefined), {
    message: 'Los gastos requieren bucket; los ingresos no lo admiten',
    path: ['bucket'],
  });

export const batchInput = z.object({ transactions: z.array(txInput).min(1).max(100) });

export const monthQuery = z.object({ month: z.string().regex(/^\d{4}-(0[1-9]|1[0-2])$/) });

export type TxInput = z.infer<typeof txInput>;
