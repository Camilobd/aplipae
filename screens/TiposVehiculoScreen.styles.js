import { StyleSheet } from 'react-native';
import { colors, spacing, radius, typography } from '../styles/theme';

export const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background, padding: spacing.lg },
  intro: { fontSize: 12, color: colors.textMuted, marginBottom: spacing.xs },
  grupoTitulo: { ...typography.label, fontSize: 13, color: colors.primary, marginTop: spacing.md, marginBottom: spacing.xs, textTransform: 'uppercase' },
  fila: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    backgroundColor: colors.surface, borderRadius: radius.sm, borderWidth: 1,
    borderColor: colors.border, padding: spacing.sm, marginBottom: 6,
  },
  filaCategoria: { borderColor: colors.primary },
  filaSub: { marginLeft: spacing.md },
  filaInactiva: { opacity: 0.5 },
  icono: { marginRight: spacing.sm },
  codigo: {
    backgroundColor: colors.primary + '22', color: colors.primary, fontSize: 11, fontWeight: '700',
    paddingHorizontal: 6, paddingVertical: 2, borderRadius: radius.sm, marginRight: spacing.sm, overflow: 'hidden',
  },
  textoFila: { flex: 1 },
  nombre: { fontSize: 13, color: colors.text },
  nombreCategoria: { fontWeight: '700' },
  nota: { fontSize: 11, color: colors.textMuted, marginTop: 1 },
  fijo: { fontSize: 11, color: colors.textMuted, fontStyle: 'italic' },
  vacio: { textAlign: 'center', color: colors.textMuted, marginTop: 40 },
});
