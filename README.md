# App para entrenador personal

PWA (front en Cloudflare) con Supabase (Postgres, Auth, Storage). El alcance está en [CLAUDE.md](CLAUDE.md).

Hecho: base de datos y permisos, login con código, consentimiento de datos de salud, pantalla "Hoy" y panel del entrenador (invitar, ver la semana, armar y asignar rutinas, autorización de padres y visto bueno médico). Faltan Mi ficha y Progreso con fotos.

## Base local

Hace falta Node y Docker.

```sh
npm install
npm run db:start   # levanta Supabase y carga migraciones y datos de prueba
npm run db:test    # pruebas de permisos
npm run db:reset   # vuelve a los datos de prueba
```

- Studio: http://127.0.0.1:54323
- Emails de prueba (códigos de ingreso): http://127.0.0.1:54324
- Cuentas de prueba, en `supabase/seed.sql`: entrenador, ana, bruno, cami y dani `@example.com`.

## La app

Con la base levantada, copiar `.env.example` a `.env.local` y completarlo con los valores de `npx supabase status`. Después:

```sh
npm run dev        # http://localhost:5173
npm run build      # chequea tipos y compila a dist/
npm run db:types   # regenera los tipos después de cambiar el esquema
```

El nombre ("Entrenamiento"), el ícono y el texto del consentimiento son provisorios.

## Reglas que aplica la base

- Se entra solo con invitación, con un código que llega por email.
- Sin consentimiento no se guardan datos de salud; si es menor, además hace falta la autorización de los padres, que registra el entrenador.
- Con una lesión o enfermedad declarada no se puede registrar un entreno hasta que el entrenador marque el visto bueno médico.
- Si el alumno revoca el consentimiento, el entrenador deja de ver sus datos.

## Pendiente antes de usarlo con alumnos

- **SMTP propio** en Supabase. El envío incluido es solo para pruebas.
- **Configurar el proyecto en la nube** igual que `supabase/config.jsonc`: confirmación de email activada y las plantillas de `supabase/templates/`.
- **Alta del entrenador y rutinas iniciales en la nube.** `seed.sql` es solo para local: no correrlo en producción.
- **Borrado de fotos:** la app tiene que borrar el archivo de Storage y después la fila de `photos`. La base no lo hace sola, tampoco al borrar un alumno.
- **Texto de los consentimientos.** Los datos de prueba usan `borrador-1`.
