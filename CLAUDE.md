Proyecto: app para entrenador personal
Qué es

Un amigo mío es personal trainer y quiere una app para sus alumnos. Hoy tiene 10. Hay un prototipo clickeable con datos inventados y le gustó. Todavía no hay código real. No hay nombre, logo ni fecha. El precio y el alcance no están cerrados por escrito.

Stack (propuesto)
PWA instalable (Android primero; debe servir también en iPhone). Sin Play Store al inicio.
Cloudflare para el front y Supabase (Postgres, Auth, Storage).
Login con email al inicio. Google queda para después.
Interfaz en español (voseo), pensada primero para celular.
Roles
Entrenador (admin): ve a sus alumnos y su avance, crea, edita y asigna rutinas.
Alumno: ve su rutina, marca series, registra datos y sensaciones.
Pantallas del prototipo
Hoy: selector de rutina; cada ejercicio muestra series x repeticiones en grande (ej. 3 x 5) y un botón por serie. Al final, cómo se sintió: Cansado / Bien / Con energía.
Progreso: foto inicial y actual lado a lado; peso, cintura y flexiones antes y ahora.
Mi ficha: peso, altura, talla y cintura (opcionales), objetivo, lesiones o enfermedades, hábitos, foto inicial y consentimiento.
Comidas: plan del día y recordatorios (agua, entrenar, dormir).
Panel del entrenador: lista de alumnos y detalle (rutina, entrenos de la semana, ánimo, peso).
Rutinas iniciales (borradores, el entrenador las revisa; todas de 3 series)
Calistenia inicial: flexiones (con rodillas si hace falta) 5, sentadillas 10, remo invertido 6, plancha 20 s.
Cuerpo completo: sentadilla con salto suave 8, flexiones inclinadas 8, zancadas por pierna 8, plancha lateral 20 s.
Bajo impacto (pensada para sobrepeso, mostrar siempre con este nombre): sentarse y pararse de una silla 8, flexiones contra la pared 8, puente de glúteos 10, marcha en el lugar 60 s.
Vóley: rotación externa con banda 12, salto y aterrizaje suave 5, zancada lateral 8, plancha con toque de hombro 10.
Más adelante: running y ciclismo; planes por deporte junto a un deportólogo.
Fases
Login y roles, ficha, rutinas, registro por serie, foto inicial y periódica, panel del entrenador.
Plan de comidas y recordatorios.
Comparación de fotos con IA, pagos, Google, relojes/Strava, Play Store.
Reglas
Son datos de salud: consentimiento explícito y RLS en todas las tablas. Cada alumno ve solo lo suyo; el entrenador, solo lo de sus alumnos.
Fotos en un bucket privado, con URLs firmadas y opción de borrarlas. Menores: autorización de los padres.
Plan alimenticio: lo arma y firma un nutricionista.
Alumnos con lesión o enfermedad: visto bueno médico antes de entrenar.
IA sobre fotos (fase 3): consentimiento aparte, no estima medidas y el entrenador revisa la devolución.
Las rutinas deben poder editarse desde el panel; nada fijo en el código.
Claves y secretos fuera del repositorio.
Cómo quiero empezar
Proponeme la estructura del repo y el modelo de datos, y esperá mi OK. Idea base: profiles, students, routines, routine_exercises, assignments, set_logs, mood_logs, measurements, photos, consents.
Después: esquema y políticas RLS en Supabase con datos de prueba.
Después: login y roles, y la pantalla "Hoy".