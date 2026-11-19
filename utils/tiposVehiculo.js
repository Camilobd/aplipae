import { collection, addDoc, getDocs, doc, updateDoc, deleteDoc } from 'firebase/firestore';
import { db } from '../firebaseConfig';
import { planificarSincronizacion } from '../constants/catalogoVehiculos';

let sincronizacionEnCurso = null;

// Deja la colección "tiposVehiculo" igual al catálogo base (constants/catalogoVehiculos.js).
// Solo la puede ejecutar el administrador: las reglas de Firestore no dejan escribir al aforador.
// Es idempotente. Si varias pantallas la piden a la vez, comparten una sola ejecución.
export function sincronizarCatalogo() {
  if (sincronizacionEnCurso) return sincronizacionEnCurso;

  sincronizacionEnCurso = (async () => {
    const coleccion = collection(db, 'tiposVehiculo');
    const snap = await getDocs(coleccion);
    const existentes = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
    const { crear, actualizar, eliminar } = planificarSincronizacion(existentes);

    await Promise.all([
      ...crear.map((t) => addDoc(coleccion, t)),
      ...actualizar.map(({ id, cambios }) => updateDoc(doc(db, 'tiposVehiculo', id), cambios)),
      ...eliminar.map((id) => deleteDoc(doc(db, 'tiposVehiculo', id))),
    ]);

    return { creados: crear.length, actualizados: actualizar.length, eliminados: eliminar.length };
  })().finally(() => {
    sincronizacionEnCurso = null;
  });

  return sincronizacionEnCurso;
}

// Solo lectura: lo usan también los aforadores. Devuelve categorías y subcategorías en orden.
export async function getTiposVehiculo() {
  const snap = await getDocs(collection(db, 'tiposVehiculo'));
  const lista = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
  return lista.sort(
    (a, b) => (a.orden ?? 999) - (b.orden ?? 999) || String(a.codigo).localeCompare(String(b.codigo))
  );
}

// [{ categoria, subcategorias: [...] }] en el orden del catálogo
export function agruparPorCategoria(catalogo) {
  return catalogo
    .filter((t) => t.nivel === 'categoria')
    .map((categoria) => ({
      categoria,
      subcategorias: catalogo.filter(
        (t) => t.nivel === 'subcategoria' && t.categoriaCodigo === categoria.codigo
      ),
    }));
}

export async function toggleActivoTipo(id, activo) {
  await updateDoc(doc(db, 'tiposVehiculo', id), { activo });
}
