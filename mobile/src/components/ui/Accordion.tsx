import Ionicons from '@expo/vector-icons/Ionicons';
import { useState, type ReactNode } from 'react';
import { Pressable, StyleSheet, Text, View, type StyleProp, type ViewStyle } from 'react-native';

import { colors, radius, typography } from '@/theme';

type AccordionProps = {
  title: string;
  icon?: keyof typeof Ionicons.glyphMap;
  subtitle?: string;
  badge?: string | number;
  defaultOpen?: boolean;
  children: ReactNode;
  style?: StyleProp<ViewStyle>;
};

/**
 * Seccion colapsable: muestra solo el titulo y despliega el contenido al pulsar.
 * Sirve para pantallas con mucho texto sin perder informacion.
 */
export function Accordion({
  title,
  icon,
  subtitle,
  badge,
  defaultOpen = false,
  children,
  style,
}: AccordionProps) {
  const [open, setOpen] = useState(defaultOpen);

  return (
    <View style={[styles.wrapper, style]}>
      <Pressable
        accessibilityRole="button"
        accessibilityState={{ expanded: open }}
        accessibilityLabel={title}
        onPress={() => setOpen((prev) => !prev)}
        style={({ pressed }) => [styles.header, pressed && styles.pressed]}
      >
        {icon ? (
          <View style={[styles.icon, open && styles.iconOpen]}>
            <Ionicons name={icon} size={17} color={open ? colors.white : colors.navy} />
          </View>
        ) : null}
        <View style={styles.titleBlock}>
          <Text style={styles.title}>{title}</Text>
          {subtitle ? (
            <Text style={styles.subtitle} numberOfLines={1}>
              {subtitle}
            </Text>
          ) : null}
        </View>
        {badge !== undefined ? (
          <View style={styles.badge}>
            <Text style={styles.badgeText}>{badge}</Text>
          </View>
        ) : null}
        <Ionicons name={open ? 'chevron-up' : 'chevron-down'} size={18} color={colors.muted} />
      </Pressable>

      {open ? <View style={styles.body}>{children}</View> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    backgroundColor: colors.white,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    overflow: 'hidden',
  },
  pressed: {
    opacity: 0.85,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    padding: 14,
  },
  icon: {
    width: 34,
    height: 34,
    borderRadius: 10,
    backgroundColor: colors.ice,
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconOpen: {
    backgroundColor: colors.navy,
  },
  titleBlock: {
    flex: 1,
    gap: 1,
  },
  title: {
    ...typography.bodyStrong,
    color: colors.text,
    fontWeight: '700',
  },
  subtitle: {
    ...typography.tiny,
    color: colors.muted,
    fontWeight: '500',
  },
  badge: {
    minWidth: 22,
    borderRadius: radius.pill,
    backgroundColor: colors.ice2,
    paddingHorizontal: 7,
    paddingVertical: 2,
    alignItems: 'center',
  },
  badgeText: {
    ...typography.tiny,
    color: colors.navy,
    fontWeight: '800',
  },
  body: {
    paddingHorizontal: 14,
    paddingTop: 12,
    paddingBottom: 14,
    borderTopWidth: 1,
    borderTopColor: colors.border,
    gap: 8,
  },
});
