Use pnpm, TypeScript strict mode and numbered PostgreSQL migrations. Run pnpm check before merging. Changes to permissions require database regression tests. Never commit a real student roster or service credential. Demo data must be explicitly hypothetical.


## Candidato v2

Antes de trabajar en la rama del mapa, consulta docs/MIGRATION_V2.md y docs/DELEGACIONES.md. La migración inicia en modo anterior. Nunca actives ni publiques sin autorización expresa. Conserva los permisos de asignación, las pruebas de reversión y los datos sintéticos. No incluyas el PNG de referencia en el frontend.

## Continuidad en el Mac mini M4

- Lee docs/TRASPASO.md, docs/ESTADO.md, docs/DECISIONES.md y docs/HOJA_DE_RUTA.md. Para el mapa, consulta docs/MAPA.md antes de cambiar geometría o estilos. Mantén en inglés el texto de la aplicación.
- Revisa git status -sb y git fetch origin antes de trabajar. Conserva cambios locales y usa una rama por tarea. No sobrescribas trabajo ajeno. Actualiza el estado y las decisiones cuando cambien.
- Para delegar a Qwen Code, descubre las herramientas disponibles en el MCP nas_ai y lee sus parámetros reales. Confirma la ruta del NAS y la revisión de Git antes de encargar trabajo. Usa un checkout aislado, datos sintéticos, alcance explícito y un diff revisable. Codex integra y verifica en el Mac mini. No delegues acceso de producción, secretos, datos de estudiantes ni publicación.
- Ejecuta pnpm check antes de integrar y pnpm e2e después de compilar para cambios de interfaz. Verifica escritorio, móvil y exportaciones si cambia el mapa. No uses el parque compartido para pruebas de escritura. Un push a main puede publicar en Pages.

## Administradores globales

Mantén separados global-admins y students. El primero solo admite altas nuevas de park_admin. Nunca conviertas cuentas existentes por CSV. Conserva la validación del usuario en la función, la comprobación de permisos en PostgreSQL y el ensayo de correo capturado de tests/hosted-stack.mjs. Consulta docs/GLOBAL_ADMINS.md antes de desplegar.

## Student management

Conserva las dos vías de alta en el mismo controlador students y el validador compartido studentRows. El alta individual solo crea, nunca reemplaza. Mantén la edición confirmada del directorio y el importador global separado. Prueba concurrencia, auditoría y correo capturado en CI. Consulta docs/STUDENT_MANAGEMENT.md para despliegue y reversión.
