import { Alert, Platform, type AlertButton } from 'react-native';

/**
 * `Alert.alert` no hace nada en React Native Web, así que en web usamos los
 * diálogos del navegador. Sin esto, las confirmaciones (postularse, cerrar
 * sesión, eliminar una meta) se quedan en silencio al revisar la app en web.
 */
export function showAlert(title: string, message?: string, buttons?: AlertButton[]): void {
  if (Platform.OS !== 'web') {
    Alert.alert(title, message, buttons);
    return;
  }

  const text = [title, message].filter(Boolean).join('\n\n');
  const hasChoice = (buttons?.length ?? 0) > 1;

  if (!hasChoice) {
    window.alert(text);
    buttons?.[0]?.onPress?.();
    return;
  }

  if (window.confirm(text)) {
    const accept = buttons?.find((button) => button.style !== 'cancel');
    accept?.onPress?.();
  }
}
