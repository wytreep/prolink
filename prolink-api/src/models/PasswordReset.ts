import { Schema, Types, model } from 'mongoose';

export interface IPasswordReset {
  user: Types.ObjectId;
  codeHash: string;
  expiresAt: Date;
  attempts: number;
}

const passwordResetSchema = new Schema<IPasswordReset>(
  {
    user: { type: Schema.Types.ObjectId, ref: 'User', required: true, unique: true },
    codeHash: { type: String, required: true },
    expiresAt: { type: Date, required: true },
    attempts: { type: Number, default: 0, required: true },
  },
  { timestamps: true },
);

// MongoDB elimina el documento cuando vence; el TTL es la ultima red de seguridad.
passwordResetSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

export const PasswordReset = model<IPasswordReset>('PasswordReset', passwordResetSchema);
