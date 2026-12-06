import { Schema, model } from 'mongoose';

export type Role = 'estudiante' | 'empresa' | 'admin';

export interface IUser {
  name: string;
  email: string;
  passwordHash: string;
  role: Role;
  company?: string;
}

const userSchema = new Schema<IUser>(
  {
    name: { type: String, required: true, trim: true, maxlength: 80 },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    passwordHash: { type: String, required: true, select: false },
    role: {
      type: String,
      enum: ['estudiante', 'empresa', 'admin'],
      default: 'estudiante',
      required: true,
    },
    company: { type: String, trim: true, maxlength: 80 },
  },
  { timestamps: true },
);

export const User = model<IUser>('User', userSchema);
