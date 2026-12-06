import { z } from 'zod';

export const APPLICATION_STATUSES = [
  'enviada',
  'en_revision',
  'entrevista',
  'no_seleccionada',
] as const;

// shortcut: la oferta y la empresa las envia el cliente porque las ofertas aun
// viven en la app; cuando migren al backend, la empresa se toma del servidor.
export const applicationInput = z.object({
  offerId: z.string().trim().min(1).max(80),
  offerTitle: z.string().trim().min(2).max(120),
  company: z.string().trim().min(2).max(80),
  matchPct: z.number().int().min(0).max(100),
});

/** La empresa solo puede mover la postulacion, no crearla ni reenviarla. */
export const companyStatusInput = z.object({
  status: z.enum(['en_revision', 'entrevista', 'no_seleccionada']),
});
