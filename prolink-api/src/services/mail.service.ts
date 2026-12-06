import nodemailer from 'nodemailer';
import type { Transporter } from 'nodemailer';
import { env } from '../config/env';

export function isMailConfigured(): boolean {
  return Boolean(env.SMTP_HOST && env.SMTP_USER && env.SMTP_PASS);
}

let transporter: Transporter | null = null;

function getTransporter(): Transporter {
  transporter ??= nodemailer.createTransport({
    host: env.SMTP_HOST,
    port: env.SMTP_PORT,
    secure: env.SMTP_PORT === 465,
    auth: { user: env.SMTP_USER as string, pass: env.SMTP_PASS as string },
  });
  return transporter;
}

export async function sendResetCode(to: string, code: string): Promise<void> {
  if (!isMailConfigured()) throw new Error('SMTP no configurado');
  await getTransporter().sendMail({
    from: env.MAIL_FROM ?? env.SMTP_USER,
    to,
    subject: 'Código para restablecer tu contraseña · ProLink',
    text: `Tu código de ProLink es ${code}. Vence en 15 minutos. Si no lo solicitaste, ignora este correo.`,
    html: [
      `<p>Tu código de ProLink es <strong>${code}</strong>.</p>`,
      '<p>Vence en 15 minutos. Si no lo solicitaste, ignora este correo.</p>',
    ].join(''),
  });
}
