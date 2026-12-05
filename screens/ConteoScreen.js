import { useState, useEffect, useRef, useMemo, useCallback } from 'react';
import {
  View, Text, TouchableOpacity, Pressable, ScrollView, ActivityIndicator, Alert, useWindowDimensions,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import * as Location from 'expo-location';
import * as Haptics from 'expo-haptics';
import { activateKeepAwakeAsync, deactivateKeepAwake } from 'expo-keep-awake';
import NetInfo from '@react-native-community/netinfo';
import { getJornadaPorId } from '../utils/jornadas';
import {
  cargarEstado, getSesiones, guardarSesiones, completarSesiones, registrar, anularUltimo, contarPendientes,
} from '../utils/conteoLocal';
import { sincronizar, hayInternet } from '../utils/conteoSync';
import {
  armarMatriz, salidasIniciales, altoFila, trayectoriaDeCelda, conteoDeCelda, totalesDe, claveConteo,
} from '../utils/conteoMatriz';
import { conTiempo } from '../utils/promesas';
import { formatoDuracion, formatoHora } from '../utils/fechas';
import { nombreAcceso, tituloTrayectoria, textoSalidas } from '../constants/rilsa';
import { colorDeTipo } from '../constants/iconosTipos';
import IconoTipo from '../components/IconoTipo';
import CeldaConteo from '../components/CeldaConteo';
import useAhora from '../hooks/useAhora';
import { styles, ANCHO_ENTRADA, ALTO_CABECERA, ANCHO_SALIDAS } from './ConteoScreen.styles';
import { colors, spacing } from '../styles/theme';

export default function ConteoScreen({ route }) {
  const { aforador, jornada, interseccion, tareas, catalogo } = route.params;
  const ahora = useAhora();
  // Espacio que ocupa la barra del sistema (botones o línea de gestos) en la parte de abajo
  const insets = useSafeAreaInsets();
  // Con el teléfono girado se usa una distribución más compacta (sin pie, todo en una barra superior)
  const { width, height } = useWindowDimensions();
  const horizontal = width > height;

  // Todas las entradas del aforador en una sola matriz: filas = entradas, columnas = tipos
  const matriz = useMemo(() => armarMatriz(tareas, catalogo), [tareas, catalogo]);
  const entradasCodigos = useMemo(() => matriz.entradas.map((e) => e.codigo), [matriz]);

  const nombreTipo = (codigo) => catalogo.find((t) => t.codigo === codigo)?.nombre ?? codigo;

  const [cargando, setCargando] = useState(true);
  const [errorCarga, setErrorCarga] = useState(null);
  const [sesion, setSesion] = useState(null);
  const [iniciando, setIniciando] = useState(false);
  const [conteos, setConteos] = useState({});
  const [ultimo, setUltimo] = useState(null);
  // Salida elegida en cada entrada: { N: 'S', E: null, ... }. Cada entrada recuerda la suya.
  const [salidas, setSalidas] = useState(() => salidasIniciales(matriz));
  const [sync, setSync] = useState({ estado: 'ok', pendientes: 0, mensaje: null });
  const [sincronizandoManual, setSincronizandoManual] = useState(false);
  const [inicioMs, setInicioMs] = useState(jornada.fechaInicio.toMillis());
  const [finMs, setFinMs] = useState(jornada.fechaFin.toMillis());
  const [finalizada, setFinalizada] = useState(() => Date.now() >= jornada.fechaFin.toMillis());

  const inicioRef = useRef(inicioMs);
  const finRef = useRef(finMs);
  const sesionRef = useRef(sesion);
  const salidasRef = useRef(salidas);
  const matrizRef = useRef(matriz);
  const montado = useRef(true);
  const deshaciendo = useRef(false);
  inicioRef.current = inicioMs;
  finRef.current = finMs;
  sesionRef.current = sesion;
  salidasRef.current = salidas;
  matrizRef.current = matriz;

  /* ---------- Carga inicial ---------- */
  useEffect(() => {
    montado.current = true;
    (async () => {
      try {
        const [estado, sesiones] = await Promise.all([
          cargarEstado(jornada.id, aforador.id, matriz.trayectoriaIds),
          getSesiones(jornada.id, aforador.id),
        ]);
        // Si se agregó una entrada después de iniciar, se le crea su sesión con la ubicación ya tomada
        if (sesiones.length > 0 && entradasCodigos.some((c) => !sesiones.some((s) => s.entrada === c))) {
          await completarSesiones(jornada.id, aforador.id, entradasCodigos);
        }
        const p = await contarPendientes(jornada.id, aforador.id);
        if (!montado.current) return;
        setConteos(estado.conteos);
        setUltimo(estado.ultimo);
        setSesion(
          sesiones.length > 0
            ? {
                inicio: sesiones[0].inicio,
                ubicacion_verificada: sesiones.every((s) => s.ubicacion_verificada === 1) ? 1 : 0,
              }
            : null
        );
        setSync((s) => ({ ...s, pendientes: p }));
      } catch (error) {
        if (montado.current) setErrorCarga(error.message);
      } finally {
        if (montado.current) setCargando(false);
      }
    })();
  }, []);

  /* ---------- Pantalla encendida mientras se cuenta ---------- */
  useEffect(() => {
    if (!sesion || finalizada) return undefined;
    activateKeepAwakeAsync('conteo').catch(() => {});
    return () => {
      try {
        Promise.resolve(deactivateKeepAwake('conteo')).catch(() => {});
      } catch (e) {}
    };
  }, [sesion, finalizada]);

  /* ---------- Fin de la jornada ---------- */
  useEffect(() => {
    const resto = finMs - Date.now();
    if (resto <= 0) {
      setFinalizada(true);
      return undefined;
    }
    setFinalizada(false);
    const t = setTimeout(() => setFinalizada(true), Math.min(resto, 2147483000));
    return () => clearTimeout(t);
  }, [finMs]);

  /* ---------- Sincronización ---------- */
  const aplicarResultado = (r) => {
    if (!montado.current || r.estado === 'ocupado') return;
    setSync({ estado: r.estado, pendientes: r.pendientes ?? 0, mensaje: r.mensaje ?? null });
  };

  const ejecutarSync = useCallback(async () => {
    aplicarResultado(await sincronizar(jornada.id, aforador.id));
  }, []);

  const refrescarJornada = useCallback(async () => {
    try {
      if (!(await hayInternet())) return;
      const j = await conTiempo(getJornadaPorId(jornada.id), 8000);
      if (!montado.current || !j?.fechaInicio?.toDate) return;
      setInicioMs(j.fechaInicio.toMillis());
      setFinMs(j.fechaFin.toMillis());
    } catch (e) {}
  }, []);

  useEffect(() => {
    const cicloSync = setInterval(ejecutarSync, 30000);
    const cicloJornada = setInterval(refrescarJornada, 60000);
    // Al abrir la pantalla y cada vez que vuelve la conexión
    const suscripcion = NetInfo.addEventListener((estado) => {
      if (estado.isConnected && estado.isInternetReachable !== false) {
        ejecutarSync();
        refrescarJornada();
      }
    });
    return () => {
      montado.current = false;
      clearInterval(cicloSync);
      clearInterval(cicloJornada);
      suscripcion();
      sincronizar(jornada.id, aforador.id).catch(() => {}); // al salir
    };
  }, []);

  const sincronizarManual = async () => {
    setSincronizandoManual(true);
    const r = await sincronizar(jornada.id, aforador.id);
    if (montado.current) setSincronizandoManual(false);
    aplicarResultado(r);
    if (r.estado === 'sin_conexion') {
      Alert.alert(
        'Sin conexión',
        'Los datos están guardados en el teléfono y se enviarán cuando haya internet.'
      );
    }
  };

  const alTocarSync = () => {
    if (sync.estado === 'error' && sync.mensaje) {
      Alert.alert('Error al sincronizar', sync.mensaje, [
        { text: 'Cerrar', style: 'cancel' },
        { text: 'Reintentar', onPress: sincronizarManual },
      ]);
      return;
    }
    sincronizarManual();
  };

  /* ---------- Inicio con ubicación ---------- */
  const comenzar = async (ubic) => {
    try {
      const inicio = await guardarSesiones({
        jornadaId: jornada.id,
        aforadorId: aforador.id,
        entradas: entradasCodigos,
        lat: ubic?.lat,
        lng: ubic?.lng,
        precision: ubic?.precision,
        verificada: !!ubic,
      });
      setSesion({ inicio, ubicacion_verificada: ubic ? 1 : 0 });
      ejecutarSync();
    } catch (error) {
      Alert.alert('Error', 'No se pudo iniciar el conteo: ' + error.message);
    }
  };

  const iniciar = async () => {
    setIniciando(true);
    let ubic = null;
    try {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status === 'granted') {
        const pos = await conTiempo(
          Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced }),
          12000,
          'Sin señal GPS'
        );
        ubic = { lat: pos.coords.latitude, lng: pos.coords.longitude, precision: pos.coords.accuracy };
      }
    } catch (error) {
      ubic = null;
    }
    if (montado.current) setIniciando(false);

    if (ubic) {
      await comenzar(ubic);
      return;
    }
    Alert.alert(
      'No se pudo obtener tu ubicación',
      'Puedes reintentar o continuar sin ella. Si continúas, el conteo queda marcado como "sin ubicación verificada".',
      [
        { text: 'Reintentar', onPress: iniciar },
        { text: 'Continuar sin ubicación', onPress: () => comenzar(null) },
      ]
    );
  };

  /* ---------- Conteo ---------- */
  // Un toque en una celda = un vehículo de esa entrada y ese tipo hacia la salida elegida.
  // Es estable (no cambia entre dibujos) para que las celdas memoizadas no se redibujen.
  const tocarCelda = useCallback((entrada, tipo) => {
    const t = Date.now();
    if (!sesionRef.current || t < inicioRef.current || t >= finRef.current) {
      Alert.alert('Jornada finalizada', 'El tiempo de la jornada terminó: ya no se pueden registrar más vehículos.');
      return;
    }
    const salidaElegida = salidasRef.current[entrada];
    const trayectoriaId = trayectoriaDeCelda(matrizRef.current, entrada, tipo, salidaElegida);
    if (!trayectoriaId) return; // celda que no aplica o salida sin elegir

    let resultado;
    try {
      resultado = registrar({
        jornadaId: jornada.id,
        aforadorId: aforador.id,
        trayectoriaId,
        tipo,
        salida: salidaElegida,
        ts: t,
      });
    } catch (error) {
      Alert.alert('Error', error.message);
      return;
    }

    try {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
    } catch (e) {}

    const k = claveConteo(trayectoriaId, tipo, salidaElegida);
    setConteos((prev) => ({ ...prev, [k]: (prev[k] || 0) + 1 }));
    setUltimo({ seq: resultado.seq, trayectoria_id: trayectoriaId, tipo, salida: salidaElegida, ts: t });
    setSync((s) => ({ ...s, pendientes: s.pendientes + 1 }));

    resultado.guardado.catch(async (error) => {
      // Si no se pudo guardar en el teléfono, se vuelve a leer lo realmente guardado
      Alert.alert('No se pudo guardar el último registro', error.message);
      try {
        const estado = await cargarEstado(jornada.id, aforador.id, matrizRef.current.trayectoriaIds);
        if (montado.current) {
          setConteos(estado.conteos);
          setUltimo(estado.ultimo);
        }
      } catch (e) {}
    });
  }, []);

  const deshacer = async () => {
    if (finalizada || deshaciendo.current) return;
    deshaciendo.current = true;
    try {
      const r = await anularUltimo({
        jornadaId: jornada.id,
        aforadorId: aforador.id,
        trayectoriaIds: matriz.trayectoriaIds,
      });
      if (!r) return;
      const k = claveConteo(r.anulado.trayectoria_id, r.anulado.tipo, r.anulado.salida);
      setConteos((prev) => ({ ...prev, [k]: Math.max(0, (prev[k] || 0) - 1) }));
      setUltimo(r.ultimo);
      const p = await contarPendientes(jornada.id, aforador.id);
      if (montado.current) setSync((s) => ({ ...s, pendientes: p }));
    } catch (error) {
      Alert.alert('Error', 'No se pudo deshacer: ' + error.message);
    } finally {
      deshaciendo.current = false;
    }
  };

  const verObservacion = (entrada) => {
    Alert.alert(`Entra por ${nombreAcceso(entrada.codigo)} (${entrada.codigo})`, entrada.observacion);
  };

  /* ---------- Totales ---------- */
  const totales = useMemo(() => totalesDe(conteos, matriz), [conteos, matriz]);
  // Cada fila de entrada tiene la altura que necesitan sus salidas (mínimo una fila normal)
  const altos = useMemo(() => {
    const m = {};
    matriz.entradas.forEach((e) => { m[e.codigo] = altoFila(e); });
    return m;
  }, [matriz]);
  // Altura real de cada fila: la mide el bloque de salidas (el más alto de la fila) y las otras dos
  // partes la copian, así la fila siempre alinea aunque las salidas ocupen más líneas de lo previsto
  const [medidos, setMedidos] = useState({});
  const medir = (codigo, alto) => {
    const h = Math.ceil(alto);
    setMedidos((prev) => (prev[codigo] === h ? prev : { ...prev, [codigo]: h }));
  };
  const altoDe = (codigo) => medidos[codigo] ?? altos[codigo];

  /* ---------- Pantallas ---------- */
  if (cargando) {
    return (
      <View style={styles.centrado}>
        <ActivityIndicator color={colors.primary} />
      </View>
    );
  }

  if (errorCarga) {
    return (
      <View style={styles.centrado}>
        <Text style={styles.textoCentro}>No se pudo abrir el conteo: {errorCarga}</Text>
      </View>
    );
  }

  if (matriz.columnas.length === 0) {
    return (
      <View style={styles.centrado}>
        <Text style={styles.textoCentro}>No tienes tipos de vehículo asignados para esta jornada.</Text>
      </View>
    );
  }

  if (ahora.getTime() < inicioMs) {
    return (
      <View style={styles.centrado}>
        <Ionicons name="time-outline" size={44} color={colors.primary} />
        <Text style={styles.textoCentro}>
          Esta jornada aún no inicia. Comienza a las {formatoHora(new Date(inicioMs))}.
        </Text>
      </View>
    );
  }

  if (!sesion) {
    if (finalizada) {
      return (
        <View style={styles.centrado}>
          <Ionicons name="checkmark-circle-outline" size={44} color={colors.textMuted} />
          <Text style={styles.textoCentro}>La jornada ya terminó y no se registró conteo en este teléfono.</Text>
        </View>
      );
    }
    return (
      <ScrollView contentContainerStyle={styles.inicioContenido} style={styles.raiz}>
        <Ionicons name="location-outline" size={44} color={colors.primary} />
        <Text style={styles.tituloInicio}>{interseccion.nombre}</Text>
        {matriz.entradas.map((e) => (
          <View key={e.codigo} style={styles.inicioEntrada}>
            <Text style={styles.textoInicio}>Entra por {nombreAcceso(e.codigo)} ({e.codigo})</Text>
            {tareas
              .filter((t) => t.trayectoria.origenCodigo === e.codigo)
              .sort((a, b) => (a.trayectoria.numero ?? 0) - (b.trayectoria.numero ?? 0))
              .map((t) => (
                <Text key={t.trayectoria.id} style={styles.trayItem}>
                  {tituloTrayectoria(t.trayectoria)}: sale por {textoSalidas(t.trayectoria)}
                </Text>
              ))}
            {!!e.observacion && <Text style={styles.inicioObservacion}>Observación: {e.observacion}</Text>}
          </View>
        ))}
        <Text style={styles.notaInicio}>
          Al iniciar, la app registra tu ubicación para dejar constancia de dónde se hace el conteo.
          Si no hay señal GPS, puedes continuar sin ella.
        </Text>
        {iniciando ? (
          <ActivityIndicator color={colors.primary} />
        ) : (
          <TouchableOpacity style={styles.botonIniciar} onPress={iniciar}>
            <Text style={styles.botonIniciarTexto}>Iniciar conteo</Text>
          </TouchableOpacity>
        )}
      </ScrollView>
    );
  }

  const restanteMin = Math.max(1, Math.ceil((finMs - ahora.getTime()) / 60000));
  const entradaUltimo = ultimo ? matriz.entradaPorTrayectoria[ultimo.trayectoria_id] : null;
  const faltaSalida = matriz.entradas.some((e) => !salidas[e.codigo]);
  const sinDeshacer = !ultimo || finalizada;

  let colorSync = '#2E8B57';
  let textoSync = 'Sincronizado';
  let iconoSync = 'cloud-done-outline';
  if (sync.estado === 'error') {
    colorSync = colors.danger;
    textoSync = 'Error · toca para ver';
    iconoSync = 'alert-circle-outline';
  } else if (sync.estado === 'sin_conexion') {
    colorSync = '#B7791F';
    textoSync = `Sin conexión · ${sync.pendientes} pendientes`;
    iconoSync = 'cloud-offline-outline';
  } else if (sync.pendientes > 0) {
    colorSync = '#B7791F';
    textoSync = `${sync.pendientes} pendientes`;
    iconoSync = 'cloud-upload-outline';
  }

  const tiempoTexto = finalizada
    ? 'Jornada finalizada'
    : `Quedan ${formatoDuracion(restanteMin)} · termina a las ${formatoHora(new Date(finMs))}`;
  const ultimoTexto = ultimo
    ? `Último: ${nombreTipo(ultimo.tipo)} · ${
        entradaUltimo ? `${nombreAcceso(entradaUltimo)} → ` : ''
      }${nombreAcceso(ultimo.salida)} · ${new Date(ultimo.ts).toLocaleTimeString('es-CO')}`
    : 'Aún no hay registros';

  const badgeSync = (
    <TouchableOpacity style={[styles.badgeSync, { backgroundColor: colorSync + '22' }]} onPress={alTocarSync}>
      {sincronizandoManual ? (
        <ActivityIndicator size="small" color={colorSync} />
      ) : (
        <Ionicons name={iconoSync} size={14} color={colorSync} />
      )}
      <Text style={[styles.badgeSyncTexto, { color: colorSync }]}>{textoSync}</Text>
    </TouchableOpacity>
  );

  const botonDeshacer = (
    <TouchableOpacity
      style={[styles.botonDeshacer, sinDeshacer && styles.botonDeshacerDeshabilitado]}
      disabled={sinDeshacer}
      onPress={deshacer}
    >
      <Ionicons name="arrow-undo-outline" size={18} color={colors.danger} />
      <Text style={styles.botonDeshacerTexto}>Deshacer</Text>
    </TouchableOpacity>
  );

  return (
    <View style={[styles.raiz, horizontal && { paddingLeft: insets.left, paddingRight: insets.right }]}>
      {horizontal ? (
        // Giro horizontal: una sola barra delgada arriba, para dejarle el alto a la matriz
        <View style={styles.barraHorizontal}>
          <View style={styles.barraTitulo}>
            <Text style={styles.titulo} numberOfLines={1}>{interseccion.nombre}</Text>
            <Text style={styles.tiempo} numberOfLines={1}>{tiempoTexto}</Text>
          </View>
          <View style={styles.barraTotal}>
            <Text style={styles.totalCompacto}>{totales.total}</Text>
            <Text style={styles.totalEtiqueta}>vehículos</Text>
          </View>
          <Text style={styles.barraUltimo} numberOfLines={2}>
            {faltaSalida && !finalizada ? 'Elige la salida de cada entrada →' : ultimoTexto}
          </Text>
          {badgeSync}
          {botonDeshacer}
        </View>
      ) : (
        <View style={styles.cabecera}>
          <View style={{ flex: 1 }}>
            <Text style={styles.titulo}>{interseccion.nombre}</Text>
            <Text style={styles.subtituloCab}>
              {matriz.entradas.length === 1 ? 'Entrada' : 'Entradas'}: {entradasCodigos.join(', ')}
            </Text>
            <Text style={styles.tiempo}>{tiempoTexto}</Text>
          </View>
          {badgeSync}
        </View>
      )}

      {finalizada && (
        <View style={styles.bannerFin}>
          <Text style={styles.bannerFinTexto}>
            El conteo está cerrado. Lo registrado se conserva y se envía a la nube.
          </Text>
        </View>
      )}

      {sesion.ubicacion_verificada !== 1 && (
        <Text style={styles.avisoUbicacion}>Ubicación no verificada</Text>
      )}

      {!horizontal && (
        <View style={styles.resumen}>
          <View>
            <Text style={styles.total}>{totales.total}</Text>
            <Text style={styles.totalEtiqueta}>vehículos</Text>
          </View>
          <Text style={faltaSalida && !finalizada ? styles.salidaHint : styles.salidaActual}>
            {faltaSalida && !finalizada
              ? 'Elige la salida de cada entrada →'
              : 'Toca una celda para contar un vehículo'}
          </Text>
        </View>
      )}

      {/* Tres partes alineadas fila por fila: entradas (fijas), tipos (se desplazan) y salidas de cada entrada */}
      <ScrollView style={styles.matrizScroll}>
        <View style={styles.matrizFila}>
          <View style={{ width: ANCHO_ENTRADA }}>
            <View style={[styles.esquina, { height: ALTO_CABECERA }]}>
              <Text style={styles.esquinaTexto}>Entra por</Text>
            </View>
            {matriz.entradas.map((e) => {
              const elegida = salidas[e.codigo];
              return (
                <Pressable
                  key={e.codigo}
                  style={[styles.entradaCab, { height: altoDe(e.codigo) }]}
                  disabled={!e.observacion}
                  onPress={() => verObservacion(e)}
                >
                  <View style={styles.entradaLinea}>
                    <Text style={styles.entradaCodigo}>{e.codigo}</Text>
                    <Text style={styles.entradaTotal}>{totales.porEntrada[e.codigo] || 0}</Text>
                  </View>
                  <Text style={styles.entradaNombre} numberOfLines={1}>{nombreAcceso(e.codigo)}</Text>
                  {elegida ? (
                    <Text style={styles.entradaSalida}>→ {elegida}</Text>
                  ) : (
                    <Text style={styles.entradaSalidaHint}>Elige salida</Text>
                  )}
                  {!!e.observacion && (
                    <Text style={styles.entradaObs} numberOfLines={1}>ⓘ {e.observacion}</Text>
                  )}
                </Pressable>
              );
            })}
          </View>

          <ScrollView horizontal showsHorizontalScrollIndicator style={styles.matrizTipos}>
            <View>
              <View style={[styles.cabeceraColumnas, { height: ALTO_CABECERA }]}>
                {matriz.columnas.map((t) => (
                  <View key={t.codigo} style={styles.colCab}>
                    <IconoTipo codigo={t.codigo} grupo={t.grupo} tamano={18} />
                    <Text style={[styles.colCabCodigo, { color: colorDeTipo(t.codigo, t.grupo) }]}>{t.codigo}</Text>
                    <Text style={styles.colCabNombre} numberOfLines={2}>
                      {t.nivel === 'categoria' && t.codigo !== 'OTR' ? `${t.nombre} · general` : t.nombre}
                    </Text>
                  </View>
                ))}
              </View>
              {matriz.entradas.map((e) => (
                <View key={e.codigo} style={[styles.filaMatriz, { height: altoDe(e.codigo) }]}>
                  {matriz.columnas.map((t) => {
                    const aplica = !!trayectoriaDeCelda(matriz, e.codigo, t.codigo, salidas[e.codigo]);
                    return (
                      <CeldaConteo
                        key={t.codigo}
                        entrada={e.codigo}
                        tipo={t.codigo}
                        color={colorDeTipo(t.codigo, t.grupo)}
                        n={aplica ? conteoDeCelda(conteos, matriz, e.codigo, t.codigo, salidas[e.codigo]) : 0}
                        activa={aplica}
                        bloqueada={finalizada}
                        onPress={tocarCelda}
                      />
                    );
                  })}
                </View>
              ))}
            </View>
          </ScrollView>

          <View style={{ width: ANCHO_SALIDAS }}>
            <View style={[styles.esquina, styles.esquinaSalidas, { height: ALTO_CABECERA }]}>
              <Text style={styles.esquinaTexto}>Sale por</Text>
            </View>
            {matriz.entradas.map((e) => (
              <View
                key={e.codigo}
                style={[styles.salidasFila, { minHeight: altos[e.codigo] }]}
                onLayout={(ev) => medir(e.codigo, ev.nativeEvent.layout.height)}
              >
                {e.trayectorias.map((tr) => (
                  <View key={tr.id}>
                    <Text style={styles.salidasTitulo} numberOfLines={1}>{tr.titulo}</Text>
                    <View style={styles.salidasChips}>
                      {tr.salidas.map((s) => {
                        const activa = salidas[e.codigo] === s;
                        const retorno = s === e.codigo;
                        return (
                          <Pressable
                            key={s}
                            accessibilityRole="button"
                            accessibilityLabel={`${tr.titulo}: salida ${nombreAcceso(s)}${retorno ? ' (retorno)' : ''}`}
                            style={[styles.chipSalida, activa && styles.chipSalidaActivo]}
                            onPress={() => setSalidas((prev) => ({ ...prev, [e.codigo]: s }))}
                          >
                            <Text style={[styles.chipCodigo, activa && styles.chipTextoActivo]}>
                              {s}{retorno ? '↩' : ''}
                            </Text>
                            <Text style={[styles.chipConteo, activa && styles.chipTextoActivo]}>
                              {totales.porEntradaSalida[`${e.codigo}|${s}`] || 0}
                            </Text>
                          </Pressable>
                        );
                      })}
                    </View>
                  </View>
                ))}
              </View>
            ))}
          </View>
        </View>
      </ScrollView>

      {!horizontal && (
        <View style={[styles.pie, { paddingBottom: spacing.md + insets.bottom }]}>
          {botonDeshacer}
          <Text style={styles.ultimoTexto} numberOfLines={2}>{ultimoTexto}</Text>
        </View>
      )}
    </View>
  );
}
