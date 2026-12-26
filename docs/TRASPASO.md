# Retomar el candidato v2

Partir del HEAD local de feature/v2-industrial-park-map. Revisar git status y docs/DELEGACIONES.md antes de continuar. La auditoría y las fases 1 a 7 de preparación local están registradas. El mapa y las pruebas ya están integrados. No volver a aplicar el parche provisional de Fase 1. Siguiente paso pendiente, ejecutar la integración de Auth, REST, Realtime y Mailpit en un entorno desechable con Docker según .github/workflows/auth-integration.yml. No usar credenciales reales. Revisar docs/MIGRATION_V2.md. Cualquier activación, publicación o traslado de datos reales requiere autorización explícita.

---

## Archivo histórico de v0.8.1

# Continuar Green Valley en el Mac mini M4

Green Valley es un parque académico de simbiosis industrial. Equipos universitarios representan empresas, negocian recursos y documentan infraestructuras conceptuales. La interfaz es inglesa. El código y estas instrucciones viajan por GitHub. El estado compartido vive en Supabase.

## Instrucción para una nueva conversación de Codex

> Abre el repositorio ogumol/green-valley. Lee AGENTS.md y docs/TRASPASO.md. Comprueba el estado local, la rama remota y la ejecución en modo de ejemplo. Descubre nas_ai y comprueba qué checkout ve Qwen Code. Empieza por el diagnóstico del mapa descrito en docs/HOJA_DE_RUTA.md, sin modificar código hasta confirmar la referencia visual y el alcance. Devuelve una matriz de requisitos, evidencia y carencias.

## Arranque limpio

En Terminal, con Git y Node 24 para Apple Silicon instalados, desde la carpeta que contendrá el proyecto, ejecuta una sola vez:

```sh
git clone https://github.com/ogumol/green-valley.git GreenValley
cd GreenValley
git status -sb
git log -1 --oneline
node -v
npm install --global pnpm@11.25.0
pnpm install --frozen-lockfile
pnpm check
pnpm exec playwright install chromium
pnpm e2e
pnpm dev
```

Si ya existe el checkout, entra en él, revisa cambios y usa `git fetch origin`. Con main limpia, actualiza mediante `git pull --ff-only origin main`. Conserva cualquier divergencia antes de integrar. No copies node_modules ni dist del Mac anterior. La carpeta de origen era Documents/GreenValley. El destino puede ser distinto.

Abre la URL de Vite con la ruta /green-valley/ (normalmente http://localhost:5173/green-valley/). Comprueba la vista de ejemplo y la ficha de ITERUM. Playwright usa la compilación dist y el puerto 4173 en 127.0.0.1. Si se usa Chrome local instalado, la alternativa es `LOCAL_CHROME=1 pnpm e2e`.

## Configuración y servicios

- Sin variables Vite, el cliente abre la muestra de solo lectura. Para un entorno de desarrollo conectado, copia .env.example a .env.local y completa juntas VITE_SUPABASE_URL y VITE_SUPABASE_PUBLISHABLE_KEY desde el proyecto correspondiente. Reinicia Vite. Cualquier valor VITE_ termina en el navegador. GitHub Actions ya obtiene ambas variables del repositorio. Nunca guardes claves administrativas en Vite.
- React 19, React Router 7, TypeScript estricto, Vite 8, Supabase JS 2, Papa Parse y Lucide. ESLint, Vitest, PGlite, Testing Library y Playwright cubren calidad y pruebas. package.json y pnpm-lock.yaml fijan las dependencias.
- GitHub Pages sirve [el parque](https://ogumol.github.io/green-valley/) y [la muestra](https://ogumol.github.io/green-valley/?sample=1). Git permite clonar públicamente. Para publicar se requiere acceso de escritura a ogumol/green-valley. Comprueba la cuenta con gh auth status si usas GitHub CLI.
- Supabase, organización Green Valley, región París. Proyecto mbwltpnhtglumsvplyrh. PostgreSQL, Auth, Realtime y función students. Las cinco migraciones de la base v0.8.1 ya están aplicadas. No reinicialices producción al cambiar de Mac. Las credenciales de servidor las administra Supabase. STUDENT_DOMAINS es opcional en la función y por defecto admite uab.cat. Revisa también src/data/csv.ts si cambia.
- Resend transmite por smtp.resend.com, puerto 465, desde acceso@mail.ogumol.com. Spaceship gestiona los DNS de ogumol.com. El subdominio mail está verificado. La clave operativa reside en Supabase. La de prueba se revocó. No se requiere reconfigurar DNS ni SMTP al clonar.
- Auth tiene registro público cerrado, confirmación por correo y enlaces de 15 minutos. Site URL y redirección de Pages deben conservar la barra final. Confirmación, Magic Link e invitación utilizan el fragmento `#verify?token_hash={{ .TokenHash }}`. Para restaurar otro entorno, revisa [operaciones](operations.md) y aplica también ese formato a Invite user. No repitas el alta inicial en el parque existente.
- Prueba completa aislada en .github/workflows/auth-integration.yml con Docker, Supabase CLI 2.75.0 y Mailpit. Reproduce los pasos del flujo desde la raíz en un entorno desechable y ejecuta node tests/hosted-stack.mjs. El script modifica y revoca usuarios ficticios del stack local. Docker y CLI son opcionales para la muestra y pnpm check.

## Delegación y verificación

El propietario indica que el Mac mini tiene nas_ai configurado para Qwen Code mediante el NAS. Su conexión, rutas montadas y herramientas quedan por probar allí. No forman parte del frontend. Descubre el servidor en Codex, comprueba acceso de lectura y pide a Qwen el nombre de rama, SHA y estado de su checkout. Compara con Git local. Si difieren, detén la delegación hasta identificar el árbol correcto. No supongas que ambas máquinas comparten rutas absolutas.

Primer encargo sugerido para Qwen: revisar en modo lectura src/map, src/features/Export.tsx y tests frente a docs/MAPA.md. Devolver hallazgos con archivo y línea, pruebas que faltan y dudas de diseño. Para cambios posteriores, separar ramas y archivos, revisar el diff y repetir las pruebas antes de integrar. Si el MCP falla, registrar el problema y continuar el diagnóstico localmente.

Consulta [estado](ESTADO.md), [decisiones](DECISIONES.md), [siguiente tarea](HOJA_DE_RUTA.md) y [mapa](MAPA.md).
