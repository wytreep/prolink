import type { CVData } from '@/types';

export const SEEDED_HEADLINE = 'Ingeniería de Sistemas · 8vo semestre';
export const SEEDED_CITY = 'Cali, Colombia';
export const SEEDED_SUMMARY =
  'Estudiante de Ingeniería de Sistemas interesada en desarrollo de producto, experiencia de usuario y análisis de datos. Busco mi primera práctica para aportar en equipos ágiles y seguir aprendiendo.';

/**
 * Hoja de vida de un usuario real recién registrado: solo se precargan el
 * nombre y el correo de la cuenta. Todo lo demás lo escribe el estudiante.
 */
export function emptyCV(name: string, email: string): CVData {
  return {
    fullName: name,
    headline: '',
    email,
    phone: '',
    city: '',
    summary: '',
    skills: [],
    experience: [],
    education: [],
  };
}

/**
 * Detecta el CV de ejemplo que versiones anteriores sembraban a los usuarios
 * reales. Sirve para limpiarlo una sola vez al cargar la app.
 */
export function isSeededCV(cv: CVData): boolean {
  return (
    cv.headline === SEEDED_HEADLINE && cv.city === SEEDED_CITY && cv.summary === SEEDED_SUMMARY
  );
}
