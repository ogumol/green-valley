# Decisiones v2

El plano oficial sustituye las dimensiones uniformes. El área es un dato y la distancia es esquemática. Las claves nuevas se mantienen separadas de las antiguas. La activación es explícita, con RLS por versión, motivos privados y conservación de asignaciones y nodos históricos. Un cambio de trazado requiere nueva revisión de infraestructura. Se conservan acuerdos y unidades. El NAS interviene únicamente durante el desarrollo. Véanse MAPA.md y MIGRATION_V2.md.

---

## Archivo histórico de v0.8.1

# Decisiones vigentes

- **Publicación.** Vite usa /green-valley/ y HashRouter para soportar recargas en Pages. El flujo pages.yml publica main cuando pasan check e integración. Los cambios de SQL y funciones requieren despliegue separado.
- **Autorización.** El parque es público para lectura. Supabase Auth identifica al usuario y private.members determina sus permisos activos. Las funciones SQL controlan empresa y rol. Las tablas privadas tienen RLS y acceso restringido. La función students autentica internamente el bearer con Auth y exige park_admin, aunque el gateway tenga verify_jwt desactivado. No retirar esas comprobaciones.
- **Acceso.** La preinscripción limita altas. El CSV permite company_admin y company_member. Un dominio válido por sí solo no concede acceso. Los enlaces se canjean explícitamente tras retirar el hash de la dirección. El alta inicial ya se hizo por invitación del panel de Supabase con autorización previa en private.pending_enrollment.
- **Colaboración.** La base impone ocupación única, versiones y disponibilidad transaccional. Realtime anuncia revisiones públicas y el cliente vuelve a consultar al recuperar foco y cada 30 segundos. Cambiar una ubicación invalida aprobaciones de las rutas afectadas.
- **Representación.** Una escena SVG compartida alimenta mapa y exportaciones, con rasterización para PNG. Los identificadores de empresa son independientes de las parcelas. Acuerdos e infraestructura tienen ciclos de aprobación distintos.
- **Análisis.** Separar unidades, recursos, compromisos y entregas observadas. Excluir entregas internas del total del parque. Evitar completar mediciones desconocidas mediante estimaciones implícitas.

Más detalle en [arquitectura](adr/001-architecture.md) y [base de datos](database.md).

## Altas globales

Solo cuentas nuevas mediante función independiente y disparador de Auth con metadatos de aplicación. Se evitan promociones implícitas y se conserva la asignación empresarial. [Controles y reversión](GLOBAL_ADMINS.md).

## Autorización de altas en 2.1.0

Auth escribe los metadatos de aplicación después de insertar la cuenta. El disparador diferido vuelve a leerlos al cierre de esa misma transacción. Solo se instala para inserciones. Una actualización posterior de una cuenta existente no dispara el alta.

## 2.2.0

El formulario utiliza el mismo endpoint y validador que el CSV. La opción individual exige una única fila con nombre y bloquea sobrescrituras incluso en altas simultáneas. Se reutiliza admin_import_check en modo de lectura para distinguir cuentas de Auth sin membresía. Sin cambios en RLS ni migraciones.
