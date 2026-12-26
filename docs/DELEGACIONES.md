# Green Valley v2 · feature/v2-industrial-park-map

La pausa inicial quedó resuelta por el propietario. El último estado figura al final. Cada entrada indica ID, estado, segundos, tokens de entrada y salida y SHA-256 del patch. Pruebas a cargo de Codex. Los commits se identifican por su título en el historial local.

## Fase 0 · docs: verify local audit · base 44c1ad0
Auditoría de docs/MAPA.md frente a src/map, Export y pruebas de dominio y navegador. Solo audit.md temporal. Primer intento descartado por permisos. Reintento aceptado parcialmente tras verificar los 8 hashes iniciales (incluida la ausencia del informe), longitud y digest, sin conflictos y con limpieza verificada en ambos. Sin pruebas generadas. Base previa 10 Vitest y 2 Playwright aprobadas.

8e7123f8f09e44458e44202010658b2a · permission_error · 248.017 · 129671 · 8813 · Sin entrega

41abfc5ed8fd456788d596206dffb972 · completed · 71.726 · 38667 · 1767 · cc3174b7038eea7aa3acdc9bea20d7974136a894178be5a5476100e00573ca13

Coinciden retícula rígida (geometry.ts 3–29), desplazamiento global y falta de pruebas de irregularidad y 3840. Se descartan supuestas ausencias de Building.tsx, filtros individuales (MapPanel.tsx 48), vista previa (Export.tsx 220), exclusividad (park.sql 8) y carrera (hosted-stack.mjs 131). La copia era parcial. Continuar con el catálogo oficial y SVG.

## Fase 1 en pausa · docs: record thermal stop and official reference · base f34638f

ca8329b554d54f4bb0fa0db38e5d38aa · infrastructure_error (telemetry) · 186,756 s · tokens parciales 14 459 / 6 232 de 2 de 3 peticiones · sin patch. Encargo de catálogo, fondo y pruebas (src/map/park.ts, src/map/Landscape.tsx, tests/park.test.ts). Pico registrado 93 °C, umbral de parada. Ambas limpiezas verificadas, cero residentes. Sin entrega aceptada ni pruebas v2 ejecutadas. No modificar límites. Referencia original guardada fuera del frontend.

Al reanudar tras resolver la incidencia térmica, comprobar local_status y dividir en encargos pequeños. Empezar por park.ts aislado. Usar Site con id 101–117 reservado para evitar colisión con 1–25, label L1–L17, x,y,w,h según PNG de 900 × 630 unidades de dibujo, area en ha, size y zone. Exportar sites, totalArea, counts. Landscape recibe roads y geography. Verificar de forma independiente antes de integrar. Hay un borrador local de integración fuera de Git en Green-Valley-Fase-0/integracion-fase1-f34638f.patch. Requiere revisión y sustituir el trazado provisional antes de validar rutas. No desplegar.

## Fase 1 · feat: render the official seventeen plots · base b92d687

3dcd5952e2054c498b0447d4429fd6d6 · permission_error · 145,34 s · 23882 / 5699 · catálogo descartado, integrado directamente por Codex. Fondo aceptado tras corregir río, pueblo y vías. Primer test cancelado por falta de avance, reintento corregido (Village edge). Tres pruebas generadas y una adicional, 14 Vitest aprobadas y 2 Playwright. Siguiente paso, reglas. Trazado provisional hasta fase 3.

70af50188d8647c9b345139493e54fea · completed · 66.137 · 10704 · 2138 · cebeb3fd8986a04b6010ea765ad9b3d9abd1ac2510e9894960db3d920b88c7c5 · src/map/Landscape.tsx

677b6824dbe8414787d58d82386216fc · cancelled · 377.109 · 15064 / 15597 parciales (3/4) · Sin entrega · tests/park.test.ts

ecce0bd88ade432f8406a9b309505237 · completed · 47.211 · 10109 · 1354 · 0ee724ea54294660868cf248c6511cc29221e4bde4f59d21bc4cf58b92a422ab · tests/park.test.ts

## Fase 2 · feat: flag siting exceptions and collect reasons · base d0eb5c3

Descartados ambos diffs por motivos y predicados erróneos. Codex reescribió reglas y dos pruebas, 16 Vitest aprobadas. RPC pendiente de fase 5. Sigue el grafo.

d19a4eb33b054d55bac7cffdbc5ec80f · completed · 42.095 · 9789 · 1108 · 9ccf2b54db689283b7cf2b053d0fb25674e85b973c3c80ba0cb3dca17b12ceb6 · src/map/siting.ts

ad61da8b8cd14aa1b9dc49d800b357ca · completed · 111.255 · 24882 · 4367 · 5de40286d27f9bd2b017f28d1a6147d4d88fccce5336d223e23f81adc6e59207 · tests/siting.test.ts

## Fase 3 · feat: route networks between plot edges via service corridors · base 36919b4

Dijkstra adaptado tras corregir adyacencias, predecesores y desplazamientos. Nueve pruebas delegadas, tres expectativas corregidas. 27 Vitest aprobadas, incluidas las 272 direcciones entre pares de parcelas. Sigue la visualización y exportación.

