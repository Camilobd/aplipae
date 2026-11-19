// Catálogo base de tipos de vehículo, en dos niveles:
//   categoría    -> conteo general   (por ejemplo "Livianos")
//   subcategoría -> conteo específico (por ejemplo "Taxis")
// Es la fuente única: la app lo sincroniza con la colección "tiposVehiculo" de Firestore
// (utils/tiposVehiculo.js). Las siglas (codigo) identifican cada tipo en conteos, reportes y CSV:
// una vez usadas en datos reales no deben cambiar.

export const CODIGO_OBLIGATORIO = 'OTR'; // RN-4: "Otros / no identificado" siempre activo

export const CATEGORIAS = [
  { codigo: 'MMV', nombre: 'Micromovilidad' },
  { codigo: 'LIV', nombre: 'Livianos' },
  { codigo: 'BUS', nombre: 'Buses (Transporte público)' },
  { codigo: 'CRI', nombre: 'Camión rígido' },
  { codigo: 'CAR', nombre: 'Camión articulado' },
  { codigo: 'OTR', nombre: 'Otros' },
];

const SUBCATEGORIAS = [
  { codigo: 'BIC', nombre: 'Bicicletas', categoriaCodigo: 'MMV' },
  { codigo: 'PAT', nombre: 'Patinetas eléctricas', categoriaCodigo: 'MMV' },
  { codigo: 'CIC', nombre: 'Ciclomotores', categoriaCodigo: 'MMV' },
  { codigo: 'MOT', nombre: 'Motocicletas', categoriaCodigo: 'MMV' },

  { codigo: 'AUT', nombre: 'Automóviles particulares', categoriaCodigo: 'LIV' },
  { codigo: 'TAX', nombre: 'Taxis', categoriaCodigo: 'LIV' },
  { codigo: 'CPR', nombre: 'Camperos', categoriaCodigo: 'LIV' },
  { codigo: 'PCK', nombre: 'Camionetas (pick-up)', categoriaCodigo: 'LIV' },
  { codigo: 'VAN', nombre: 'Vans de pasajeros', categoriaCodigo: 'LIV' },

  { codigo: 'MBU', nombre: 'Microbús', categoriaCodigo: 'BUS' },
  { codigo: 'BUT', nombre: 'Buseta/Busetón', categoriaCodigo: 'BUS' },
  { codigo: 'BUC', nombre: 'Bus convencional', categoriaCodigo: 'BUS' },
  { codigo: 'BUA', nombre: 'Bus articulado (SITP / TransMilenio)', categoriaCodigo: 'BUS' },

  { codigo: 'C2', nombre: 'C2 / Turbo', categoriaCodigo: 'CRI' },
  { codigo: 'C3', nombre: 'C3 / Dobletroque', categoriaCodigo: 'CRI' },
  { codigo: 'C4', nombre: 'C4', categoriaCodigo: 'CRI' },

  { codigo: 'TRC', nombre: 'Tractocamiones con semirremolque (tractomulas)', categoriaCodigo: 'CAR' },
  { codigo: 'CRR', nombre: 'Camiones rígidos con remolque', categoriaCodigo: 'CAR' },
];

// Nombre con el que la categoría aparece como tipo contable (la categoría OTR no tiene subcategorías)
const NOMBRE_COMO_TIPO = { OTR: 'Otros / no identificado' };

// Lista plana lista para guardar: cada categoría seguida de sus subcategorías.
// "grupo" es el nombre de la categoría; las pantallas lo usan para agrupar.
export const CATALOGO_BASE = (() => {
  const lista = [];
  let orden = 1;
  CATEGORIAS.forEach((cat) => {
    lista.push({
      codigo: cat.codigo,
      nombre: NOMBRE_COMO_TIPO[cat.codigo] ?? cat.nombre,
      nivel: 'categoria',
      categoriaCodigo: cat.codigo,
      grupo: cat.nombre,
      orden: orden++,
    });
    SUBCATEGORIAS.filter((s) => s.categoriaCodigo === cat.codigo).forEach((s) => {
      lista.push({
        codigo: s.codigo,
        nombre: s.nombre,
        nivel: 'subcategoria',
        categoriaCodigo: cat.codigo,
        grupo: cat.nombre,
        orden: orden++,
      });
    });
  });
  return lista;
})();

export function categoriaDeCodigo(codigo) {
  return CATALOGO_BASE.find((t) => t.codigo === codigo)?.categoriaCodigo ?? null;
}

const CAMPOS_SINCRONIZADOS = ['nombre', 'nivel', 'categoriaCodigo', 'grupo', 'orden'];

// Compara lo que hay guardado con el catálogo base y dice qué crear, actualizar y eliminar.
//  - Los tipos guardados que no están en el catálogo base se eliminan (incluye los duplicados).
//  - Los que ya existen se actualizan sin tocar "activo" (lo decide el administrador),
//    salvo "Otros / no identificado", que siempre queda activo (RN-4).
// Es una función pura: repetirla sobre el resultado ya aplicado no produce cambios.
export function planificarSincronizacion(existentes, base = CATALOGO_BASE) {
  const codigosBase = new Set(base.map((t) => t.codigo));
  const vigentes = {};
  const eliminar = [];

  existentes.forEach((t) => {
    if (codigosBase.has(t.codigo) && !vigentes[t.codigo]) vigentes[t.codigo] = t;
    else eliminar.push(t.id);
  });

  const crear = [];
  const actualizar = [];
  base.forEach((b) => {
    const actual = vigentes[b.codigo];
    if (!actual) {
      crear.push({ ...b, activo: true });
      return;
    }
    const cambios = {};
    CAMPOS_SINCRONIZADOS.forEach((campo) => {
      if (actual[campo] !== b[campo]) cambios[campo] = b[campo];
    });
    if (b.codigo === CODIGO_OBLIGATORIO && actual.activo !== true) cambios.activo = true;
    if (Object.keys(cambios).length > 0) actualizar.push({ id: actual.id, cambios });
  });

  return { crear, actualizar, eliminar };
}
