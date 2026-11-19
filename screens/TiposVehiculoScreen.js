import { useState, useCallback } from 'react';
import { View, Text, Switch, SectionList, ActivityIndicator, Alert } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import {
  getTiposVehiculo, toggleActivoTipo, sincronizarCatalogo, agruparPorCategoria,
} from '../utils/tiposVehiculo';
import { CODIGO_OBLIGATORIO } from '../constants/catalogoVehiculos';
import IconoTipo from '../components/IconoTipo';
import { styles } from './TiposVehiculoScreen.styles';
import { colors } from '../styles/theme';

// Una sección por categoría: primero la categoría completa (conteo general) y luego sus subcategorías
function armarSecciones(lista) {
  return agruparPorCategoria(lista).map(({ categoria, subcategorias }) => ({
    title: categoria.grupo,
    data: [categoria, ...subcategorias],
  }));
}

export default function TiposVehiculoScreen() {
  const [secciones, setSecciones] = useState([]);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState(null);

  const cargar = async () => {
    setCargando(true);
    setError(null);
    try {
      // Esta pantalla es solo del administrador: deja el catálogo al día antes de mostrarlo
      try {
        await sincronizarCatalogo();
      } catch (e) {
        console.warn('No se pudo sincronizar el catálogo de vehículos:', e.message);
      }
      setSecciones(armarSecciones(await getTiposVehiculo()));
    } catch (e) {
      setError(e.message);
    } finally {
      setCargando(false);
    }
  };

  useFocusEffect(useCallback(() => { cargar(); }, []));

  const toggle = async (item) => {
    const nuevo = !item.activo;
    try {
      await toggleActivoTipo(item.id, nuevo);
      setSecciones((prev) =>
        prev.map((s) => ({
          ...s,
          data: s.data.map((t) => (t.id === item.id ? { ...t, activo: nuevo } : t)),
        }))
      );
    } catch (e) {
      Alert.alert('No se pudo actualizar', e.message);
    }
  };

  if (cargando && secciones.length === 0) {
    return (
      <View style={[styles.container, { justifyContent: 'center' }]}>
        <ActivityIndicator color={colors.primary} />
      </View>
    );
  }

  if (error) {
    return (
      <View style={styles.container}>
        <Text style={styles.vacio}>No se pudo cargar el catálogo: {error}</Text>
      </View>
    );
  }

  return (
    <SectionList
      style={styles.container}
      sections={secciones}
      keyExtractor={(item) => item.id}
      stickySectionHeadersEnabled={false}
      ListHeaderComponent={
        <Text style={styles.intro}>
          Cada categoría puede contarse completa (general) o por tipos (específico). El coordinador lo elige al configurar cada jornada; aquí activas o desactivas lo que queda disponible.
        </Text>
      }
      ListEmptyComponent={<Text style={styles.vacio}>El catálogo está vacío.</Text>}
      renderSectionHeader={({ section }) => <Text style={styles.grupoTitulo}>{section.title}</Text>}
      renderItem={({ item }) => {
        const esCategoria = item.nivel === 'categoria';
        const esObligatorio = item.codigo === CODIGO_OBLIGATORIO; // RN-4
        return (
          <View
            style={[
              styles.fila,
              esCategoria ? styles.filaCategoria : styles.filaSub,
              !item.activo && styles.filaInactiva,
            ]}
          >
            <View style={styles.icono}>
              <IconoTipo codigo={item.codigo} grupo={item.grupo} tamano={16} />
            </View>
            <Text style={styles.codigo}>{item.codigo}</Text>
            <View style={styles.textoFila}>
              <Text style={[styles.nombre, esCategoria && styles.nombreCategoria]}>{item.nombre}</Text>
              {esCategoria && !esObligatorio && (
                <Text style={styles.nota}>Categoría completa (conteo general)</Text>
              )}
            </View>
            {esObligatorio ? (
              <Text style={styles.fijo}>Siempre activo</Text>
            ) : (
              <Switch
                value={!!item.activo}
                onValueChange={() => toggle(item)}
                trackColor={{ false: colors.border, true: colors.primary }}
              />
            )}
          </View>
        );
      }}
    />
  );
}
