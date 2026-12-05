import { StyleSheet } from 'react-native';
import { colors, spacing, radius, typography } from '../styles/theme';

// Medidas de la matriz (la columna de entradas, las celdas y las salidas de cada fila deben alinear)
export const ANCHO_ENTRADA = 78;
export const ALTO_CABECERA = 92;
export const ANCHO_SALIDAS = 104;

export const styles = StyleSheet.create({
  raiz: { flex: 1, backgroundColor: colors.background },
  centrado: {
    flex: 1, justifyContent: 'center', alignItems: 'center',
    backgroundColor: colors.background, padding: spacing.lg,
  },
  textoCentro: { color: colors.textMuted, textAlign: 'center', fontSize: 14, marginTop: spacing.sm },

  // Pantalla de inicio
  inicioContenido: { alignItems: 'center', padding: spacing.lg, paddingBottom: spacing.xl },
  tituloInicio: { ...typography.label, fontSize: 20, color: colors.primary, marginTop: spacing.md, textAlign: 'center' },
  inicioEntrada: { alignItems: 'center', marginTop: spacing.md },
  textoInicio: { fontSize: 14, color: colors.text, marginTop: 4, textAlign: 'center', fontWeight: '700' },
  trayItem: { fontSize: 13, color: colors.text, marginTop: 4, textAlign: 'center' },
  inicioObservacion: { fontSize: 12, color: colors.primary, fontStyle: 'italic', marginTop: 4, textAlign: 'center' },
  notaInicio: {
    fontSize: 12, color: colors.textMuted, textAlign: 'center',
    marginTop: spacing.lg, marginBottom: spacing.lg,
  },
  botonIniciar: {
    backgroundColor: colors.accent, paddingVertical: spacing.md, paddingHorizontal: spacing.xl,
    borderRadius: radius.md,
  },
  botonIniciarTexto: { color: colors.surface, fontWeight: '800', fontSize: 16 },

  // Cabecera del conteo (vertical)
  cabecera: {
    flexDirection: 'row', alignItems: 'center', gap: spacing.sm,
    backgroundColor: colors.surface, borderBottomWidth: 1, borderBottomColor: colors.border,
    paddingHorizontal: spacing.md, paddingVertical: spacing.sm,
  },
  titulo: { ...typography.label, fontSize: 15, color: colors.primary },
  subtituloCab: { fontSize: 12, color: colors.text, marginTop: 1 },
  tiempo: { fontSize: 11, color: colors.textMuted, marginTop: 1 },
  badgeSync: {
    flexDirection: 'row', alignItems: 'center', gap: 4,
    paddingVertical: 5, paddingHorizontal: 10, borderRadius: radius.pill,
  },
  badgeSyncTexto: { fontSize: 11, fontWeight: '700' },

  // Barra única del giro horizontal
  barraHorizontal: {
    flexDirection: 'row', alignItems: 'center', gap: spacing.md,
    backgroundColor: colors.surface, borderBottomWidth: 1, borderBottomColor: colors.border,
    paddingHorizontal: spacing.md, paddingVertical: 4,
  },
  barraTitulo: { flexShrink: 1, maxWidth: '28%' },
  barraTotal: { alignItems: 'center' },
  totalCompacto: { fontSize: 22, fontWeight: '800', color: colors.primary, lineHeight: 24 },
  barraUltimo: { flex: 1, fontSize: 11, color: colors.textMuted },

  resumen: {
    flexDirection: 'row', alignItems: 'center', gap: spacing.md,
    paddingHorizontal: spacing.md, paddingVertical: spacing.xs,
  },
  total: { fontSize: 30, fontWeight: '800', color: colors.primary },
  totalEtiqueta: { fontSize: 10, color: colors.textMuted },
  salidaActual: { flex: 1, fontSize: 12, color: colors.textMuted },
  salidaHint: { flex: 1, fontSize: 13, fontWeight: '800', color: colors.accent },
  avisoUbicacion: {
    fontSize: 11, color: '#8A5A12', backgroundColor: '#B7791F22', fontWeight: '600',
    paddingVertical: 4, paddingHorizontal: spacing.md,
  },
  bannerFin: {
    backgroundColor: colors.textMuted, paddingVertical: spacing.sm, paddingHorizontal: spacing.md,
  },
  bannerFinTexto: { color: colors.surface, fontSize: 12, fontWeight: '700', textAlign: 'center' },

  // Matriz: entradas fijas a la izquierda, tipos en el centro y salidas de cada entrada a la derecha
  matrizScroll: { flex: 1 },
  matrizFila: { flexDirection: 'row' },
  matrizTipos: { flex: 1 },

  esquina: {
    justifyContent: 'flex-end', alignItems: 'center', paddingBottom: 6,
    borderBottomWidth: 1, borderBottomColor: colors.border,
  },
  esquinaSalidas: { backgroundColor: colors.surface, borderLeftWidth: 1, borderLeftColor: colors.border },
  esquinaTexto: { fontSize: 10, color: colors.textMuted, fontWeight: '700', textTransform: 'uppercase' },
  entradaCab: {
    paddingHorizontal: 4, justifyContent: 'center', alignItems: 'center',
    borderBottomWidth: 1, borderBottomColor: colors.border, backgroundColor: colors.surface,
  },
  entradaLinea: { flexDirection: 'row', alignItems: 'baseline', gap: 5 },
  entradaCodigo: { fontSize: 18, fontWeight: '800', color: colors.primary },
  entradaTotal: { fontSize: 11, fontWeight: '700', color: colors.textMuted },
  entradaNombre: { fontSize: 10, color: colors.text },
  entradaSalida: { fontSize: 12, fontWeight: '800', color: colors.accent },
  entradaSalidaHint: { fontSize: 10, fontWeight: '700', color: colors.accent },
  entradaObs: { fontSize: 9, color: colors.primary, fontStyle: 'italic', maxWidth: ANCHO_ENTRADA - 6 },

  cabeceraColumnas: { flexDirection: 'row', borderBottomWidth: 1, borderBottomColor: colors.border },
  colCab: { width: 72, alignItems: 'center', justifyContent: 'flex-end', paddingBottom: 4, paddingHorizontal: 2 },
  colCabCodigo: { fontSize: 11, fontWeight: '800', marginTop: 1 },
  colCabNombre: { fontSize: 9, color: colors.textMuted, textAlign: 'center' },
  filaMatriz: {
    flexDirection: 'row', alignItems: 'center', borderBottomWidth: 1, borderBottomColor: colors.border,
  },

  // Salidas de cada entrada, agrupadas por trayectoria
  salidasFila: {
    paddingHorizontal: 4, justifyContent: 'center', backgroundColor: colors.surface,
    borderBottomWidth: 1, borderBottomColor: colors.border, borderLeftWidth: 1, borderLeftColor: colors.border,
  },
  salidasTitulo: { height: 16, lineHeight: 16, fontSize: 10, fontWeight: '700', color: colors.textMuted },
  salidasChips: { flexDirection: 'row', flexWrap: 'wrap' },
  chipSalida: {
    width: 38, height: 36, margin: 2, borderRadius: radius.sm, borderWidth: 2, borderColor: colors.accent,
    backgroundColor: colors.surface, alignItems: 'center', justifyContent: 'center',
  },
  chipSalidaActivo: { backgroundColor: colors.accent },
  chipCodigo: { fontSize: 14, fontWeight: '800', color: colors.accent, lineHeight: 16 },
  chipConteo: { fontSize: 10, fontWeight: '700', color: colors.textMuted, lineHeight: 12 },
  chipTextoActivo: { color: colors.surface },

  // Deshacer y último registro (en vertical van en el pie; en horizontal, en la barra superior)
  pie: {
    flexDirection: 'row', alignItems: 'center', gap: spacing.md,
    backgroundColor: colors.surface, borderTopWidth: 1, borderTopColor: colors.border, padding: spacing.md,
  },
  botonDeshacer: {
    flexDirection: 'row', alignItems: 'center', gap: 6,
    borderWidth: 2, borderColor: colors.danger, borderRadius: radius.md,
    paddingVertical: spacing.sm, paddingHorizontal: spacing.md,
  },
  botonDeshacerDeshabilitado: { opacity: 0.35 },
  botonDeshacerTexto: { color: colors.danger, fontWeight: '800', fontSize: 14 },
  ultimoTexto: { flex: 1, fontSize: 12, color: colors.textMuted },
});
