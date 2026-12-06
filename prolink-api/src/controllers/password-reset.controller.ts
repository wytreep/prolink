import bcrypt from 'bcryptjs';
import type { Request, Response } from 'express';
import { env } from '../config/env';
import { PasswordReset } from '../models/PasswordReset';
import { User } from '../models/User';
import { forgotSchema, resetSchema } from '../schemas/password-reset';
import { sendResetCode } from '../services/mail.service';
import {
  canAttempt,
  createResetCode,
  hashResetCode,
  isCodeValid,
  isExpired,
  RESET_TTL_MS,
} from '../services/password-reset.service';
import { AppError } from '../utils/errors';

// Misma respuesta exista o no la cuenta: evita enumerar correos registrados.
const GENERIC = 'Si el correo está registrado, enviamos un código de recuperación.';

export async function forgotPassword(req: Request, res: Response): Promise<void> {
  const { email } = forgotSchema.parse(req.body);

  if (!env.SMTP_HOST && env.NODE_ENV === 'production') {
    throw new AppError(503, 'La recuperación por correo no está configurada.');
  }

  const user = await User.findOne({ email });
  if (!user) {
    res.json({ message: GENERIC });
    return;
  }

  const code = createResetCode();
  await PasswordReset.findOneAndUpdate(
    { user: user._id },
    {
      codeHash: hashResetCode(code),
      expiresAt: new Date(Date.now() + RESET_TTL_MS),
      attempts: 0,
    },
    { upsert: true, returnDocument: 'after' },
  );

  let mailed = false;
  try {
    await sendResetCode(user.email, code);
    mailed = true;
  } catch {
    // Sin SMTP en desarrollo se devuelve el codigo para poder probar el flujo.
    if (env.NODE_ENV === 'production') {
      console.error('No se pudo enviar el codigo de recuperacion por correo.');
    }
  }

  res.json({
    message: GENERIC,
    ...(!mailed && env.NODE_ENV !== 'production' ? { devCode: code } : {}),
  });
}

export async function resetPassword(req: Request, res: Response): Promise<void> {
  const { email, code, password } = resetSchema.parse(req.body);

  const user = await User.findOne({ email });
  const reset = user ? await PasswordReset.findOne({ user: user._id }) : null;
  if (!user || !reset || isExpired(reset.expiresAt) || !canAttempt(reset.attempts)) {
    throw new AppError(400, 'El código es inválido o venció');
  }

  if (!isCodeValid(code, reset.codeHash)) {
    reset.attempts += 1;
    await reset.save();
    throw new AppError(400, 'El código es inválido o venció');
  }

  await User.updateOne({ _id: user._id }, { passwordHash: await bcrypt.hash(password, 12) });
  await reset.deleteOne();
  res.json({ message: 'Contraseña actualizada. Inicia sesión con tu nueva clave.' });
}
