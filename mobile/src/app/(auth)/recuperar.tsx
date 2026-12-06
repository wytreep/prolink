import Ionicons from '@expo/vector-icons/Ionicons';
import { router } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useState } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { BrandMark } from '@/components/BrandMark';
import { Banner } from '@/components/ui/Banner';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { showAlert } from '@/lib/alert';
import { api } from '@/lib/api';
import { colors, radius, spacing, typography } from '@/theme';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export default function RecoverScreen() {
  const insets = useSafeAreaInsets();
  const [step, setStep] = useState<'email' | 'code'>('email');
  const [email, setEmail] = useState('');
  const [code, setCode] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [devCode, setDevCode] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const changeEmail = () => {
    setStep('email');
    setCode('');
    setPassword('');
    setConfirm('');
    setInfo(null);
    setDevCode(null);
    setError(null);
  };

  const handleBack = () => {
    if (step === 'code') {
      changeEmail();
      return;
    }
    router.back();
  };

  const handleSend = async () => {
    setError(null);
    if (!EMAIL_RE.test(email.trim())) {
      setError('Escribe un correo válido.');
      return;
    }
    setLoading(true);
    try {
      const response = await api.forgotPassword(email.trim().toLowerCase());
      setInfo(response.message);
      setDevCode(response.devCode ?? null);
      setStep('code');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No pudimos enviar el código.');
    } finally {
      setLoading(false);
    }
  };

  const handleReset = async () => {
    setError(null);
    if (!/^\d{6}$/.test(code.trim())) {
      setError('El código debe tener 6 dígitos.');
      return;
    }
    if (password.length < 8) {
      setError('La nueva contraseña debe tener al menos 8 caracteres.');
      return;
    }
    if (password !== confirm) {
      setError('Las contraseñas no coinciden.');
      return;
    }
    setLoading(true);
    try {
      await api.resetPassword(email.trim().toLowerCase(), code.trim(), password);
      showAlert('Contraseña actualizada', 'Ya puedes iniciar sesión con tu nueva contraseña.', [
        { text: 'Iniciar sesión', onPress: () => router.replace('/login') },
      ]);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No pudimos cambiar la contraseña.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <View style={styles.screen}>
      <StatusBar style="dark" />
      <View style={styles.blob} />
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView
          contentContainerStyle={[
            styles.content,
            { paddingTop: insets.top + 12, paddingBottom: insets.bottom + 32 },
          ]}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Volver"
            onPress={handleBack}
            style={styles.back}
          >
            <Ionicons name="arrow-back" size={20} color={colors.navy} />
            <Text style={styles.backText}>Volver</Text>
          </Pressable>

          <View style={styles.brandRow}>
            <BrandMark size={48} />
            <View>
              <Text style={styles.logo}>ProLink</Text>
              <Text style={styles.brandCaption}>Recupera el acceso a tu cuenta</Text>
            </View>
          </View>

          <View style={styles.card}>
            <Text style={styles.title}>
              {step === 'email' ? 'Recupera tu cuenta' : 'Revisa tu correo'}
            </Text>
            <Text style={styles.subtitle}>
              {step === 'email'
                ? 'Escribe tu correo y te enviaremos un código de 6 dígitos.'
                : `Enviamos el código a ${email.trim().toLowerCase()}.`}
            </Text>

            {error ? <Banner tone="error" title="Revisa los datos" message={error} /> : null}
            {step === 'code' && info ? (
              <Banner tone="success" title="Código enviado" message={info} />
            ) : null}
            {devCode ? (
              <Banner
                tone="warning"
                title="Código de prueba"
                message={`Usa ${devCode}. En producción llega a tu correo.`}
              />
            ) : null}

            {step === 'email' ? (
              <>
                <Input
                  label="Correo registrado"
                  placeholder="tu.correo@uniajc.edu.co"
                  icon="mail-outline"
                  value={email}
                  onChangeText={setEmail}
                  keyboardType="email-address"
                  autoCapitalize="none"
                  autoComplete="email"
                  textContentType="emailAddress"
                  onSubmitEditing={handleSend}
                />
                <Button
                  title="Enviar código"
                  icon="mail-outline"
                  onPress={handleSend}
                  loading={loading}
                  fullWidth
                  size="lg"
                />
              </>
            ) : (
              <>
                <Input
                  label="Código de 6 dígitos"
                  placeholder="000000"
                  icon="key-outline"
                  value={code}
                  onChangeText={setCode}
                  keyboardType="number-pad"
                  maxLength={6}
                  hint="Revisa también la carpeta de spam."
                />
                <Input
                  label="Nueva contraseña"
                  placeholder="Mínimo 8 caracteres"
                  icon="lock-closed-outline"
                  value={password}
                  onChangeText={setPassword}
                  secureTextEntry
                  autoComplete="new-password"
                  textContentType="newPassword"
                />
                <Input
                  label="Confirmar contraseña"
                  placeholder="Repite tu nueva contraseña"
                  icon="shield-checkmark-outline"
                  value={confirm}
                  onChangeText={setConfirm}
                  secureTextEntry
                  autoComplete="new-password"
                  textContentType="newPassword"
                  onSubmitEditing={handleReset}
                />
                <Button
                  title="Cambiar contraseña"
                  icon="checkmark-circle-outline"
                  onPress={handleReset}
                  loading={loading}
                  fullWidth
                  size="lg"
                />
                <Pressable accessibilityRole="button" onPress={changeEmail} style={styles.other}>
                  <Text style={styles.link}>Usar otro correo</Text>
                </Pressable>
              </>
            )}
          </View>

          <View style={styles.loginRow}>
            <Text style={styles.loginText}>¿Ya la recordaste?</Text>
            <Pressable accessibilityRole="button" onPress={() => router.replace('/login')}>
              <Text style={styles.loginLink}>Inicia sesión</Text>
            </Pressable>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: colors.bg,
    overflow: 'hidden',
  },
  flex: {
    flex: 1,
  },
  blob: {
    position: 'absolute',
    width: 220,
    height: 220,
    borderRadius: 110,
    backgroundColor: colors.ice,
    top: -90,
    right: -70,
  },
  content: {
    paddingHorizontal: spacing.xl,
    gap: 20,
  },
  back: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    alignSelf: 'flex-start',
    paddingVertical: 6,
  },
  backText: {
    ...typography.bodyStrong,
    color: colors.navy,
  },
  brandRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  logo: {
    ...typography.h2,
    color: colors.navy,
  },
  brandCaption: {
    ...typography.tiny,
    color: colors.muted,
    fontWeight: '500',
    marginTop: 1,
  },
  card: {
    backgroundColor: colors.white,
    borderRadius: radius.xl,
    padding: 20,
    gap: 14,
    shadowColor: colors.navy,
    shadowOpacity: 0.08,
    shadowRadius: 18,
    shadowOffset: { width: 0, height: 8 },
    elevation: 4,
  },
  title: {
    ...typography.h2,
    color: colors.text,
  },
  subtitle: {
    ...typography.small,
    color: colors.muted,
    lineHeight: 18,
    marginTop: -8,
  },
  other: {
    alignSelf: 'center',
    paddingVertical: 2,
  },
  link: {
    ...typography.small,
    color: colors.blue,
    fontWeight: '700',
  },
  loginRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 5,
  },
  loginText: {
    ...typography.small,
    color: colors.muted,
  },
  loginLink: {
    ...typography.small,
    color: colors.blue,
    fontWeight: '700',
  },
});
