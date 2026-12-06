import Ionicons from '@expo/vector-icons/Ionicons';
import { router } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';

import { AppHeader } from '@/components/ui/AppHeader';
import { Badge } from '@/components/ui/Badge';
import { Banner } from '@/components/ui/Banner';
import { Button } from '@/components/ui/Button';
import { StatTile } from '@/components/ui/Card';
import { EmptyState, Screen } from '@/components/ui/Screen';
import { useAuth } from '@/context/AuthContext';
import { api } from '@/lib/api';
import { APPLICATION_STATUS as STATUS } from '@/lib/applications';
import { roleOf } from '@/lib/auth';
import { formatDate, initials } from '@/lib/format';
import { colors, radius, shadow, typography } from '@/theme';
import type { Application } from '@/types';

type CompanyStatus = 'en_revision' | 'entrevista' | 'no_seleccionada';

export default function CompanyApplicationsScreen() {
  const { user, token, isDemo } = useAuth();
  const isCompany = roleOf(user) === 'empresa';
  const [items, setItems] = useState<Application[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [updating, setUpdating] = useState<{ id: string; status: CompanyStatus } | null>(null);

  const load = useCallback(async () => {
    if (!token) return;
    setLoading(true);
    setError(null);
    try {
      const data = await api.companyApplications(token);
      setItems(data.items);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No pudimos cargar los postulantes.');
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    if (!token || isDemo) return;
    let active = true;
    api
      .companyApplications(token)
      .then((data) => {
        if (!active) return;
        setItems(data.items);
        setLoading(false);
      })
      .catch((err) => {
        if (!active) return;
        setError(err instanceof Error ? err.message : 'No pudimos cargar los postulantes.');
        setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [token, isDemo]);

  const updateStatus = async (id: string, status: CompanyStatus) => {
    if (!token) return;
    setUpdating({ id, status });
    setError(null);
    try {
      const updated = await api.updateApplicationStatus(token, id, status);
      setItems((prev) =>
        prev.map((item) => (item.id === id ? { ...item, status: updated.status } : item)),
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No pudimos actualizar la postulación.');
    } finally {
      setUpdating(null);
    }
  };

  if (!isCompany) {
    return (
      <View style={styles.screen}>
        <AppHeader eyebrow="Empresa" title="Postulantes" onBack={() => router.back()} />
        <Screen>
          <EmptyState
            icon="business-outline"
            title="Sección para empresas"
            message="Entra con una cuenta de empresa para ver quién se postuló a tus ofertas."
            actionLabel="Volver al perfil"
            onAction={() => router.replace('/perfil')}
          />
        </Screen>
      </View>
    );
  }

  if (!token || isDemo) {
    return (
      <View style={styles.screen}>
        <AppHeader eyebrow="Empresa" title="Postulantes" onBack={() => router.back()} />
        <Screen>
          <EmptyState
            icon="business-outline"
            title="Inicia sesión de nuevo"
            message="Necesitas una cuenta de empresa conectada para ver los postulantes."
            actionLabel="Volver al perfil"
            onAction={() => router.replace('/perfil')}
          />
        </Screen>
      </View>
    );
  }

  const reviewing = items.filter((item) => item.status === 'en_revision').length;
  const interviews = items.filter((item) => item.status === 'entrevista').length;

  return (
    <View style={styles.screen}>
      <AppHeader
        eyebrow="Empresa"
        title="Postulantes"
        subtitle={user?.company ?? 'Revisa quién se postuló a tus ofertas.'}
        onBack={() => router.back()}
      />
      <Screen contentStyle={styles.content}>
        <View style={styles.statsRow}>
          <StatTile
            icon="people-outline"
            label="Postulantes"
            value={String(items.length)}
            tone="navy"
          />
          <StatTile
            icon="time-outline"
            label="En revisión"
            value={String(reviewing)}
            tone="orange"
          />
          <StatTile
            icon="checkmark-circle-outline"
            label="Entrevistas"
            value={String(interviews)}
            tone="green"
          />
        </View>

        {error ? <Banner tone="error" title="No pudimos cargar los datos" message={error} /> : null}

        {loading ? (
          <View style={styles.center}>
            <ActivityIndicator color={colors.navy} />
            <Text style={styles.loadingText}>Cargando postulantes…</Text>
          </View>
        ) : items.length ? (
          <View style={styles.list}>
            {items.map((item) => {
              const meta = STATUS[item.status];
              const isUpdating = updating?.id === item.id;
              return (
                <View key={item.id} style={styles.card}>
                  <View style={styles.cardTop}>
                    <View style={[styles.avatar, { backgroundColor: `${meta.color}18` }]}>
                      <Text style={[styles.avatarText, { color: meta.color }]}>
                        {initials(item.studentName ?? 'Estudiante')}
                      </Text>
                    </View>
                    <View style={styles.titles}>
                      <Text style={styles.name}>{item.studentName ?? 'Estudiante'}</Text>
                      <Text style={styles.email}>{item.studentEmail ?? 'Sin correo'}</Text>
                    </View>
                    <Badge label={meta.label} tone={meta.tone} />
                  </View>

                  <View style={styles.offerRow}>
                    <Ionicons name="briefcase-outline" size={14} color={colors.muted} />
                    <Text style={styles.offer}>{item.offerTitle}</Text>
                  </View>

                  <View style={styles.metaRow}>
                    <View style={styles.metaItem}>
                      <Ionicons name="calendar-outline" size={13} color={colors.muted} />
                      <Text style={styles.metaText}>Postulada el {formatDate(item.appliedAt)}</Text>
                    </View>
                    <View style={styles.match}>
                      <Ionicons name="sparkles-outline" size={13} color={colors.greenDark} />
                      <Text style={styles.matchText}>{item.matchPct}% match</Text>
                    </View>
                  </View>

                  {item.status !== 'no_seleccionada' ? (
                    <View style={styles.actions}>
                      {item.status !== 'entrevista' ? (
                        <Button
                          title="Entrevista"
                          size="sm"
                          variant="secondary"
                          icon="people-outline"
                          style={styles.action}
                          disabled={isUpdating}
                          loading={isUpdating && updating.status === 'entrevista'}
                          onPress={() => void updateStatus(item.id, 'entrevista')}
                        />
                      ) : null}
                      <Button
                        title="No seleccionar"
                        size="sm"
                        variant="danger"
                        icon="close-circle-outline"
                        style={styles.action}
                        disabled={isUpdating}
                        loading={isUpdating && updating.status === 'no_seleccionada'}
                        onPress={() => void updateStatus(item.id, 'no_seleccionada')}
                      />
                    </View>
                  ) : null}
                </View>
              );
            })}
          </View>
        ) : (
          <EmptyState
            icon="people-outline"
            title="Aún no hay postulantes"
            message={`Cuando un estudiante se postule a una oferta de ${user?.company ?? 'tu empresa'}, aparecerá aquí.`}
            actionLabel="Actualizar"
            onAction={() => void load()}
          />
        )}
      </Screen>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: colors.bg,
  },
  content: {
    gap: 14,
  },
  statsRow: {
    flexDirection: 'row',
    gap: 10,
  },
  center: {
    alignItems: 'center',
    gap: 10,
    paddingVertical: 40,
  },
  loadingText: {
    ...typography.small,
    color: colors.muted,
  },
  list: {
    gap: 12,
  },
  card: {
    backgroundColor: colors.white,
    borderRadius: radius.lg,
    padding: 16,
    gap: 12,
    ...shadow.card,
  },
  cardTop: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  avatar: {
    width: 42,
    height: 42,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: {
    ...typography.bodyStrong,
    fontWeight: '700',
  },
  titles: {
    flex: 1,
    gap: 1,
  },
  name: {
    ...typography.title,
    color: colors.text,
  },
  email: {
    ...typography.tiny,
    color: colors.muted,
    fontWeight: '500',
  },
  offerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  offer: {
    flex: 1,
    ...typography.small,
    color: colors.navy,
    fontWeight: '600',
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
    flexWrap: 'wrap',
  },
  metaItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  metaText: {
    ...typography.tiny,
    color: colors.muted,
    fontWeight: '500',
  },
  match: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: colors.greenSoft,
    borderRadius: radius.pill,
    paddingHorizontal: 9,
    paddingVertical: 4,
  },
  matchText: {
    ...typography.tiny,
    color: colors.greenDark,
    fontWeight: '700',
  },
  actions: {
    flexDirection: 'row',
    gap: 8,
  },
  action: {
    flex: 1,
  },
});
