import type { NextFunction, Request, Response } from 'express';
import mongoose from 'mongoose';
import { ZodError } from 'zod';
import { AppError } from '../utils/errors';

export function notFound(_req: Request, res: Response): void {
  res.status(404).json({ error: 'Ruta no encontrada' });
}

export function errorHandler(err: unknown, _req: Request, res: Response, _next: NextFunction): void {
  if (err instanceof ZodError) {
    res.status(400).json({ error: 'Datos invalidos', details: err.issues.map((i) => ({ path: i.path.join('.'), message: i.message })) });
    return;
  }
  if (err instanceof AppError) {
    res.status(err.status).json({ error: err.message });
    return;
  }
  const name = err instanceof Error ? err.name : '';
  const code = (err as { code?: number } | null)?.code;
  if (code === 11000) {
    res.status(409).json({ error: 'El recurso ya existe' });
    return;
  }
  if (name === 'ValidationError' || name === 'CastError') {
    res.status(400).json({ error: 'Datos invalidos' });
    return;
  }
  // Fallos de conexion/autenticacion con MongoDB Atlas: no son errores del
  // cliente ni del servidor, la base no esta disponible en este momento.
  if (err instanceof mongoose.Error || name.startsWith('Mongo') || name.startsWith('Mongoose')) {
    console.error('Error de base de datos:', name, err instanceof Error ? err.message : err);
    res.status(503).json({ error: 'Base de datos no disponible. Intenta de nuevo en unos segundos.' });
    return;
  }
  console.error(err); // En produccion: logger estructurado; nunca devolver el stack al cliente.
  res.status(500).json({ error: 'Error interno del servidor' });
}
