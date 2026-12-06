import type { Role, User } from '@/types';

/** Los usuarios guardados antes de EPIC-01 no tienen rol: son estudiantes. */
export function roleOf(user: User | null | undefined): Role {
  return user?.role ?? 'estudiante';
}
