# Plano oficial de Green Valley v2

La [referencia de la profesora](assets/official-industrial-park-reference.png) sustituye la cuadrícula de 25 parcelas, su escala y la antigua leyenda. El PNG se conserva en documentación y no se incluye en dist. Antes de hacer público el repositorio actualizado, verificar permiso de redistribución de la imagen.

El catálogo `src/map/park.ts` usa las hectáreas rotuladas y calcula la superficie y las tallas. Las coordenadas SVG de 900 × 630 solo representan el plano. L1 a L17 corresponden a claves nuevas de 101 a 117. No hay conversión automática desde las antiguas.

La leyenda distingue camión discontinuo marrón, calor superior a 90 °C rojo, calor de 30 a 40 °C naranja, agua limpia o regenerada azul, aguas residuales ocre, CO₂ gris y biogás verde. Permanecen la electricidad y el calor sin temperatura declarada. Las flechas muestran el sentido del transporte. Las líneas más gruesas representan infraestructura confirmada.

Consulta [ubicación](SITING_RULES.md), [rutas](INFRASTRUCTURE_ROUTING.md) y [transición](MIGRATION_V2.md). En la muestra, ITERUM ocupa L15 y A4 en L2 ilustra una excepción. El control de empresa permite consultar entradas, salidas y balances. En móvil se puede ampliar el plano y seleccionar una ruta por nombre.

## Especificación histórica de v0.8.1

Se conserva como antecedente. En caso de contradicción prevalece el plano oficial anterior.

## 7. Mapa interactivo del parque

Desarrolla un mapa bidimensional con vista cenital.

### Tablero

El mapa inicial será una cuadrícula de 5 × 5 parcelas, con un total de 25 espacios disponibles.

Cada parcela tendrá:

- Identificador espacial.
- Coordenadas de fila y columna.
- Estado de ocupación.
- Empresa asignada, si existe.
- Dimensiones físicas configurables.

Los identificadores espaciales deben ser independientes de los identificadores de empresa.

Por ejemplo, Plot (2,3) puede estar ocupado por la empresa C2.

La dimensión física de las parcelas será configurable por el administrador.

Si todavía no se conocen las dimensiones reales, indica claramente que las distancias son hipotéticas.

### Funcionalidades del mapa

Implementa:

- Zoom mediante rueda del ratón y gestos.
- Desplazamiento horizontal y vertical.
- Botón para centrar el mapa.
- Vista de pantalla completa.
- Selección de parcelas.
- Selección de empresas.
- Tooltip al situar el cursor sobre elementos.
- Panel lateral con información detallada.
- Indicadores de parcelas libres y ocupadas.
- Leyenda de colores.
- Control de capas.
- Etiquetas de empresas configurables.
- Vista general del parque.

Cada empresa estará representada mediante un edificio o icono industrial coherente con su actividad.

### Asignación de parcelas

Los miembros autorizados podrán seleccionar una parcela libre para su empresa.

No permitas:

- Dos empresas en la misma parcela.
- Que una empresa ocupe varias parcelas sin autorización.
- Que un usuario mueva empresas ajenas.
- Que dos usuarios ocupen simultáneamente la misma parcela por una condición de carrera.

Implementa restricciones reales en la base de datos, no únicamente validaciones en el frontend.

Si una empresa cambia de ubicación, identifica qué infraestructuras necesitan recalcularse.

No modifiques acuerdos ni elimines conexiones silenciosamente.

Las modificaciones del mapa deberán sincronizarse entre los usuarios conectados.

---

## 8. Infraestructuras industriales

Esta es una de las funcionalidades más importantes de la aplicación.

No quiero representar las relaciones entre empresas únicamente mediante flechas rectas. Quiero visualizar las infraestructuras físicas necesarias para materializar los intercambios.

Implementa los siguientes tipos iniciales:

| Infraestructura | Color |
|---|---|
| Reclaimed water pipeline | Azul |
| Wastewater pipeline | Marrón |
| Heat network | Rojo |
| Gas / biogas pipeline | Amarillo |
| Electrical network | Violeta |
| CO₂ pipeline | Gris |
| Solid material transport | Verde discontinuo |

La arquitectura debe permitir incorporar otros tipos posteriormente.

### Trazado de infraestructuras

Las tuberías deberán representarse mediante líneas ortogonales con segmentos horizontales y verticales, de forma similar a un plano técnico.

Deben poder:

- Conectar dos empresas.
- Incluir puntos intermedios.
- Cambiar de dirección.
- Circular por corredores de infraestructura.
- Evitar atravesar parcelas ocupadas por otras empresas.
- Compartir corredores con otras infraestructuras.
- Mostrar ramificaciones cuando corresponda.
- Mostrar la dirección del flujo.
- Ser seleccionadas individualmente.

Crea un sistema inicial de enrutamiento automático basado en la cuadrícula, utilizando A* u otro algoritmo adecuado.

Representa los corredores y puntos de conexión mediante una estructura de datos que permita calcular rutas válidas.

