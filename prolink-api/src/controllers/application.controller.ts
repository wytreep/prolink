import type { Request, Response } from 'express';
import { Types } from 'mongoose';
import { Application, type ApplicationStatus } from '../models/Application';
import { applicationInput, companyStatusInput } from '../schemas/application';
import { AppError } from '../utils/errors';

type PopulatedStudent = { name: string; email: string };

type ApplicationLike = {
  id: string;
  offerId: string;
  offerTitle: string;
  company: string;
  matchPct: number;
  status: ApplicationStatus;
  appliedAt: Date;
};

function toDto(doc: ApplicationLike, student?: PopulatedStudent) {
  return {
    id: doc.id,
    offerId: doc.offerId,
    offerTitle: doc.offerTitle,
    company: doc.company,
    matchPct: doc.matchPct,
    status: doc.status,
    appliedAt: new Date(doc.appliedAt).toISOString(),
    ...(student ? { studentName: student.name, studentEmail: student.email } : {}),
  };
}

export async function createApplication(req: Request, res: Response): Promise<void> {
  const input = applicationInput.parse(req.body);
  const student = res.locals.userId as string;

  // Idempotente: reintentar una postulacion ya enviada devuelve la existente.
  const existing = await Application.findOne({ student, offerId: input.offerId });
  if (existing) {
    res.status(200).json(toDto(existing));
    return;
  }

  try {
    const created = await Application.create({ ...input, student, appliedAt: new Date() });
    res.status(201).json(toDto(created));
  } catch (error) {
    if ((error as { code?: number }).code === 11000) {
      const duplicate = await Application.findOne({ student, offerId: input.offerId });
      if (duplicate) {
        res.status(200).json(toDto(duplicate));
        return;
      }
    }
    throw error;
  }
}

export async function listMyApplications(_req: Request, res: Response): Promise<void> {
  const docs = await Application.find({ student: res.locals.userId }).sort({ appliedAt: -1 });
  res.json({ items: docs.map((doc) => toDto(doc)) });
}

export async function listCompanyApplications(_req: Request, res: Response): Promise<void> {
  const company = res.locals.company as string;
  if (!company) throw new AppError(400, 'La cuenta no tiene una empresa asociada');

  const docs = await Application.find({ company })
    .sort({ appliedAt: -1 })
    .populate<{ student: PopulatedStudent }>('student', 'name email');
  res.json({ items: docs.map((doc) => toDto(doc, doc.student)) });
}

export async function updateApplicationStatus(req: Request, res: Response): Promise<void> {
  const { status } = companyStatusInput.parse(req.body);
  const { id } = req.params;
  if (!id || !Types.ObjectId.isValid(id)) throw new AppError(404, 'Postulacion no encontrada');

  const doc = await Application.findById(id);
  if (!doc) throw new AppError(404, 'Postulacion no encontrada');
  // Una empresa solo mueve las postulaciones de sus propias ofertas.
  if (!res.locals.company || doc.company !== res.locals.company) {
    throw new AppError(403, 'No puedes modificar postulaciones de otra empresa');
  }

  doc.status = status;
  await doc.save();
  res.json(toDto(doc));
}
