import { View, Text, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors, spacing, radius } from '../styles/theme';

const NIVELES = [
  { id: 'ninguno', texto: 'No contar' },
  { id: 'general', texto: 'General' },
  { id: 'especifico', texto: 'Específico' },
];

// Selector de tipología por categoría (se muestra sobre fondo de color primario, dentro de un modal).
//  - opciones: resultado de opcionesPorCategoria(catalogo)
//  - estado:   { [categoriaCodigo]: { nivel: 'ninguno'|'general'|'especifico', subs: [codigos] } }
//  - onChange: recibe el estado nuevo
export default function SelectorTipologia({ opciones, estado, onChange }) {
  const poner = (codigo, valor) => onChange({ ...estado, [codigo]: valor });

  return (
    <View>
      {opciones.map((o) => {
        const cod = o.categoria.codigo;
        const titulo = o.categoria.grupo ?? o.categoria.nombre;

        if (o.obligatoria) {
          return (
            <View key={cod} style={estilos.bloque}>
              <Text style={estilos.titulo}>{o.categoria.nombre}</Text>
              <Text style={estilos.nota}>Siempre se cuenta</Text>
            </View>
          );
        }

        const actual = estado[cod] ?? { nivel: 'ninguno', subs: [] };
        const disponibles = NIVELES.filter(
          (n) =>
            n.id === 'ninguno' ||
            (n.id === 'general' && o.generalDisponible) ||
            (n.id === 'especifico' && o.especificoDisponible)
        );

        const elegirNivel = (id) => {
          if (id === 'especifico') {
            const previas = actual.subs.length > 0 ? actual.subs : o.subcategorias.map((s) => s.codigo);
            poner(cod, { nivel: 'especifico', subs: previas });
          } else {
            poner(cod, { nivel: id, subs: [] });
          }
        };

        const alternarSub = (codigoSub) => {
          const subs = actual.subs.includes(codigoSub)
            ? actual.subs.filter((c) => c !== codigoSub)
            : [...actual.subs, codigoSub];
          poner(cod, { nivel: 'especifico', subs });
        };

        return (
          <View key={cod} style={estilos.bloque}>
            <Text style={estilos.titulo}>{titulo}</Text>

            <View style={estilos.chips}>
              {disponibles.map((n) => {
                const activo = actual.nivel === n.id;
                return (
                  <TouchableOpacity
                    key={n.id}
                    style={[estilos.chip, activo && estilos.chipActivo]}
                    onPress={() => elegirNivel(n.id)}
                  >
                    <Text style={estilos.chipTexto}>{n.texto}</Text>
                  </TouchableOpacity>
                );
              })}
            </View>

            {actual.nivel === 'especifico' && (
              <View style={estilos.subs}>
                {o.subcategorias.map((s) => {
                  const marcado = actual.subs.includes(s.codigo);
                  return (
                    <TouchableOpacity key={s.codigo} style={estilos.subFila} onPress={() => alternarSub(s.codigo)}>
                      <Ionicons
                        name={marcado ? 'checkbox' : 'square-outline'}
                        size={20}
                        color={colors.surface}
                        style={{ marginRight: 8 }}
                      />
                      <Text style={estilos.subTexto}>{s.codigo} — {s.nombre}</Text>
                    </TouchableOpacity>
                  );
                })}
                {actual.subs.length === 0 && (
                  <Text style={estilos.nota}>Elige al menos un tipo o cambia a "No contar".</Text>
                )}
              </View>
            )}
          </View>
        );
      })}
    </View>
  );
}

const estilos = {
  bloque: {
    borderBottomWidth: 1, borderBottomColor: 'rgba(255,255,255,0.15)', paddingVertical: spacing.sm,
  },
  titulo: { color: colors.surface, fontWeight: '700', fontSize: 14, marginBottom: 6 },
  nota: { color: '#dceef5', fontSize: 11, fontStyle: 'italic', marginTop: 2 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  chip: {
    paddingVertical: 4, paddingHorizontal: 10, borderRadius: radius.pill,
    borderWidth: 1, borderColor: 'rgba(255,255,255,0.5)',
  },
  chipActivo: { backgroundColor: colors.accent, borderColor: colors.accent },
  chipTexto: { color: colors.surface, fontSize: 12, fontWeight: '600' },
  subs: { marginTop: spacing.xs, marginLeft: spacing.sm },
  subFila: { flexDirection: 'row', alignItems: 'center', paddingVertical: 6 },
  subTexto: { color: colors.surface, flex: 1, fontSize: 13 },
};
