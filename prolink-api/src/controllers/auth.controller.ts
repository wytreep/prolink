import bcrypt from 'bcryptjs';
import type { Request, Response } from 'express';
import jwt from 'jsonwebtoken';
import { env } from '../config/env';
import { User, type Role } from '../models/User';
import { loginSchema, registerSchema } from '../schemas/auth';
import { AppError } from '../utils/errors';

const signToken = (userId: string, role: Role, company?: string): string =>
  jwt.sign(company ? { role, company } : { role }, env.JWT_SECRET, {
    subject: userId,
    algorithm: 'HS256',
    expiresIn: env.JWT_EXPIRES_IN as jwt.SignOptions['expiresIn'],
  });

const toUserResponse = (user: { id: string; name: string; email: string; role: Role; company?: string }) => ({
  id: user.id,
  name: user.name,
  email: user.email,
  role: user.role,
  ...(user.company ? { company: user.company } : {}),
});

export async function register(req: Request, res: Response): Promise<void> {
  const { name, email, password, role, company } = registerSchema.parse(req.body);
  if (await User.exists({ email })) throw new AppError(409, 'El correo ya esta registrado');
  const user = await User.create({
    name,
    email,
    passwordHash: await bcrypt.hash(password, 12),
    role,
    company: role === 'empresa' ? company : undefined,
  });
  res.status(201).json({
    token: signToken(user.id as string, user.role, user.company),
    user: toUserResponse({
      id: user.id as string,
      name: user.name,
      email: user.email,
      role: user.role,
      company: user.company,
    }),
  });
}

export async function login(req: Request, res: Response): Promise<void> {
  const { email, password } = loginSchema.parse(req.body);
  const user = await User.findOne({ email }).select('+passwordHash');
  // Mismo mensaje para usuario inexistente y clave erronea: evita enumeracion de cuentas.
  if (!user || !(await bcrypt.compare(password, user.passwordHash))) {
    throw new AppError(401, 'Credenciales invalidas');
  }
  res.json({
    token: signToken(user.id as string, user.role, user.company),
    user: toUserResponse({
      id: user.id as string,
      name: user.name,
      email: user.email,
      role: user.role,
      company: user.company,
    }),
  });
}
