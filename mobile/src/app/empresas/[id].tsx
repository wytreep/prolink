import Ionicons from '@expo/vector-icons/Ionicons';
import { router, useLocalSearchParams } from 'expo-router';
import { Linking, Pressable, StyleSheet, Text, View } from 'react-native';

import { OfferCard } from '@/components/OfferCard';
import { AppHeader } from '@/components/ui/AppHeader';
import { Badge } from '@/components/ui/Badge';
import { Card, StatTile } from '@/components/ui/Card';
import { EmptyState, Screen, SectionHeader } from '@/components/ui/Screen';
import { useAuth } from '@/context/AuthContext';
import { useCV } from '@/context/CVContext';
import { useOffers } from '@/context/OffersContext';
import { getCompany, matchScore, offersByCompany } from '@/data/offers';
import { roleOf } from '@/lib/auth';
import { colors, radius, shadow, typography } from '@/theme';

export default function CompanyScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { user } = useAuth();
  const { cv } = useCV();
  const { isSaved, toggleSaved } = useOffers();
  const company = getCompany(id ?? '');
  const companyOffers = company ? offersByCompany(company.id) : [];
  const isOwn = Boolean(company) && roleOf(user) === 'empresa' && user?.company === company?.name;

  if (!company) {
    return (
      <View style={styles.screen}>
        <AppHeader title="Empresa" onBack={() => router.back()} />
        <EmptyState
          icon="business-outline"
          title="Empresa no encontrada"
          message="Puede que la empresa ya no tenga ofertas publicadas. Vuelve al listado para ver otras oportunidades."
          actionLabel="Ver ofertas"
          onAction={() => router.replace('/ofertas')}
        />
      </View>
    );
  }

  return (
    <View style={styles.screen}>
      <AppHeader eyebrow="Ficha de empresa" title={company.name} onBack={() => router.back()} />
      <Screen>
        <Card style={styles.hero}>
          <View style={[styles.logo, { backgroundColor: company.color }]}>
            <Text style={styles.logoText}>{company.initials}</Text>
          </View>
          <Text style={styles.name}>{company.name}</Text>
          <Text style={styles.sector}>{company.sector}</Text>
          <View style={styles.badges}>
            <Badge label={company.city} tone="navy" icon="location-outline" />
            <Badge
              label={`${companyOffers.length} ${companyOffers.length === 1 ? 'oferta' : 'ofertas'}`}
              tone="orange"
              icon="briefcase-outline"
            />
          </View>
          <Pressable
            accessibilityRole="link"
            accessibilityLabel={`Visitar el sitio web de ${company.name}`}
            onPress={() => void Linking.openURL(toUrl(company.website))}
            style={({ pressed }) => [styles.websiteRow, pressed && styles.pressed]}
          >
            <Ionicons name="globe-outline" size={15} color={colors.blue} />
            <Text style={styles.website}>{company.website}</Text>
            <Ionicons name="open-outline" size={13} color={colors.blue} />
          </Pressable>
          {isOwn ? (
            <Text style={styles.ownHint}>
              Esta es la ficha que ven los estudiantes cuando abren una de tus ofertas.
            </Text>
          ) : null}
        </Card>

        <View style={styles.statsRow}>
          <StatTile
            icon="briefcase-outline"
            label="Ofertas activas"
            value={String(companyOffers.length)}
            tone="navy"
          />
          <StatTile icon="people-outline" label="Equipo" value={company.employees} tone="orange" />
          <StatTile icon="location-outline" label="Sede" value={company.city} tone="green" />
        </View>

        <Card style={styles.aboutCard}>
          <Text style={styles.aboutTitle}>Sobre la empresa</Text>
          <Text style={styles.aboutText}>{company.about}</Text>
        </Card>

        <SectionHeader title="Ofertas activas" />
        {companyOffers.length ? (
          <View style={styles.list}>
            {companyOffers.map((offer) => (
              <OfferCard
                key={offer.id}
                offer={offer}
                matchPct={matchScore(offer, cv.skills)}
                saved={isSaved(offer.id)}
                onPress={() => router.push({ pathname: '/ofertas/[id]', params: { id: offer.id } })}
                onToggleSave={() => toggleSaved(offer.id)}
              />
            ))}
          </View>
        ) : (
          <Card>
            <Text style={styles.aboutText}>
              {company.name} no tiene ofertas publicadas en este momento. Vuelve a revisar más
              adelante.
            </Text>
          </Card>
        )}
      </Screen>
    </View>
  );
}

/** La ficha guarda el sitio sin protocolo ("nexoralabs.co"). */
function toUrl(website: string): string {
  return /^https?:\/\//i.test(website) ? website : `https://${website}`;
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: colors.bg,
  },
  hero: {
    alignItems: 'center',
    gap: 6,
    paddingVertical: 24,
  },
  logo: {
    width: 72,
    height: 72,
    borderRadius: radius.xl,
    alignItems: 'center',
    justifyContent: 'center',
    ...shadow.soft,
  },
  logoText: {
    color: colors.white,
    fontWeight: '800',
    fontSize: 24,
    letterSpacing: 0.5,
  },
  name: {
    ...typography.h2,
    color: colors.text,
    marginTop: 6,
    textAlign: 'center',
  },
  sector: {
    ...typography.small,
    color: colors.muted,
    fontWeight: '600',
  },
  badges: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: 8,
    marginTop: 4,
  },
  websiteRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 8,
    paddingVertical: 4,
    paddingHorizontal: 10,
    borderRadius: radius.pill,
    backgroundColor: colors.ice2,
  },
  website: {
    ...typography.small,
    color: colors.blue,
    fontWeight: '700',
  },
  ownHint: {
    ...typography.tiny,
    color: colors.muted,
    textAlign: 'center',
    fontWeight: '500',
    lineHeight: 16,
    marginTop: 6,
    maxWidth: 280,
  },
  pressed: {
    opacity: 0.7,
  },
  statsRow: {
    flexDirection: 'row',
    gap: 10,
  },
  aboutCard: {
    gap: 8,
  },
  aboutTitle: {
    ...typography.h3,
    color: colors.text,
  },
  aboutText: {
    ...typography.body,
    color: colors.muted,
    lineHeight: 21,
  },
  list: {
    gap: 12,
  },
});
