# Green Valley 2.2.0

Administration → Student management ofrece alta individual e importación CSV, seguidas de Global administrators y Membership directory. [Guía de gestión de estudiantes](STUDENT_MANAGEMENT.md).

La [integración aislada](https://github.com/ogumol/green-valley/actions/runs/51993980825) verificó ambos roles, concurrencia, auditoría, correo capturado y compatibilidad con los importadores. Pasaron 56 pruebas Vitest y 5 Playwright. La función students v4 se desplegó con el validador compartido. Se comprobó el contenido remoto de ambos archivos, la denegación de acceso anónimo y la consulta de cuentas en modo de lectura. Sin migraciones, cambios de RLS ni altas de prueba en producción.

Consultar [Actions](https://github.com/ogumol/green-valley/actions/workflows/pages.yml) para la publicación de main y la etiqueta v2.2.0.

## Historial de 2.1.0


El importador de administradores globales aparece en Administration → Global administrators. [Uso, comprobaciones y recuperación](GLOBAL_ADMINS.md). La [integración aislada](https://github.com/ogumol/green-valley/actions/runs/51991271605) aprobó las pruebas de Auth, correo capturado y compatibilidad con el importador de estudiantes. Validación local de la funcionalidad con 41 pruebas Vitest y 5 Playwright.

Se aplicó global_admin_import (registro remoto 20261226184315, archivo local 20261227000100) y se activó global-admins v1. No repetir la migración por la diferencia de marcas de tiempo. La vista previa SQL distinguió una dirección ficticia de la cuenta existente. El endpoint rechazó solicitudes anónimas. Las huellas de las 22 tablas coincidieron tras la migración. No se importaron personas.

La publicación de [Green Valley](https://ogumol.github.io/green-valley/) se gestiona desde main mediante [Actions](https://github.com/ogumol/green-valley/actions/workflows/pages.yml). Antes de continuar, consultar la ejecución del commit de la etiqueta v2.1.0.

## Archivo histórico del candidato 2.0.0

El candidato 2.0.0-rc.1 está en feature/v2-industrial-park-map. Producción permanece en v0.8.1. No hubo push, etiqueta, migración remota ni correo. Se desconoce la ocupación real. La compilación local, lint y TypeScript pasan. Vite avisa sobre directivas use client de React Router. Pasan 28 pruebas Vitest (6 PostgreSQL PGlite) y 5 escenarios Playwright Chromium. Se revisaron capturas de escritorio, tableta y móvil y descargas PNG y SVG. La lectura de textos pequeños en móvil requiere zoom.

En PostgreSQL 17.12 temporal, dos sesiones autenticadas compitieron por L10. Se comprobó el bloqueo con pg_blocking_pids, la violación 23505 y un único ganador. El servidor de prueba se detuvo. Faltan el stack completo de Supabase con Docker, CI y aceptación por equipos reales. Consulta [activación](MIGRATION_V2.md).

---

## Archivo histórico de v0.8.1

# Estado del proyecto al traspaso

Base funcional [v0.8.1](https://github.com/ogumol/green-valley/tree/v0.8.1), commit 250c9c2. Antes de documentar, main coincidía con origin/main, sin cambios pendientes ni stash. Las ramas de trabajo anteriores están integradas. Esta entrega solo actualiza documentación.

## Qué funciona y cómo se verificó

- El parque publicado cargó diez empresas. El diseño inicial ofrece 25 parcelas libres. La muestra contiene ubicaciones y propuestas ficticias independientes. No asumir que la ocupación actual sigue igual.
- El primer administrador ya está activo. Se verificaron entrega al servidor UAB, confirmación de dirección, inicio de sesión y rol park_admin. El correo personal queda fuera del repositorio. No hay constancia de una importación masiva real.
- Hay directorio de empresas, equipos, historial, catálogo, asignación de parcelas, publicaciones, comentarios, moderación, acuerdos bilaterales versionados, reservas, redes con capacidad y balances por recurso y unidad. El mapa SVG admite capas, navegación y exportaciones PNG/SVG globales e individuales.
- [CI de la versión](https://github.com/ogumol/green-valley/actions/runs/46876673016) superó compilación, lint, diez pruebas de componentes, dominio y base de datos en conjunto, dos escenarios Playwright y la integración aislada. Esta última comprobó correo capturado, caducidad, reutilización rechazada, sesiones, dos empresas compitiendo por una parcela, aprobaciones, Realtime, importación repetida y revocación. En producción el importador rechazó la petición anónima con HTTP 401.

## Incidencias y límites

- Resueltos los fallos de v0.8.0 por seleccionar una parcela antes de cargar el mapa completo. También se corrigieron el primer acceso con registro cerrado y la sincronización al iniciarse la replicación. Las notificaciones antiguas de GitHub corresponden a ejecuciones anteriores.
- El trazado supone corredores libres y reparte rutas en siete desplazamientos. Puede haber solapes al compartir corredor. Falta validar redes densas y ramificadas. La longitud se calcula sobre puntos dibujados, incluido el desplazamiento visual. Verificar su independencia del orden de las rutas.
- La disponibilidad se protege por publicación. Publicar dos veces el mismo flujo físico puede duplicar la oferta. Los datos incompletos generan balances desconocidos. Las redes son propuestas académicas.
- Pendientes una sesión piloto con varios equipos reales y la revisión de exportaciones complejas. Las pruebas sintéticas no cubren todos los casos visuales. Revisar cuotas de correo y políticas de privacidad antes de incorporar la clase. En la configuración inicial se observaron 30 correos/hora en Supabase y 100/día en Resend. No se contrataron planes de pago.
