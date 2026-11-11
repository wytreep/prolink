import Ionicons from '@expo/vector-icons/Ionicons';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { colors, radius, typography } from '@/theme';

export type SkillTone = 'owned' | 'missing' | 'neutral';

const TONES: Record<SkillTone, { bg: string; fg: string }> = {
  owned: { bg: colors.greenSoft, fg: colors.greenDark },
  missing: { bg: colors.orangeSoft, fg: colors.orangeDark },
  neutral: { bg: colors.ice, fg: colors.navy },
};

const ICONS: { match: RegExp; icon: keyof typeof Ionicons.glyphMap }[] = [
  { match: /react/, icon: 'logo-react' },
  { match: /typescript|^ts$/, icon: 'code-slash-outline' },
  { match: /javascript|^js$/, icon: 'logo-javascript' },
  { match: /node/, icon: 'logo-nodejs' },
  { match: /html/, icon: 'logo-html5' },
  { match: /css/, icon: 'logo-css3' },
  { match: /python/, icon: 'logo-python' },
  { match: /linux/, icon: 'logo-tux' },
  { match: /git|github/, icon: 'git-branch-outline' },
  { match: /sql|base de datos|mongodb/, icon: 'server-outline' },
  { match: /docker|contenedor/, icon: 'logo-docker' },
  { match: /aws|azure|nube|cloud/, icon: 'cloud-outline' },
  { match: /excel|power bi|anal[ií]tica|datos|m[eé]tricas/, icon: 'bar-chart-outline' },
  { match: /testing|pruebas|qa/, icon: 'bug-outline' },
  { match: /jira|scrum|[aá]gil/, icon: 'list-outline' },
  { match: /redes sociales|social/, icon: 'share-social-outline' },
  { match: /redes|wifi/, icon: 'wifi-outline' },
  { match: /seguridad|security/, icon: 'shield-checkmark-outline' },
  { match: /windows|soporte/, icon: 'logo-windows' },
  { match: /comunicaci[oó]n|cliente|ventas/, icon: 'chatbubbles-outline' },
  { match: /detalle|atenci[oó]n/, icon: 'eye-outline' },
  { match: /investigaci[oó]n/, icon: 'search-outline' },
  { match: /prototipado|dise[nñ]o/, icon: 'color-palette-outline' },
  { match: /figma/, icon: 'logo-figma' },
  { match: /copywriting|redacci[oó]n/, icon: 'create-outline' },
];

/** Devuelve un icono representativo para una habilidad (Node.js, React, SQL...). */
export function skillIcon(skill: string): keyof typeof Ionicons.glyphMap {
  const key = skill
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim()
    .toLowerCase();
  return ICONS.find((item) => item.match.test(key))?.icon ?? 'pricetag-outline';
}

type SkillChipProps = {
  label: string;
  tone?: SkillTone;
  onPress?: () => void;
  onRemove?: () => void;
  trailingIcon?: keyof typeof Ionicons.glyphMap;
};

/** Chip compacto de habilidad con icono, para reemplazar listas de texto. */
export function SkillChip({
  label,
  tone = 'neutral',
  onPress,
  onRemove,
  trailingIcon,
}: SkillChipProps) {
  const palette = TONES[tone];
  const interactive = Boolean(onPress || onRemove);

  const content = (
    <>
      <Ionicons name={skillIcon(label)} size={13} color={palette.fg} />
      <Text style={[styles.text, { color: palette.fg }]}>{label}</Text>
      {onRemove ? <Ionicons name="close" size={13} color={palette.fg} /> : null}
      {trailingIcon ? <Ionicons name={trailingIcon} size={13} color={palette.fg} /> : null}
    </>
  );

  const baseStyle = [styles.chip, { backgroundColor: palette.bg }];

  if (!interactive) {
    return <View style={baseStyle}>{content}</View>;
  }

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={onRemove ? `Quitar ${label}` : label}
      onPress={onPress ?? onRemove}
      style={({ pressed }) => [...baseStyle, pressed && styles.pressed]}
    >
      {content}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    borderRadius: radius.pill,
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  pressed: {
    opacity: 0.75,
  },
  text: {
    ...typography.small,
    fontWeight: '700',
  },
});
