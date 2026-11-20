import { memo } from 'react';
import { View, Text, Pressable, StyleSheet } from 'react-native';
import { colors, radius } from '../styles/theme';

export const LADO_CELDA = 72;

// Una celda de la matriz de conteo (entrada × tipo). Un toque = un vehículo hacia la salida elegida.
// Está memoizada: solo se vuelve a dibujar cuando cambia su número, su color o su estado,
// así un toque no redibuja toda la matriz.
function CeldaConteo({ entrada, tipo, color, n, activa, bloqueada, onPress }) {
  if (!activa) {
    return (
      <View style={[estilos.celda, estilos.noAplica]}>
        <Text style={estilos.noAplicaTexto}>—</Text>
      </View>
    );
  }
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${tipo} por ${entrada}: ${n}`}
      disabled={bloqueada}
      onPress={() => onPress(entrada, tipo)}
      style={({ pressed }) => [
        estilos.celda,
        { borderColor: color, backgroundColor: pressed ? color + '33' : colors.surface },
        bloqueada && estilos.bloqueada,
      ]}
    >
      <Text style={[estilos.numero, { color }]}>{n}</Text>
    </Pressable>
  );
}

const estilos = StyleSheet.create({
  celda: {
    width: LADO_CELDA - 6,
    height: LADO_CELDA - 6,
    margin: 3,
    borderRadius: radius.md,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  numero: { fontSize: 26, fontWeight: '800' },
  bloqueada: { opacity: 0.4 },
  noAplica: { borderColor: colors.border, borderStyle: 'dashed', backgroundColor: colors.background },
  noAplicaTexto: { color: colors.border, fontSize: 20, fontWeight: '700' },
});

export default memo(CeldaConteo);
