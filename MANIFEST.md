# APLIPAE – Etapa B: tipología por categoría, asignaciones sin exclusividad y observación

**Requiere la etapa A ya copiada** (usa `constants/catalogoVehiculos.js` y el catálogo de dos niveles en Firestore).
Copiar cada archivo a la misma ruta dentro de `C:\Dev\ITV\aplipae`, conservando las carpetas.

| # | Ruta | Estado | Cambio |
|---|------|--------|--------|
| 1 | `utils/tipologia.js` | NUEVO | Lógica pura de la tipología de una jornada: niveles general / específico / no contar por categoría, mezcla entre categorías, OTR siempre incluido, bloqueo de cambio de nivel con conteos, tipos que salen, textos. |
| 2 | `components/SelectorTipologia.js` | NUEVO | Selector por categoría (No contar / General / Específico) con casillas de subtipos. |
| 3 | `utils/jornadas.js` | Reemplaza | Nueva `codigosConConteos(jornadaId)`; aclara que `tiposSeleccionados` guarda categorías o subtipos y que `null` = todo en específico. Resto igual. |
| 4 | `utils/asignaciones.js` | Reemplaza | Campo `observacion` en `asignarAforador`; nuevas `getAsignacionesConTipos` y `quitarTiposDeAsignaciones`; `reasignarAforador` conserva la observación en el historial. |
| 5 | `utils/notificaciones.js` | Reemplaza | La observación entra en la huella (solo si existe) y se muestra en el correo; las categorías generales se rotulan "– general". |
| 6 | `screens/JornadaScreen.js` | Reemplaza | El modal plano de tipos pasa a selector por categoría; al guardar bloquea el cambio de nivel con conteos y limpia de las asignaciones los tipos que salen (con aviso previo). |
| 7 | `screens/JornadaFormScreen.js` | Reemplaza | Al duplicar una jornada también se copia la observación de cada asignación (la tipología ya se copiaba). |
| 8 | `screens/AsignacionesScreen.js` | Reemplaza | Sin exclusividad de tipos entre aforadores; nuevo aforador parte con todos los tipos de la jornada; campo de observación por aforador; observación visible en la lista. |
| 9 | `screens/AsignacionesScreen.styles.js` | Reemplaza | Estilos de la observación; se quitan los de "tipo tomado por otro". |
| 10 | `screens/NotificarScreen.js` | Reemplaza | Pasa la observación de cada asignación al correo y a la huella. |

No cambia: `utils/conteoLocal.js`, `ConteoScreen.js`, `MisTareasScreen.js`, reportes (etapas C y D).
