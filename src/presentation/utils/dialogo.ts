// ─────────────────────────────────────────────────────────────
//  Diálogos de confirmación multiplataforma.
//  Alert.alert no muestra botones en web, por eso en web se usa
//  window.confirm y en Android/iOS el Alert nativo.
// ─────────────────────────────────────────────────────────────
import { Alert, Platform } from 'react-native';

export function confirmar(
  titulo: string,
  mensaje: string,
  textoAceptar = 'Aceptar',
  destructivo = false,
): Promise<boolean> {
  if (Platform.OS === 'web') {
    return Promise.resolve(window.confirm(`${titulo}\n\n${mensaje}`));
  }
  return new Promise((resolve) => {
    Alert.alert(
      titulo,
      mensaje,
      [
        { text: 'Cancelar', style: 'cancel', onPress: () => resolve(false) },
        { text: textoAceptar, style: destructivo ? 'destructive' : 'default', onPress: () => resolve(true) },
      ],
      { cancelable: true, onDismiss: () => resolve(false) },
    );
  });
}
