import type { NextFunction, Request, Response } from 'express';
import jwt from 'jsonwebtoken';
import { env } from '../config/env';
import { AppError } from '../utils/errors';

export function requireAuth(req: Request, res: Response, next: NextFunction): void {
  const header = req.headers.authorization;
  if (!header?.startsWith('Bearer ')) throw new AppError(401, 'Token requerido');
  try {
    const payload = jwt.verify(header.slice(7), env.JWT_SECRET, { algorithms: ['HS256'] });
    if (typeof payload === 'string' || typeof payload.sub !== 'string') throw new Error();
    res.locals.userId = payload.sub;
    // Tokens emitidos antes de los roles no traen el campo: son estudiantes.
    res.locals.role = typeof payload.role === 'string' ? payload.role : 'estudiante';
    res.locals.company = typeof payload.company === 'string' ? payload.company : '';
    next();
  } catch {
    throw new AppError(401, 'Token invalido o expirado');
  }
}

export function requireRole(...roles: string[]) {
  return (_req: Request, res: Response, next: NextFunction): void => {
    if (!roles.includes(res.locals.role ?? 'estudiante')) {
      throw new AppError(403, 'No tienes permisos para esta accion');
    }
    next();
  };
}
