import type Ionicons from '@expo/vector-icons/Ionicons';

import type { BadgeTone } from '@/components/ui/Badge';
import { colors } from '@/theme';
import type { ApplicationStatus } from '@/types';

export const APPLICATION_STATUS: Record<
  ApplicationStatus,
  { label: string; tone: BadgeTone; icon: keyof typeof Ionicons.glyphMap; color: string }
> = {
  enviada: { label: 'Enviada', tone: 'blue', icon: 'send-outline', color: colors.blue },
  en_revision: {
    label: 'En revisión',
    tone: 'yellow',
    icon: 'time-outline',
    color: colors.yellow,
  },
  entrevista: {
    label: 'Entrevista',
    tone: 'green',
    icon: 'people-outline',
    color: colors.greenDark,
  },
  no_seleccionada: {
    label: 'No seleccionada',
    tone: 'red',
    icon: 'close-circle-outline',
    color: colors.redDark,
  },
};