Permite que el usuario ajuste manualmente el trazado mediante puntos intermedios.

Distingue claramente entre:

1. El intercambio comercial o material entre empresas.
2. La infraestructura física que permite dicho intercambio.

Una infraestructura puede soportar varios intercambios compatibles, siempre que su capacidad sea suficiente.

No permitas que una misma tubería transporte recursos incompatibles sin una justificación técnica explícita.

Para las redes térmicas, contempla la representación de impulsión y retorno.

Para residuos sólidos, representa rutas de transporte terrestre, no tuberías.

El trazado será conceptual y no deberá presentarse como un diseño de ingeniería constructiva validado.

### Visualización

Cada infraestructura debe mostrar información como:

- Empresa de origen.
- Empresa de destino.
- Recurso transportado.
- Cantidad anual.
- Caudal, si se conoce.
- Unidad.
- Longitud estimada.
- Capacidad.
- Estado.
- Coste estimado, cuando exista.
- Observaciones técnicas.
- Requisitos legales.
- Dirección de transporte.

Implementa estados diferenciados:

- Proposed.
- Under negotiation.
- Confirmed.
- Cancelled.

Los intercambios confirmados deben distinguirse visualmente de los meramente propuestos.

No interpretes una conexión confirmada entre estudiantes como una infraestructura realmente construida o legalmente autorizada.

### Capas

Permite activar y desactivar individualmente:

- Empresas.
- Parcelas.
- Carreteras y corredores.
- Agua regenerada.
- Aguas residuales.
- Calor.
- Gas.
- Electricidad.
- CO₂.
- Transporte de materiales.
- Etiquetas.
- Conexiones propuestas.
- Conexiones confirmadas.

Los filtros deben afectar tanto a la visualización como, opcionalmente, a las exportaciones.

Cuando varias infraestructuras utilicen un mismo corredor, represéntalas de manera diferenciada para evitar que se oculten unas detrás de otras.

---

## 12. Exportación de mapas e imágenes

Esta funcionalidad es obligatoria y debe implementarse desde la primera versión funcional.

La aplicación debe permitir descargar representaciones gráficas del parque para incorporarlas a presentaciones, informes, documentos y artículos académicos.

### Exportación global

Permite exportar:

- El mapa completo del parque.
- Todas las empresas.
- Todas las infraestructuras.
- Únicamente las capas seleccionadas.
- Únicamente los intercambios confirmados.
- Intercambios confirmados y propuestos.
- El área visible o el mapa completo.

### Exportación individual

Desde la página de una empresa, permite exportar:

- Su ubicación y las empresas relacionadas.
- Únicamente sus conexiones.
- Únicamente sus inputs.
- Únicamente sus outputs.
- Inputs y outputs conjuntamente.
- El mapa completo con las conexiones de esa empresa resaltadas.
- Una vista centrada exclusivamente en sus relaciones.

Permite conservar las demás empresas como contexto visual opcional.

Por ejemplo, ITERUM debe poder exportar un mapa donde todas las empresas sean visibles, pero únicamente sus conexiones estén resaltadas.

También debe poder generar una imagen donde aparezcan exclusivamente ITERUM y las empresas con las que tiene intercambios.

### Formatos

Implementa:

- PNG de alta resolución.
- PNG con fondo transparente.
- PNG con fondo blanco.

Añade exportación SVG vectorial si puede implementarse correctamente a partir del modelo de datos del mapa.

PDF será una funcionalidad secundaria.

No simules un archivo SVG insertando una captura rasterizada dentro de él y llamándolo vectorial.

### Calidad de las exportaciones

Permite elegir resolución, incluyendo:

- 1920 píxeles de ancho.
- 3840 píxeles de ancho.
- Resolución personalizada razonable.

Utiliza renderizado de alta resolución mediante Konva o un mecanismo equivalente.

Las exportaciones deben:

- Excluir botones y controles de navegación.
- Evitar elementos cortados.
- Mantener textos legibles.
- Incluir una leyenda configurable.
- Incluir un título opcional.
- Incluir escala si las dimensiones físicas son conocidas.
- Identificar las cantidades y unidades, cuando se solicite.
- Diferenciar propuestas de acuerdos confirmados.
- Mantener colores coherentes con las capas del mapa.
- Evitar la inclusión de información personal.

Antes de descargar, muestra una vista previa de la imagen.

Utiliza nombres de archivo descriptivos:

- green-valley-full-map.png
- green-valley-confirmed-exchanges.png
- green-valley-water-network.png
- green-valley-ITERUM-all-connections.png
- green-valley-ITERUM-inputs.png
- green-valley-ITERUM-outputs.png

Las exportaciones deben generarse con datos actuales y respetar los permisos y filtros aplicados.

Los visitantes públicos deben poder descargar los mapas sin necesidad de iniciar sesión.

Comprueba que los logotipos o recursos gráficos externos no impidan la exportación del canvas debido a restricciones CORS.

---
