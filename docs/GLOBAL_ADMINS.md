# Importación de administradores globales

## Operación

En Administration → Global administrators, selecciona un CSV UTF-8 separado por comas con las columnas email, display_name y role. Usa el [ejemplo ficticio](../examples/global-admins.csv). Se permiten de 1 a 50 filas y hasta 100 KB en el selector. El único rol válido es park_admin. El correo se normaliza a minúsculas. Un error de formato o duplicado bloquea el lote completo.

Verifica personalmente cada dirección antes de confirmar. La previsualización consulta Auth sin escribir. Al confirmar se vuelven a comprobar las altas nuevas. Se omiten incluso cuentas inactivas o sin membresía. Cada alta es independiente. Ante un fallo, comprueba el directorio y repite la vista previa. Descarga el informe y consérvalo en privado. Nunca subas listas reales al repositorio.

No se envían invitaciones. Cada persona debe solicitar su propio enlace de acceso y verificar el correo. Para separar una cuenta personal global de una institucional de empresa, comprueba primero el acceso global personal en otra sesión. Si la institucional ya pertenece a C2 como company_admin, se mantiene. Si tiene otro rol, requiere una operación supervisada y autorizada aparte. Conserva siempre al menos un administrador global operativo.

## Controles

La función global-admins valida el token mediante getUser y comprueba my_membership. La RPC admin_import_check exige un administrador activo y registra los intentos de confirmación con sus cantidades. La credencial privilegiada solo se utiliza en el servidor para createUser con email_confirm desactivado. Se reutiliza allow_enrollment. El disparador de inserción comprueba los metadatos de aplicación reservados al servidor, vuelve a validar al operador y guarda la membresía sin empresa y el evento de auditoría en la transacción de Auth. No usa metadatos editables por el usuario. La función comprueba el directorio antes de comunicar el éxito. No se modifican las políticas RLS ni las asignaciones existentes.

## Validación y publicación

1. Ejecuta pnpm check y pnpm e2e. Antes de publicar exige también el flujo aislado auth-integration.yml llamado por pages.yml en la rama autorizada. Prueba Auth, correo local, importación repetida y compatibilidad con students. El ensayo local con PGlite y clientes simulados no cubre la entrega real de GoTrue.
2. Tras autorización y respaldo, aplica 20261227000100_global_admin_import.sql, despliega global-admins con su módulo compartido y publica el frontend en ese orden.
3. Comprueba los permisos con una vista previa. No crees cuentas de prueba en producción.

Para revertir, restaura el frontend anterior y retira global-admins. En una migración compensatoria autorizada ejecuta en orden las sentencias siguientes. Conserva las cuentas y la auditoría. Revisa por separado cualquier revocación necesaria.

```sql
begin;
drop trigger if exists global_admin_enrollment on auth.users;
drop function if exists private.on_admin_enrollment();
drop function if exists public.admin_import_check(text[],boolean);
commit;
```

## Verificación posdespliegue (solo lectura)

1. Carga el [CSV ficticio](../examples/global-admins.csv) y comprueba que la dirección aparece como New.
2. Descarga el informe y cancela el cuadro de confirmación de alta.
3. Revisa el directorio y la auditoría. No debe haber cuentas nuevas ni eventos de importación.
