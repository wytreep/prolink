import cors from 'cors';
import express from 'express';
import rateLimit from 'express-rate-limit';
import helmet from 'helmet';
import { env } from './config/env';
import { errorHandler, notFound } from './middleware/errorHandler';
import { api } from './routes';

export const app = express();
app.disable('x-powered-by');

// En Render la app vive detras de un proxy: sin esto el rate limit ve la IP
// del proxy y rechaza las peticiones con ERR_ERL_UNEXPECTED_X_FORWARDED_FOR.
if (env.NODE_ENV === 'production') app.set('trust proxy', 1);

app.use(helmet());

// Apps nativas no envian Origin, asi que siguen funcionando con la lista vacia.
const allowedOrigins = (env.CORS_ORIGIN ?? '')
  .split(',')
  .map((origin) => origin.trim())
  .filter(Boolean);
app.use(cors(allowedOrigins.length > 0 ? { origin: allowedOrigins } : undefined));

app.use(express.json({ limit: '100kb' }));
app.use(rateLimit({ windowMs: 15 * 60 * 1000, limit: 300, standardHeaders: true, legacyHeaders: false }));
// Limite mas estricto en autenticacion (fuerza bruta).
app.use('/api/v1/auth', rateLimit({ windowMs: 15 * 60 * 1000, limit: 20 }));
app.use('/api/v1', api);
app.use(notFound);
app.use(errorHandler);
