# App para entrenador personal

PWA (front en Cloudflare) con Supabase (Postgres, Auth, Storage). El alcance está en [CLAUDE.md](CLAUDE.md).

Hecho: base de datos y permisos, login con código, consentimientos, "Hoy" con temporizador y explicación de cada ejercicio, "Hábitos", "Progreso" con fotos, "Mi ficha" y panel del entrenador. Falta publicarlo. Comidas y recordatorios son la fase 2.

Las rutinas, hábitos y explicaciones iniciales están en `supabase/contenido-inicial.sql` (borradores; en la nube se corre una vez, después de crear al entrenador). `seed.sql` y `seed-asignaciones.sql` son solo datos de prueba.

## Base local

Hace falta Node y Docker.

```sh
npm install
npm run db:start   # levanta Supabase y carga migraciones y datos de prueba
npm run db:test    # pruebas de permisos
npm run db:reset   # vuelve a los datos de prueba
```

- Studio: http://127.0.0.1:55323
- Emails de prueba (códigos de ingreso): http://127.0.0.1:55324
- Cuentas de prueba, en `supabase/seed.sql`: entrenador, ana, bruno, cami y dani `@example.com`.

## La app

Con la base levantada, copiar `.env.example` a `.env.local` y completarlo con los valores de `npx supabase status`. Después:

```sh
npm run dev        # http://localhost:5173
npm run build      # chequea tipos y compila a dist/
npm run db:types   # regenera los tipos después de cambiar el esquema
```

El nombre ("Entrenamiento"), el ícono y el texto del consentimiento son provisorios.

## Conexión con Claude (MCP)

La función `supabase/functions/mcp` es un servidor MCP: Claude lee los entrenos y carga rutinas como borrador. Se agrega en claude.ai como conector personalizado con la dirección `https://<proyecto>.supabase.co/functions/v1/mcp/<MCP_TOKEN>`. El token es el secreto y va solo en los secretos de la función, nunca en el repositorio:

```
npx supabase secrets set MCP_TOKEN=<token largo al azar> MCP_USER_ID=<id del perfil>
npx supabase functions deploy mcp --use-api --no-verify-jwt
```

Para cambiar el token, se vuelve a correr `secrets set` y se actualiza la dirección del conector.

## Reglas que aplica la base

- Se entra solo con invitación, con un código que llega por email.
- Sin consentimiento no se guardan datos de salud; si es menor, además hace falta la autorización de los padres, que registra el entrenador.
- Con una lesión o enfermedad declarada no se puede registrar un entreno hasta que el entrenador marque el visto bueno médico.
- Si el alumno revoca el consentimiento, el entrenador deja de ver sus datos.

## Pendiente antes de usarlo con alumnos

- **SMTP propio** en Supabase. El envío incluido es solo para pruebas.
- **Configurar el proyecto en la nube** igual que `supabase/config.jsonc`: confirmación de email activada y las plantillas de `supabase/templates/`.
- **Alta del entrenador y rutinas iniciales en la nube.** `seed.sql` es solo para local: no correrlo en producción.
- **Publicar la función de baja:** `npx supabase functions deploy delete-student`. Borrar un alumno desde Supabase Studio no elimina sus fotos; hacerlo desde el panel.
- **Texto de los consentimientos.** Los datos de prueba usan `borrador-1`.
