import { Router } from 'express';
import mongoose from 'mongoose';
import {
  createApplication,
  listCompanyApplications,
  listMyApplications,
  updateApplicationStatus,
} from '../controllers/application.controller';
import { login, register } from '../controllers/auth.controller';
import { createTransaction, listTransactions, monthlySummary, syncTransactions } from '../controllers/finance.controller';
import { forgotPassword, resetPassword } from '../controllers/password-reset.controller';
import { requireAuth, requireRole } from '../middleware/auth';
import { asyncHandler } from '../utils/asyncHandler';

export const api = Router();

api.get('/health', (_req, res) => {
  const dbUp = mongoose.connection.readyState === 1;
  res.status(dbUp ? 200 : 503).json({ status: dbUp ? 'ok' : 'degraded', db: dbUp ? 'up' : 'down' });
});
api.post('/auth/register', asyncHandler(register));
api.post('/auth/login', asyncHandler(login));
api.post('/auth/forgot-password', asyncHandler(forgotPassword));
api.post('/auth/reset-password', asyncHandler(resetPassword));

// Modulo Finanzas (EPIC-07) - todas las rutas protegidas
api.use('/finance', requireAuth);
api.post('/finance/transactions', asyncHandler(createTransaction));
api.post('/finance/transactions/sync', asyncHandler(syncTransactions));
api.get('/finance/transactions', asyncHandler(listTransactions));
api.get('/finance/summary', asyncHandler(monthlySummary));

// Modulo Postulaciones (EPIC-01 / EPIC-03) - estudiantes y empresas.
api.use('/applications', requireAuth);
api.post('/applications', requireRole('estudiante'), asyncHandler(createApplication));
api.get('/applications/me', requireRole('estudiante'), asyncHandler(listMyApplications));
api.get('/applications/company', requireRole('empresa'), asyncHandler(listCompanyApplications));
api.patch('/applications/:id/status', requireRole('empresa'), asyncHandler(updateApplicationStatus));
