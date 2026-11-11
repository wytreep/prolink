import mongoose from 'mongoose';
import { app } from './app';
import { env } from './config/env';

async function main(): Promise<void> {
  // Si la base no responde, las consultas fallan rapido en lugar de quedar
  // bufferizadas hasta 30 s. La app puede mostrar un error claro y encolar.
  mongoose.set('bufferCommands', false);
  await mongoose.connect(env.MONGODB_URI, { serverSelectionTimeoutMS: 5000 });
  console.log('MongoDB conectado');
  mongoose.connection.on('disconnected', () => console.warn('MongoDB desconectado'));
  mongoose.connection.on('reconnected', () => console.log('MongoDB reconectado'));
  const server = app.listen(env.PORT, () => console.log(`ProLink API escuchando en :${env.PORT}`));
  const shutdown = (): void => { server.close(() => void mongoose.disconnect()); };
  process.on('SIGTERM', shutdown);
  process.on('SIGINT', shutdown);
}
main().catch((e) => { console.error('Fallo al iniciar', e); process.exit(1); });
