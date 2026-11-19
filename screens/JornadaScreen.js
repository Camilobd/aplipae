import { useState, useCallback } from 'react';
import {
  View, Text, TouchableOpacity, ActivityIndicator, Alert, Modal, ScrollView, Button,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect } from '@react-navigation/native';
import {
  getJornadaPorId, estadoJornada, abrirJornadaAhora, cerrarJornadaAhora, extenderJornada,
  actualizarTiposJornada, resumenConteosDeJornada, eliminarJornadaConDatos, codigosConConteos,
} from '../utils/jornadas';
import { getAsignacionesConTipos, quitarTiposDeAsignaciones } from '../utils/asignaciones';
import { getTiposVehiculo } from '../utils/tiposVehiculo';
import {
  opcionesPorCategoria, estadoDesdeCodigos, codigosDesdeEstado, tiposEfectivos,
  categoriasBloqueadas, tiposQueSalen, resumenTipologia, etiquetaTipo,
} from '../utils/tipologia';
import SelectorTipologia from '../components/SelectorTipologia';
import { formatoRango } from '../utils/fechas';
import useAhora from '../hooks/useAhora';
import { styles } from './JornadaScreen.styles';
import { colors } from '../styles/theme';

const INFO_ESTADO = {
  programada: { texto: 'Jornada programada', icono: 'time-outline', color: '#2F80ED' },
  activa: { texto: 'Jornada activa', icono: 'radio-button-on', color: '#2E8B57' },
  cerrada: { texto: 'Jornada cerrada', icono: 'checkmark-circle-outline', color: colors.textMuted },
};

