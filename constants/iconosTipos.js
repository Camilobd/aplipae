import { CATEGORIAS, categoriaDeCodigo } from './catalogoVehiculos';

// Un ícono por tipo de vehículo, categorías y subcategorías (MaterialCommunityIcons).
// Para cambiar uno, edita su línea.
export const ICONOS_TIPO = {
  MMV: 'bike-fast',
  BIC: 'bike',
  PAT: 'scooter-electric',
  CIC: 'moped',
  MOT: 'motorbike',

  LIV: 'car',
  AUT: 'car',
  TAX: 'taxi',
  CPR: 'car-estate',
  PCK: 'car-pickup',
  VAN: 'van-passenger',

  BUS: 'bus',
  MBU: 'van-utility',
  BUT: 'bus-side',
  BUC: 'bus',
  BUA: 'bus-articulated-front',

  CRI: 'truck',
  C2: 'truck-delivery',
  C3: 'truck-flatbed',
  C4: 'dump-truck',

  CAR: 'truck-trailer',
  TRC: 'truck-trailer',
  CRR: 'truck-cargo-container',

  OTR: 'help-circle-outline',
};

// Un color por categoría: sus subcategorías heredan el de su categoría
export const COLORES_CATEGORIA = {
  MMV: '#0E8A96',
  LIV: '#2F80ED',
  BUS: '#2E8B57',
  CRI: '#B7791F',
  CAR: '#7A4FA0',
  OTR: '#6B7A80',
};

const COLOR_POR_DEFECTO = '#1F5F7A';

export function iconoDeTipo(codigo) {
  return ICONOS_TIPO[codigo] ?? 'help-circle-outline';
}

// "grupo" puede ser el código o el nombre de la categoría
export function colorDeGrupo(grupo) {
  const categoria = CATEGORIAS.find((c) => c.codigo === grupo || c.nombre === grupo);
  return (categoria && COLORES_CATEGORIA[categoria.codigo]) || COLOR_POR_DEFECTO;
}

export function colorDeTipo(codigo, grupo) {
  const categoria = categoriaDeCodigo(codigo);
  return categoria ? COLORES_CATEGORIA[categoria] : colorDeGrupo(grupo);
}
