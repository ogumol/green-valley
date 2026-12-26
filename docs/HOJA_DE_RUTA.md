# Pendiente tras la preparación local de v2

1. Ejecutar integración aislada con Docker y Mailpit y revisar resultados de CI. Repetir pruebas con usuarios sintéticos en dispositivos físicos y una red densa.
2. Confirmar autorización de difusión de la referencia y acordar ventana de transición y comunicación a equipos.
3. Tras aprobación explícita, seguir MIGRATION_V2.md. Publicar y etiquetar únicamente después de la validación correspondiente.

---

## Archivo histórico de v0.8.1

# Hoja de ruta

## Primer paso en el Mac mini

1. Reproducir la base con [TRASPASO.md](TRASPASO.md). Registrar SHA y resultado de pruebas. Confirmar el acceso de nas_ai al mismo código.
2. Abrir la muestra en escritorio y móvil. Capturar el estado actual del mapa y de las exportaciones global e individual de ITERUM como línea base de comparación. Usar solo datos ficticios.
3. Auditar [MAPA.md](MAPA.md) junto a Qwen en modo lectura. Clasificar cada requisito como cubierto, parcial, ausente o sin prueba. Solicitar al propietario la referencia del rediseño y sus diferencias respecto al tablero actual antes de decidir un nuevo diseño.
4. Entregar el diagnóstico y acordar alcance. La primera tarea termina aquí. Este traspaso no autoriza cambios funcionales.

## Trabajo posterior por priorizar

- Probar rutas coincidentes, desvíos, cambios de ubicación, posibles ramificaciones, impulsión y retorno, distancias, flechas y legibilidad. Comprobar recortes y capas en PNG y SVG con distintas escalas.
- Validar el ciclo completo con empresas distintas y cuentas autorizadas. Revisar permisos, bajas, correos institucionales y concurrencia. Controlar el riesgo de duplicar un recurso entre ofertas.
- Revisar avisos de seguridad de las funciones SQL privilegiadas y políticas de tablas privadas al modificar permisos. Mantener pruebas negativas y auditar datos antes de abrir el curso.
- Valorar PDF, diagramas Sankey e indicadores de circularidad cuando haya datos adecuados. Documentar fórmulas, unidades, límites y supuestos. Reservar la versión 1.0 hasta validar los flujos pendientes.
