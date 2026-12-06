import { Schema, Types, model } from 'mongoose';

export type ApplicationStatus = 'enviada' | 'en_revision' | 'entrevista' | 'no_seleccionada';

export interface IApplication {
  student: Types.ObjectId;
  offerId: string;
  offerTitle: string;
  company: string;
  matchPct: number;
  status: ApplicationStatus;
  appliedAt: Date;
}

const applicationSchema = new Schema<IApplication>(
  {
    student: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    offerId: { type: String, required: true, trim: true, maxlength: 80 },
    offerTitle: { type: String, required: true, trim: true, maxlength: 120 },
    company: { type: String, required: true, trim: true, maxlength: 80 },
    matchPct: { type: Number, required: true, min: 0, max: 100 },
    status: {
      type: String,
      enum: ['enviada', 'en_revision', 'entrevista', 'no_seleccionada'],
      default: 'en_revision',
      required: true,
    },
    appliedAt: { type: Date, default: Date.now, required: true },
  },
  { timestamps: true },
);

// Un estudiante no puede postularse dos veces a la misma oferta.
applicationSchema.index({ student: 1, offerId: 1 }, { unique: true });
applicationSchema.index({ company: 1, appliedAt: -1 });

export const Application = model<IApplication>('Application', applicationSchema);
