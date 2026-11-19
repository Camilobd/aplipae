// Tipología de una jornada: qué se cuenta de cada categoría de vehículos.
//
// Cada categoría se cuenta en uno de tres niveles:
//   'general'    -> se cuenta la categoría completa (por ejemplo "Livianos")
//   'especifico' -> se cuentan sus subcategorías elegidas (por ejemplo "Taxis" y "Camperos")
//   'ninguno'    -> la categoría no se cuenta
// Los niveles se pueden mezclar entre categorías dentro de una misma jornada, pero una categoría
// nunca va en general y específico a la vez.
//
// En la jornada se guarda una lista de códigos (campo "tiposSeleccionados"):
//   - el código de la categoría si va en general,
//   - los códigos de las subcategorías si va en específico,
//   - null = valor por defecto (todas las categorías en específico).
// "Otros / no identificado" (OTR) siempre se cuenta (RN-4).
//
// Este archivo no usa Firebase ni React: son funciones puras, fáciles de probar.

import { CODIGO_OBLIGATORIO } from '../constants/catalogoVehiculos';

const NINGUNO = { nivel: 'ninguno', subs: [] };

// Lo que el coordinador puede elegir en cada categoría según lo activo en el catálogo
export function opcionesPorCategoria(catalogo) {
  return catalogo
    .filter((t) => t.nivel === 'categoria')
    .map((categoria) => {
      const subcategorias = catalogo.filter(
        (t) => t.nivel === 'subcategoria' && t.categoriaCodigo === categoria.codigo && t.activo
      );
      const obligatoria = categoria.codigo === CODIGO_OBLIGATORIO;
      return {
        categoria,
        subcategorias,
        obligatoria,
        generalDisponible: obligatoria || !!categoria.activo,
        especificoDisponible: subcategorias.length > 0,
      };
    });
}

// Convierte la lista guardada en la jornada al estado por categoría { [categoriaCodigo]: { nivel, subs } }
export function estadoDesdeCodigos(codigos, catalogo) {
  const estado = {};
  opcionesPorCategoria(catalogo).forEach((o) => {
    const cod = o.categoria.codigo;
    const subsActivas = o.subcategorias.map((s) => s.codigo);

    if (o.obligatoria) {
      estado[cod] = { nivel: 'general', subs: [] };
    } else if (codigos == null) {
      // Sin configurar: todo en específico (o en general si la categoría no tiene subcategorías activas)
      if (o.especificoDisponible) estado[cod] = { nivel: 'especifico', subs: subsActivas };
      else if (o.generalDisponible) estado[cod] = { nivel: 'general', subs: [] };
      else estado[cod] = NINGUNO;
    } else if (codigos.includes(cod) && o.generalDisponible) {
      estado[cod] = { nivel: 'general', subs: [] };
    } else {
      const subs = subsActivas.filter((c) => codigos.includes(c));
      estado[cod] = subs.length > 0 ? { nivel: 'especifico', subs } : NINGUNO;
    }
  });
  return estado;
}

// Convierte el estado por categoría a la lista de códigos que se guarda en la jornada
export function codigosDesdeEstado(estado, catalogo) {
  const codigos = [];
  opcionesPorCategoria(catalogo).forEach((o) => {
    const cod = o.categoria.codigo;
    const e = estado[cod] ?? NINGUNO;
    if (o.obligatoria) {
      codigos.push(cod);
    } else if (e.nivel === 'general' && o.generalDisponible) {
      codigos.push(cod);
    } else if (e.nivel === 'especifico') {
      o.subcategorias.forEach((s) => {
        if (e.subs.includes(s.codigo)) codigos.push(s.codigo);
      });
    }
  });
  return codigos;
}

// Tipos que realmente se cuentan en la jornada (entradas del catálogo), ya normalizados:
// sin tipos desactivados, sin mezclar niveles en una categoría y siempre con OTR.
export function tiposEfectivos(tiposSeleccionados, catalogo) {
  const codigos = codigosDesdeEstado(estadoDesdeCodigos(tiposSeleccionados ?? null, catalogo), catalogo);
  return codigos.map((c) => catalogo.find((t) => t.codigo === c)).filter(Boolean);
}

// Categorías cuyo nivel no se puede cambiar porque ya tienen conteos de otro nivel.
//  - estado: el estado nuevo que se quiere guardar
//  - usados: códigos de tipo que ya tienen conteos (sin anulados) en la jornada
// Quitar una categoría ("ninguno") o cambiar los tipos dentro de un mismo nivel sí se permite.
export function categoriasBloqueadas(estado, usados, catalogo) {
  const bloqueadas = new Set();
  [...usados].forEach((codigo) => {
    const t = catalogo.find((x) => x.codigo === codigo);
    if (!t) return;
    const nivel = estado[t.categoriaCodigo]?.nivel;
    if (t.nivel === 'categoria' && nivel === 'especifico') bloqueadas.add(t.categoriaCodigo);
    if (t.nivel === 'subcategoria' && nivel === 'general') bloqueadas.add(t.categoriaCodigo);
  });
  return [...bloqueadas];
}

// Tipos que estaban y ya no están (para limpiarlos de las asignaciones)
export function tiposQueSalen(antes, despues) {
  return antes.filter((c) => !despues.includes(c));
}

// Texto corto para los botones: "2 generales · 3 específicas"
export function resumenTipologia(efectivos) {
  const generales = efectivos.filter((t) => t.nivel === 'categoria' && t.codigo !== CODIGO_OBLIGATORIO).length;
  const especificas = new Set(
    efectivos.filter((t) => t.nivel === 'subcategoria').map((t) => t.categoriaCodigo)
  ).size;
  const partes = [];
  if (generales) partes.push(`${generales} ${generales === 1 ? 'general' : 'generales'}`);
  if (especificas) partes.push(`${especificas} ${especificas === 1 ? 'específica' : 'específicas'}`);
  return partes.length ? partes.join(' · ') : 'solo Otros';
}

// Nombre con el que un tipo aparece en pantallas y correos. Las categorías completas se marcan como generales.
export function etiquetaTipo(t) {
  if (t.nivel === 'categoria' && t.codigo !== CODIGO_OBLIGATORIO) return `${t.nombre} – general (${t.codigo})`;
  return `${t.nombre} (${t.codigo})`;
}
