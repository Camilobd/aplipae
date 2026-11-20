# APLIPAE – Etapa C2: salidas por trayectoria y giro horizontal

Ajuste de la etapa C a partir de la prueba en campo. **Requiere la etapa C ya copiada.**
Copiar cada archivo a la misma ruta dentro de `C:\Dev\ITV\aplipae`, conservando las carpetas.

## Paso manual (no viene en el ZIP)
En `app.json`, cambiar `"orientation": "portrait"` por `"orientation": "default"` y reiniciar Expo (cerrar el servidor y volver a abrirlo).

| # | Ruta | Estado | Cambio |
|---|------|--------|--------|
| 1 | `utils/conteoMatriz.js` | Reemplaza | Cada entrada trae sus trayectorias con sus propias salidas; la salida elegida se maneja por entrada (`salidasIniciales`); altura de fila según sus salidas (`altoFila`); totales por entrada y salida. |
| 2 | `screens/ConteoScreen.js` | Reemplaza | Las salidas se muestran a la derecha de cada fila, agrupadas por trayectoria (con marca de retorno) y cada entrada recuerda la suya. Distribución horizontal compacta al girar: barra superior única con Deshacer, sin pie. |
| 3 | `screens/ConteoScreen.styles.js` | Reemplaza | Estilos de las salidas por trayectoria, filas de altura variable y barra horizontal. |

No cambian: `components/CeldaConteo.js`, `conteoLocal.js`, `MisTareasScreen.js`, la sincronización, los reportes ni el esquema de datos.