561eb70b8c904714a8d1bbf84ba2b661 · completed · 262.467 · 70877 · 10824 · 6792d445af9af1218eb9c803a3b2ace8ea81182a5b0870a50c2b9a2f8a3d9cdc · src/map/corridors.ts

155e86042f45417581b0b2c7aa19a057 · completed · 85.483 · 17309 · 3295 · adf5eb7c9616dae8ccce271abc51fc7cf1d2a7fecff8cb239dbe2f014a4567b7 · tests/corridors.test.ts

## Fase 4 · feat: focus companies and export filtered planning maps · base c917e13

Leyenda revisada y test delegado corregido para leer ancho PNG desde IHDR. Pasan 27 Vitest y 3 Playwright. Vista móvil 390 px sin desbordamiento. A4 en L2 ilustra una excepción solo en la muestra. Sigue migración aislada.

fd1178f8735e47dbb5205ce8743dd90e · completed · 28.929 · 9289 · 479 · 5d3dc0a3eed4e5ebc4de3eabefeda6d17a879a0ea58e64157e9e866ecc30756e · src/map/SitingKey.tsx

70a8cfb4bf954593bfa2641ae17a8ee8 · completed · 41.038 · 9625 · 1070 · 906dd9b42824ab475282ffe5a4ff042a6b00f9cca31b6efea25647afa5f1d972 · tests/browser/export.spec.ts

## Fase 5 · feat: stage reversible park assignments with private justifications · base fc2e4c7

Solo Codex. PGlite 6/6, incluida reversión de rutas térmicas, y carrera real de dos conexiones PostgreSQL 17.12 en socket privado con bloqueo y SQLSTATE 23505. Sin tocar producción. Falta CI de Supabase con Docker.

## Fase 6 · test: verify interactive filters and improve crowded route selection · base e3850f6

Prueba delegada adaptada (select y etiquetas SVG). Añadidos selector de tramos y prueba de tableta, teclado, zoom, avisos y exportaciones filtradas. pnpm check 28/28 y Playwright 5/5. PNG y SVG abiertos en Chromium. Siguiente paso preparar la entrega, sin publicación.

e0fec4674797465186df78fc759f1029 · completed · 51.394 · 21030 · 1515 · 0754617abeeab10fab2080e5312bd5b7b83f3a7999b3804b97c31bce54dbde42 · tests/browser/layout.spec.ts

## Fase 7 · docs: prepare 2.0.0-rc.1 activation and rollback · base bb7029f

Documentación delegada revisada. Corregidos motivos ambientales, cálculo de intersecciones y descripción del grafo. Referencia anterior f34638f y b92d687. Fases 1 a 6 en d0eb5c3, 36919b4, c917e13, fc2e4c7, e3850f6 y bb7029f. Siguiente paso, integración Supabase local con Docker y validación del propietario. No se publicó ni se etiquetó. En total 16 encargos, 12 completados, 2 errores de permisos, una interrupción de telemetría y una cancelación. 1844,91 s. Tokens completos en 14 trabajos, 394987 de entrada y 44329 de salida, más dos mediciones parciales. Los 15 tests delegados incluyen uno descartado y sustituido. Los otros 14 se ejecutaron con correcciones y pasaron dentro de las suites locales.

114b75abd32546fdb7991a576009cc53 · completed · 36.284 · 9337 · 719 · abbbdc9b43318a7a5d228d38aef869813a9bb351fe06c070e8416f1fa4c1088b · docs/SITING_RULES.md

de7b20e1d50d488d9c1ead5d7beaedf7 · completed · 43.669 · 9816 · 1181 · 6e352a3a4b0461ab25ca77f5e27bee3a8894877bc7a79bcbd867aae2254884bb · docs/INFRASTRUCTURE_ROUTING.md

## Importador global

Qwen Code generó tres pruebas de CSV (fixture ajustada en revisión) y el exportador de resultados. Dos entregas revisadas e integradas, 43,514 y 31,437 segundos. Tokens de entrada y salida 9382/701 y 9019/541. Integridad y limpieza verificadas. Las tres pruebas se ejecutaron y aprobaron en el Mac.

## Publicación 2.1.0

Qwen Code preparó la comprobación de solo lectura (32,056 s, 15 170 tokens de entrada y 581 de salida). Se verificaron integridad y limpieza y se corrigieron el nombre y la cantidad de filas del ejemplo. Sin pruebas generadas por el NAS en esta delegación.

## 2.2.0

Qwen Code preparó el informe CSV de estudiantes y cuatro pruebas. Una delegación de 58,516 s, 23 379 tokens de entrada y 1 816 de salida. Se verificaron el parche y la limpieza. El archivo de lectura csv.ts cambió durante la tarea al mover Student al módulo compartido. Se comprobó el tipo contra la base y se reutilizó su exportación. Se corrigieron la ruta de importación y las comprobaciones del escape de fórmulas. Las cuatro pruebas se ejecutaron y aprobaron localmente.
