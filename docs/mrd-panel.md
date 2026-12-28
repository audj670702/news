# MRD · Biblioteca técnica y continuidad

Actualización: 28 de diciembre de 2026. Aplicación: Mesa de Redacción Digital (MRD). Panel Wix: [scad.mx/panel-mrd](https://www.scad.mx/panel-mrd). NEWS es la PWA de acceso al panel, no el repositorio de las fuentes Wix. Esta ficha es una referencia técnica de continuidad y se rige por las [premisas generales de desarrollo de SCaD](https://github.com/audj670702/scad-sys/blob/main/AGENTS.md).

## Versiones de referencia y alcance

| Componente | Versión | Evidencia |
|---|---|---|
| HTML MRD_Panel | 0.2.114 | Paquete de código y versión visible en el panel público |
| VELO MRD_Panel | 0.2.46 | Paquete 0.2.113 y versión visible en el panel público |
| backend/mrdVialRutas.web.js | 0.1.5 | Código del paquete 0.2.114 |
| backend/mrdEditorialCore.js | 0.8.16 | Código del paquete 0.2.113 |
| backend/mrdEditorial.web.js | 0.8.3 | Código del paquete 0.2.112 |
| Núcleo de Monitoreo | 0.1.12 | Referencia de compatibilidad de los paquetes revisados; no modificado por 0.2.113–0.2.114 |

La versión visible del panel se comprobó en el sitio público el 28-12-2026. Ello no acredita por sí solo la identidad byte a byte de todos los archivos backend ni la operación autenticada. Contrastar las fuentes efectivas de Wix y sus dependencias antes de cualquier intervención.

## Monitoreo selectivo de tramos carreteros

- Objetivo: recuperar únicamente información vial solicitada por el operador; no incorporar automáticamente captaciones masivas de TomTom ni consultas urbanas generales.
- Selección libre de origen y destino (buscadores geográficos), tipo de carretera y ruta identificada. No restringir la consulta a un catálogo cerrado de carreteras. Ofrecer guardar el tramo para reutilización como opción independiente de consultar.
- Diferenciar incidencias y flujo puntual. Las primeras se acotan por carretera/zona; no atribuir sentido si no está determinado. El flujo puntual representa los segmentos efectivamente verificados, no todo el recorrido ni una velocidad general de autopista.
- La consulta expresa del tramo incorpora captaciones a Bandeja; la selección de líneas/grupos conserva la lógica de Monitoreo. Mantener deduplicación y reportar resultados, descartes, duplicados y fallas. Una consulta sin incidencias no prueba ausencia total de afectaciones.
- TomTom: geocodificación, cálculo de ruta y tráfico según endpoints y permisos habilitados. Mantener las credenciales exclusivamente en backend/gestión de secretos; no exponerlas en HTML, GitHub ni reportes. Verificar configuración real, contrato y versión de cada línea antes de intervenir. No alterar el motor de Monitoreo al ajustar únicamente el reporte.

## Gestión informativa y editorial · ciclo de vida (0.2.112–0.2.113)

- Bandeja es el origen único de las captaciones para un proyecto editorial. Eliminar la transferencia obligatoria a una Mesa Editorial intermedia y la bifurcación de selección en Insumos. Los estados históricos deben seguir siendo interpretables.
- Captación: información cruda, datos o material audiovisual/anexos. Su conservación después de finalizar el producto es excepcional, mediante reserva explícita; el almacenamiento no debe crecer indefinidamente.
- Proyecto: instrumento de construcción de la nota. Al concluir, retirar el proyecto operativo o conservarlo expresamente como plantilla reutilizable, no como acumulación de proyectos terminados.
- Producto terminado: integración a Catálogo y/o exportación confirmada, según destino. La simple vista previa, edición o intento de exportación no equivale a cierre. Mostrar las decisiones de reserva de captaciones y plantilla del proyecto al confirmar el cierre.
- Implementación revisada: retiro lógico de registros elegibles con identificadores mínimos de trazabilidad/deduplicación; no equivale a purga física de archivos ni de toda su metadata. Preservar registros reservados, utilizados por otros proyectos, productos o realización, y adjuntos vinculados. No borrar originales físicos. Verificar dependencias de plantillas y productos antes de retirar registros.
- El cierre debe ser reintentable sin duplicar efectos. No presumir transacciones atómicas entre colecciones Wix. Separar rollback de código de recuperación de datos: el primero no restaura contenidos retirados. Mantener permisos y contexto EO.

## Reporte vial TV · criterio de producción (0.2.113–0.2.114)

1. Apertura con mapa real del recorrido completo; origen/destino, número y tipo de carretera, distancia, fecha y hora de emisión del **reporte**, visibles y con terminología para el público.
2. Mostrar referencia de duración del viaje, velocidad de referencia y retraso por tráfico. En la secuencia, acercamientos animados a los puntos con afectación, etiquetas de ubicación y demora disponible; no reducir el video a una tabla o a una línea esquemática.
3. Cuando existan varias incidencias, mantener la visión global y priorizar los acercamientos. Conservar todos los puntos localizados en el mapa y limitar los acercamientos detallados a cinco por grupo en esta versión; no presentar un subconjunto como cobertura total.
4. Mapa real OpenFreeMap / MapLibre GL 5.6.0 incorporado bajo demanda en 0.2.113, sin una nueva consulta TomTom al reproducir o exportar. Preservar atribución cartográfica obligatoria sin saturar la presentación. Si el mapa no carga, impedir la exportación cartográfica en vez de reemplazarlo silenciosamente por una línea.
5. 0.2.114 conserva el trazado real condensado de la ruta (hasta 180 puntos), resumen de ruta y datos necesarios para video. No inventar geometría, duración o condiciones a partir de captaciones históricas incompletas: efectuar una nueva consulta selectiva si faltan. Distinguir consultas de diferente fecha/hora.
6. La animación incorpora movimientos y transiciones, no sólo fotogramas de datos. Conservar funciones de edición/audio existentes; no declarar habilitadas pistas o grabación nuevas si no se han contrastado.

### Referencia de velocidad y duración

Criterio aprobado: utilizar el máximo permitido informado para cada segmento. Sólo en ausencia de un límite válido informado, utilizar 110 km/h como referencia de cálculo; es una convención de presentación, no una afirmación del límite legal ni recomendación de velocidad de conducción. No usar 110 para sustituir límites conocidos.

El código 0.1.5 calcula la duración base por segmentos (distancia dividida por el límite correspondiente; el menor prevalece si se solapan límites). Registra kilómetros con/sin límite y rango de límites de referencia. La demora global de TomTom se agrega una sola vez: no sumar demoras de incidencias individuales porque pueden solaparse. Si falta demora, no inventar el total; ante cierre que impida el viaje, no presentar un ETA como válido.

Campos de resumen relevantes: longitudKm, tiempoSeg (travelTimeInSeconds de TomTom), demoraSeg (trafficDelayInSeconds), sinTraficoSeg, afectadosKm, consultadoEn; referenciaViaje (baseSeg, totalSeg, kmConLimite, kmSinLimite, hayLimite, haySinLimite, limiteMin, limiteMax, referenciaSinLimite). Fecha del reporte y fecha de consulta son conceptos distintos: reportadoEn corresponde al armado del reporte; consultadoEn identifica la observación de tráfico.

**Distinción pendiente de ajuste/validación (no implementada en 0.2.114):** el rótulo actual «Tiempo estimado» expresa la referencia calculada más la demora, no necesariamente el tiempo de viaje estimado directamente por TomTom. No homologar cifras de proveedores por apariencia. Se propone distinguir «Tiempo de referencia», «Tiempo estimado de viaje» (tiempoSeg del proveedor) y «Retraso por tráfico» (demoraSeg); requiere revisión/autorización antes de modificar código.

## Evidencia y pruebas de continuidad

- El video de comprobación del 28-12-2026, 10:54 h, muestra Celaya–CDMX por cuota (47D/57D), mapa completo, 256.9 km, 2 h 54 min de referencia, 2 min de demora y 2 h 56 min de total. Muestra rango de límites 10–110 km/h, siete puntos de flujo y cero incidencias en las captaciones seleccionadas. El MP4 se verificó como H.264, 1920 × 1080, 15.002 s; no contiene pista de audio.
- En el contraste de las 10:57 h otro proveedor (Mapbox) mostró 247.8 km y 3 h 17 min. La diferencia de unos 9.1 km y 21 min no se puede atribuir al tráfico: no es una comparación homogénea de recorrido, coordenadas, hora ni algoritmo. Recuperar el tiempoSeg original de TomTom para una comparación controlada.
- Comprobaciones de código/escenarios: límites conocidos, fallback sólo donde falta límite, demora ausente, agrupación temporal, captaciones históricas incompletas, cierre editorial, selección de Bandeja y protección de referencias. Las pruebas de escenarios no sustituyen la validación autenticada en Wix.
- Pendiente: contraste directo del backend instalado, ejecución autenticada integral (consulta → Bandeja → proyecto → animación y audio → exportación/Catálogo → cierre y reserva) y evaluación de la ayuda de usuario en el Asistente IA central antes de modificar su biblioteca. No se afirma que este último esté actualizado por esta ficha.

## Fuentes de código y respaldos

Los paquetes íntegros se conservan en el almacenamiento privado autorizado. No se reproducen fuentes Wix, credenciales, registros CMS ni archivos de usuarios en este repositorio público. Identificar los paquetes por nombre y SHA-256; recuperar sólo los archivos pertinentes antes de intervenir.

| Paquete | Contenido relevante | SHA-256 |
|---|---|---|
| MRD_Reporte_Vial_v0.2.114.zip | HTML 0.2.114; mrdVialRutas.web.js 0.1.5 | 7768384d864cf6779b7a114f2616ce655d2365016b0e60597f85f798e77f4708 |
| MRD_v0.2.113.zip | HTML, VELO 0.2.46, mrdEditorialCore.js 0.8.16; mapa y Bandeja única | 6b701d8c00a995cfa8d9a254b4affc7fd20183615a9cc6a8ede83828d760e5f8 |
| MRD_Cierre_Editorial_v0.2.112.zip | HTML, VELO, mrdEditorial.web.js 0.8.3 y núcleo editorial precedente | c11e7d990d7b53f467059548b20e1a6ee2486063dd6f6c855e7866bcc4d38d12 |

No se localizó un repositorio privado específico de fuentes MRD entre los accesibles en esta actualización; no confundir NEWS con dicho repositorio ni presumir que el código operativo está sincronizado con GitHub. Actualizar esta ficha cuando se verifique un cambio y su versión visible, preservando el historial de Git. Esta actualización documental no modifica Wix, CMS, secretos, publicaciones ni datos.
