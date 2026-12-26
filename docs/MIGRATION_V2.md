# Transición coordinada al parque oficial

Estado local en feature/v2-industrial-park-map. La base funcional es v0.8.1 y el traspaso es 44c1ad0. Esta guía describe operaciones futuras. No se ha modificado la base real.

## Antes de autorizar

- Probar la migración 20261222000100_official_layout.sql y el retorno en un entorno desechable. Ejecutar pnpm check, pnpm e2e y el flujo de integración local de Auth con Mailpit. Revisar la entrega de Pages y la autorización para compartir el PNG en el historial público.
- El propietario debe autorizar por separado la operación de producción, la transición de asignaciones y la publicación. Acordar mantenimiento sin escrituras, avisar a los equipos y comprobar que existe una copia recuperable y el artefacto anterior. No reinicializar Supabase.
- Revisar en privado las empresas con plot_id no nulo, las rutas con nodos, sus versiones y los acuerdos confirmados. Si hay ocupación activa, acordar cómo y cuándo los equipos volverán a elegir. No inferir correspondencias entre mapas.

## Activación futura

Aplicar la sexta migración por el canal del propietario. El ajuste official_layout comienza en false. Las políticas de lectura siguen exponiendo 25 parcelas y claim_plot solo acepta claves antiguas. La aplicación v2 no debe desplegarse sobre ese estado. Conservar los permisos y las funciones de autenticación.

Durante la ventana autorizada, con el servicio de escritura en pausa, el propietario ejecutaría en una transacción la llamada siguiente.

```sql
select private.switch_layout(true);
```

La función bloquea las tablas afectadas y conserva ubicaciones y nodos de recorrido. La primera activación deja las diez empresas sin asignar. Si se vuelve a activar después de una reversión, recupera el último estado de esa versión. No borra acuerdos. Los trazados activos vuelven a revisión. Las justificaciones se guardan en private.location_log, con RLS y sin lectura desde el navegador. La base mantiene la exclusividad mediante companies.plot_id único. Los administradores de empresa siguen limitados a la suya y el administrador del parque puede asignar o liberar.

Comprobar con rol de navegador que aparecen solo 101 a 117, que los acuerdos permanecen y que los registros privados son inaccesibles. El propietario coordinará el cambio de cliente con Pages. Invalidar clientes antiguos mediante recarga y verificar lectura, sincronización entre sesiones, permisos y exportaciones antes de reabrir. No introducir datos ficticios en el parque compartido.

## Recuperación

Antes de activar, mantener el cliente v0.8.1 y la migración inactiva. Si la transacción falla, revertirla. Tras una activación confirmada, congelar las escrituras de nuevo, verificar que official_layout es true y, con aprobación, ejecutar como propietario lo siguiente.

```sql
select private.switch_layout(false);
```

Restaurar el artefacto anterior de Pages, comprobar las 25 parcelas y comparar las asignaciones con el inventario previo. Las categorías térmicas se muestran de nuevo como calor genérico y se conserva la variante para el retorno. Los acuerdos no se revierten. Las aprobaciones de infraestructura requieren revisión deliberada, incluso tras volver atrás. El historial y el esquema aditivo permanecen en la base. No recurrir a un reset ni a un force-push.
