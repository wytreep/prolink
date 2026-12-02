/**
 * Variables de entorno para las pruebas de integracion.
 *
 * IMPORTANTE: este archivo debe importarse ANTES que cualquier modulo de src/,
 * porque src/config/env.ts valida process.env al cargarse y falla si faltan
 * valores. dotenv no pisa variables ya definidas, asi que un .env real nunca
 * se mezcla con las pruebas.
 */
export const TEST_JWT_SECRET = 'secreto-solo-para-pruebas-0123456789abcdef';

process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = TEST_JWT_SECRET;
process.env.JWT_EXPIRES_IN = '1h';
// Marcador: las pruebas usan una BD en memoria, nunca se conectan a esta URI.
process.env.MONGODB_URI = 'mongodb://127.0.0.1:27017/prolink-test-no-usada';
