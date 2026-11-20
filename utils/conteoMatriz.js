// Lógica de la matriz de conteo: filas = entradas, columnas = tipos. Cada entrada tiene sus propias
// trayectorias y cada trayectoria sus propias salidas; la salida elegida se recuerda por entrada.
// Son funciones puras (sin React ni base de datos), por eso se pueden probar aparte.
//
// Entrada de armarMatriz:
//   tareas:   [{ asignacion, trayectoria }] del aforador en la jornada (todas sus entradas)
//   catalogo: catálogo de tipos de vehículo (categorías y subcategorías), en su orden
//
// La trayectoria de cada toque se deduce de (entrada, salida, tipo). Es única porque dos
// trayectorias de la misma entrada no comparten salida.

import { salidasDe, ordenAcceso, tituloTrayectoria } from '../constants/rilsa';

export const claveDestino = (entrada, tipo, salida) => `${entrada}|${tipo}|${salida}`;
export const claveConteo = (trayectoriaId, tipo, salida) => `${trayectoriaId}|${tipo}|${salida}`;

// Medidas (en dp) del bloque de salidas de cada fila. La fila de una entrada crece si tiene muchas
// salidas, y la cabecera, las celdas y las salidas de esa fila usan la misma altura.
export const ALTO_FILA_MINIMO = 72;
export const ALTO_TITULO_TRAYECTORIA = 16;
export const ALTO_LINEA_SALIDAS = 40;
export const SALIDAS_POR_LINEA = 2;
const RELLENO_SALIDAS = 8;

export function altoFila(entrada) {
  const alto = entrada.trayectorias.reduce(
    (suma, t) => suma + ALTO_TITULO_TRAYECTORIA + Math.ceil(t.salidas.length / SALIDAS_POR_LINEA) * ALTO_LINEA_SALIDAS,
    RELLENO_SALIDAS
  );
  return Math.max(ALTO_FILA_MINIMO, alto);
}

export function armarMatriz(tareas, catalogo) {
  const destino = {}; // "entrada|tipo|salida" -> trayectoriaId
  const porEntrada = {}; // entrada -> { trayectorias, observaciones }
  const entradaPorTrayectoria = {};
  const tiposUsados = new Set();

  tareas.forEach(({ asignacion, trayectoria }) => {
    const entrada = trayectoria?.origenCodigo;
    if (!entrada) return;

    if (!porEntrada[entrada]) porEntrada[entrada] = { trayectorias: [], observaciones: [] };
    porEntrada[entrada].trayectorias.push({
      id: trayectoria.id,
      numero: trayectoria.numero ?? 0,
      titulo: tituloTrayectoria(trayectoria),
      salidas: [...salidasDe(trayectoria)].sort((a, b) => ordenAcceso(a) - ordenAcceso(b)),
    });
    entradaPorTrayectoria[trayectoria.id] = entrada;

    const obs = (asignacion?.observacion || '').trim();
    if (obs && !porEntrada[entrada].observaciones.includes(obs)) porEntrada[entrada].observaciones.push(obs);

    (asignacion?.tiposAsignados || []).forEach((tipo) => {
      salidasDe(trayectoria).forEach((salida) => {
        const k = claveDestino(entrada, tipo, salida);
        if (!destino[k]) destino[k] = trayectoria.id;
        tiposUsados.add(tipo);
      });
    });
  });

  const entradas = Object.keys(porEntrada)
    .sort((a, b) => ordenAcceso(a) - ordenAcceso(b))
    .map((codigo) => {
      const trayectorias = porEntrada[codigo].trayectorias.sort((a, b) => a.numero - b.numero);
      return {
        codigo,
        trayectorias,
        trayectoriaIds: trayectorias.map((t) => t.id),
        salidas: trayectorias.flatMap((t) => t.salidas),
        observacion: porEntrada[codigo].observaciones.join(' · '),
      };
    });

  return {
    entradas,
    columnas: catalogo.filter((t) => tiposUsados.has(t.codigo)),
    destino,
    entradaPorTrayectoria,
    trayectoriaIds: entradas.flatMap((e) => e.trayectoriaIds),
  };
}

// Salida elegida al abrir el conteo, por entrada: si la entrada tiene una sola salida se elige sola;
// si tiene varias, hay que elegirla (queda en null).
export function salidasIniciales(matriz) {
  const elegidas = {};
  matriz.entradas.forEach((e) => {
    elegidas[e.codigo] = e.salidas.length === 1 ? e.salidas[0] : null;
  });
  return elegidas;
}

// ¿La celda (entrada, tipo) admite conteo hacia la salida elegida de esa entrada?
export function trayectoriaDeCelda(matriz, entrada, tipo, salida) {
  if (!salida) return null;
  return matriz.destino[claveDestino(entrada, tipo, salida)] ?? null;
}

// Número que muestra la celda: lo contado de esa entrada y tipo hacia la salida elegida de la entrada
export function conteoDeCelda(conteos, matriz, entrada, tipo, salida) {
  const trayectoriaId = trayectoriaDeCelda(matriz, entrada, tipo, salida);
  return trayectoriaId ? conteos[claveConteo(trayectoriaId, tipo, salida)] || 0 : 0;
}

// Totales de todo lo contado: general, por entrada, por entrada y salida, y por tipo
export function totalesDe(conteos, matriz) {
  let total = 0;
  const porEntrada = {};
  const porEntradaSalida = {}; // clave "entrada|salida"
  const porTipo = {};
  Object.keys(conteos).forEach((k) => {
    const [trayectoriaId, tipo, salida] = k.split('|');
    const n = conteos[k];
    if (!n) return;
    total += n;
    const entrada = matriz.entradaPorTrayectoria[trayectoriaId];
    if (entrada) {
      porEntrada[entrada] = (porEntrada[entrada] || 0) + n;
      const ks = `${entrada}|${salida}`;
      porEntradaSalida[ks] = (porEntradaSalida[ks] || 0) + n;
    }
    porTipo[tipo] = (porTipo[tipo] || 0) + n;
  });
  return { total, porEntrada, porEntradaSalida, porTipo };
}
