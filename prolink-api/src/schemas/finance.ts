import { z } from 'zod';

/**
 * Esquemas del modulo Finanzas. Viven aparte del controlador para poder
 * probarlos sin levantar Express ni conectarse a MongoDB.
 */
/**
 * Acepta ISO completo (con hora) o una fecha suelta `YYYY-MM-DD`. La fecha
 * suelta se interpreta al mediodia de Colombia para que no caiga en el dia
 * anterior por el desfase UTC.
 */
const isoDate = z
  .union([z.string(), z.number(), z.date()])
  .transform((value) => {
    if (typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value.trim())) {
      return new Date(`${value.trim()}T12:00:00-05:00`);
    }
    return new Date(value);
  })
  .refine((date) => !Number.isNaN(date.getTime()), { message: 'Fecha invalida' });

export const txInput = z
  .object({
    clientId: z.string().uuid(),
    type: z.enum(['income', 'expense']),
    bucket: z.enum(['needs', 'wants', 'savings']).optional(),
    amountCop: z.number().int().positive().max(10_000_000_000),
    description: z.string().trim().min(1).max(120),
    date: isoDate,
  })
  .refine((t) => (t.type === 'expense' ? t.bucket !== undefined : t.bucket === undefined), {
    message: 'Los gastos requieren bucket; los ingresos no lo admiten',
    path: ['bucket'],
  });

export const batchInput = z.object({ transactions: z.array(txInput).min(1).max(100) });

export const monthQuery = z.object({ month: z.string().regex(/^\d{4}-(0[1-9]|1[0-2])$/) });

export type TxInput = z.infer<typeof txInput>;