export default function JornadaScreen({ route, navigation }) {
  const { interseccion, jornadaId } = route.params;
  const ahora = useAhora();

  const [jornada, setJornada] = useState(null);
  const [cargando, setCargando] = useState(true);
  const [procesando, setProcesando] = useState(false);

  const [catalogo, setCatalogo] = useState([]);
  const [modalTipos, setModalTipos] = useState(false);
  const [estadoTipos, setEstadoTipos] = useState({});
  const [guardandoTipos, setGuardandoTipos] = useState(false);

  const cargar = async () => {
    setCargando(true);
    setJornada(await getJornadaPorId(jornadaId));
    setCatalogo(await getTiposVehiculo());
    setCargando(false);
  };

  useFocusEffect(useCallback(() => { cargar(); }, []));

  const ejecutar = async (accion) => {
    setProcesando(true);
    try {
      await accion();
      await cargar();
    } catch (error) {
      Alert.alert('Error', error.message);
    } finally {
      setProcesando(false);
    }
  };

  const abrirAhora = () =>
    Alert.alert('Abrir ahora', 'El inicio de la jornada pasará a ser la hora actual.', [
      { text: 'Cancelar', style: 'cancel' },
      { text: 'Abrir ahora', onPress: () => ejecutar(() => abrirJornadaAhora(jornada)) },
    ]);

  const cerrarAhora = () =>
    Alert.alert(
      'Cerrar ahora',
      'El fin pasará a ser la hora actual. Una jornada cerrada no admite nuevos conteos, solo consulta y reporte.',
      [
        { text: 'Cancelar', style: 'cancel' },
        { text: 'Cerrar ahora', style: 'destructive', onPress: () => ejecutar(() => cerrarJornadaAhora(jornada)) },
      ]
    );

  const extender = () =>
    Alert.alert(
      'Extender jornada',
      'La hora de fin se moverá hacia adelante.',
      [
        { text: '+15 min', onPress: () => ejecutar(() => extenderJornada(jornada, 15)) },
        { text: '+30 min', onPress: () => ejecutar(() => extenderJornada(jornada, 30)) },
        { text: '+1 hora', onPress: () => ejecutar(() => extenderJornada(jornada, 60)) },
      ],
      { cancelable: true }
    );

  // Borrado protegido: si la jornada ya tiene conteos, pide dos confirmaciones y dice cuánto se pierde
  const eliminar = async () => {
    setProcesando(true);
    let resumen;
    try {
      resumen = await resumenConteosDeJornada(jornada.id);
    } catch (error) {
      setProcesando(false);
      Alert.alert('No se pudo revisar la jornada', error.message);
      return;
    }
    setProcesando(false);

    const borrar = async () => {
      setProcesando(true);
      try {
        await eliminarJornadaConDatos(jornada.id);
        navigation.goBack();
      } catch (error) {
        setProcesando(false);
        Alert.alert('No se pudo eliminar', error.message);
      }
    };

    if (resumen.lotes === 0) {
      Alert.alert('Eliminar jornada', '¿Eliminar esta jornada y sus asignaciones? No se puede deshacer.', [
        { text: 'Cancelar', style: 'cancel' },
        { text: 'Eliminar', style: 'destructive', onPress: borrar },
      ]);
      return;
    }

    Alert.alert(
      'Esta jornada tiene conteos',
      `Hay ${resumen.vehiculos} vehículos contados por ${resumen.aforadores} aforador(es). Si la eliminas, se borran también esos conteos. Antes puedes exportar el reporte desde la pestaña Reportes.`,
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Continuar',
          style: 'destructive',
          onPress: () =>
            Alert.alert(
              '¿Eliminar definitivamente?',
              'Se borrarán la jornada, sus asignaciones y TODOS sus conteos. No hay forma de recuperarlos.',
              [
                { text: 'No, conservar', style: 'cancel' },
                { text: 'Eliminar definitivamente', style: 'destructive', onPress: borrar },
              ]
            ),
        },
      ]
    );
  };

  const tiposActuales = tiposEfectivos(jornada?.tiposSeleccionados, catalogo);
  const opcionesTipos = opcionesPorCategoria(catalogo);

  const abrirSelectorTipos = () => {
    setEstadoTipos(estadoDesdeCodigos(jornada.tiposSeleccionados ?? null, catalogo));
    setModalTipos(true);
  };

  const nombresDe = (codigos) =>
    codigos.map((c) => { const t = catalogo.find((x) => x.codigo === c); return t ? etiquetaTipo(t) : c; }).join(', ');

  // Guarda la tipología y limpia de las asignaciones los tipos que salen
  const aplicarTipos = async (nuevos, salen) => {
    setGuardandoTipos(true);
    try {
      if (salen.length > 0) await quitarTiposDeAsignaciones(jornada.id, salen);
      await actualizarTiposJornada(jornada.id, nuevos);
      setModalTipos(false);
      await cargar();
    } catch (error) {
      Alert.alert('Error', 'No se pudo guardar la tipología: ' + error.message);
    } finally {
      setGuardandoTipos(false);
    }
  };

  const guardarTipos = async () => {
    setGuardandoTipos(true);
    try {
      const nuevos = codigosDesdeEstado(estadoTipos, catalogo);
      const antes = tiposActuales.map((t) => t.codigo);

      // Una categoría que ya tiene conteos no puede pasar de general a específico ni al revés
      const bloqueadas = categoriasBloqueadas(estadoTipos, await codigosConConteos(jornada.id), catalogo);
      if (bloqueadas.length > 0) {
        const nombres = bloqueadas
          .map((c) => catalogo.find((t) => t.codigo === c)?.grupo ?? c)
          .join(', ');
        Alert.alert(
          'No se puede cambiar el nivel',
          `Ya hay conteos en: ${nombres}. Esa categoría debe seguir en el mismo nivel (general o específico) para no mezclar los datos.`
        );
        return;
      }

      const salen = tiposQueSalen(antes, nuevos);
      const afectadas = salen.length > 0 ? await getAsignacionesConTipos(jornada.id, salen) : [];
      if (afectadas.length === 0) {
        await aplicarTipos(nuevos, salen);
        return;
      }

      const vacias = afectadas.filter((a) =>
        (a.tiposAsignados || []).every((c) => salen.includes(c))
      ).length;
      setGuardandoTipos(false);
      Alert.alert(
        'Se modificarán asignaciones',
        `Dejan de contarse: ${nombresDe(salen)}.\n\nSe quitarán de ${afectadas.length} asignación(es) de aforadores.` +
          (vacias > 0 ? ` ${vacias} quedará(n) sin tipos y habrá que revisarla(s).` : ''),
        [
          { text: 'Cancelar', style: 'cancel' },
          { text: 'Continuar', onPress: () => aplicarTipos(nuevos, salen) },
        ]
      );
    } catch (error) {
      Alert.alert('Error', 'No se pudo guardar la tipología: ' + error.message);
    } finally {
      setGuardandoTipos(false);
    }
  };

  if (cargando) {
    return (
      <View style={styles.centrado}>
        <ActivityIndicator color={colors.primary} />
      </View>
    );
  }

  if (!jornada) {
    return (
      <View style={styles.centrado}>
        <Text style={styles.aviso}>Esta jornada ya no existe.</Text>
      </View>
    );
  }

  // Jornada creada con el modelo anterior (sin horario): solo se puede eliminar
  if (!jornada.fechaInicio?.toDate) {
    return (
      <View style={styles.centrado}>
        <Text style={styles.aviso}>
          Esta jornada es del modelo anterior (sin horario planificado). Elimínala y crea una nueva.
        </Text>
        {procesando ? (
          <ActivityIndicator color={colors.primary} />
        ) : (
          <TouchableOpacity style={styles.botonPeligro} onPress={eliminar}>
            <Text style={styles.botonPeligroTexto}>Eliminar jornada</Text>
          </TouchableOpacity>
        )}
      </View>
    );
  }

  const estado = estadoJornada(jornada, ahora);
  const info = INFO_ESTADO[estado];
  const rango = formatoRango(jornada.fechaInicio.toDate(), jornada.fechaFin.toDate());

  return (
    <ScrollView style={styles.scroll} contentContainerStyle={styles.content}>
      <View style={styles.tarjetaEstado}>
        <Ionicons name={info.icono} size={28} color={info.color} />
        <Text style={[styles.estadoTexto, { color: info.color }]}>{info.texto}</Text>
        <Text style={styles.fechaTexto}>{rango}</Text>
      </View>

      {procesando ? (
        <ActivityIndicator color={colors.primary} />
      ) : (
        <>
          {estado === 'programada' && (
            <TouchableOpacity style={styles.botonPrincipal} onPress={abrirAhora}>
              <Text style={styles.botonPrincipalTexto}>Abrir ahora</Text>
            </TouchableOpacity>
          )}

          {estado === 'activa' && (
            <TouchableOpacity style={styles.botonPrincipal} onPress={extender}>
              <Text style={styles.botonPrincipalTexto}>Extender jornada</Text>
            </TouchableOpacity>
          )}

          {estado !== 'cerrada' && (
            <>
              <TouchableOpacity style={styles.botonSecundario} onPress={abrirSelectorTipos}>
                <Text style={styles.botonSecundarioTexto}>
                  Tipología para esta jornada ({resumenTipologia(tiposActuales)})
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.botonSecundario}
                onPress={() => navigation.navigate('Asignaciones', { interseccion, jornada })}
              >
                <Text style={styles.botonSecundarioTexto}>Asignar aforadores a trayectorias</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.botonSecundario}
                onPress={() => navigation.navigate('Notificar', { interseccion, jornada })}
              >
                <Text style={styles.botonSecundarioTexto}>Notificar aforadores</Text>
              </TouchableOpacity>
            </>
          )}

          {estado === 'cerrada' && (
            <Text style={styles.aviso}>Jornada cerrada: solo consulta y reporte.</Text>
          )}

          {estado === 'programada' && (
            <TouchableOpacity
              style={styles.botonNeutro}
              onPress={() => navigation.navigate('JornadaForm', { interseccion, jornada })}
            >
              <Text style={styles.botonNeutroTexto}>Editar horario</Text>
            </TouchableOpacity>
          )}

          <TouchableOpacity
            style={styles.botonNeutro}
            onPress={() => navigation.navigate('JornadaForm', { interseccion, plantilla: jornada })}
          >
            <Text style={styles.botonNeutroTexto}>Duplicar jornada</Text>
          </TouchableOpacity>

          {estado === 'activa' && (
            <TouchableOpacity style={styles.botonPeligro} onPress={cerrarAhora}>
              <Text style={styles.botonPeligroTexto}>Cerrar ahora</Text>
            </TouchableOpacity>
          )}

          <TouchableOpacity style={styles.botonPeligro} onPress={eliminar}>
            <Text style={styles.botonPeligroTexto}>Eliminar jornada</Text>
          </TouchableOpacity>
        </>
      )}

      <Modal visible={modalTipos} animationType="slide" transparent>
        <View style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.4)', justifyContent: 'center', alignItems: 'center' }}>
          <View style={{ width: '85%', maxHeight: '75%', backgroundColor: colors.primary, borderRadius: 12, padding: 20 }}>
            <Text style={{ color: colors.surface, fontWeight: '700', fontSize: 16, marginBottom: 10, textAlign: 'center' }}>
              Tipos de vehículo para esta jornada
            </Text>
            <Text style={{ color: '#dceef5', fontSize: 11, textAlign: 'center', marginBottom: 6 }}>
              En cada categoría elige contar el total (general) o por tipos (específico). Puedes mezclar.
            </Text>
            <ScrollView>
              <SelectorTipologia opciones={opcionesTipos} estado={estadoTipos} onChange={setEstadoTipos} />
            </ScrollView>
            {guardandoTipos ? (
              <ActivityIndicator color={colors.surface} style={{ marginVertical: 15 }} />
            ) : (
              <>
                <View style={{ marginTop: 15 }}>
                  <Button title="Guardar" onPress={guardarTipos} />
                </View>
                <View style={{ marginTop: 10 }}>
                  <Button title="Cancelar" color="#888" onPress={() => setModalTipos(false)} />
                </View>
              </>
            )}
          </View>
        </View>
      </Modal>
    </ScrollView>
  );
}