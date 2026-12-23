// Baja de un alumno: borra sus fotos, su usuario (y con él todos sus datos) y la invitación.
// Corre en el servidor porque necesita la clave service_role, que nunca va en el front,
// y para que el entrenador no necesite permiso de lectura sobre las fotos.
import { createClient } from 'npm:@supabase/supabase-js@2';

const cors = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

const reply = (status: number, error?: string) =>
  Response.json(error ? { error } : { ok: true }, { status, headers: cors });

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors });

  const url = Deno.env.get('SUPABASE_URL')!;

  // Con la sesión de quien llama: aplica RLS.
  const caller = createClient(url, Deno.env.get('SUPABASE_ANON_KEY')!, {
    global: { headers: { Authorization: req.headers.get('Authorization') ?? '' } },
  });
  const { data: auth } = await caller.auth.getUser();
  if (!auth.user) return reply(401, 'Sin sesión');

  const { studentId } = await req.json().catch(() => ({}));
  if (typeof studentId !== 'string') return reply(400, 'Falta el alumno');
  // un entrenador es su propio alumno: no puede borrar su cuenta por acá
  if (studentId === auth.user.id) return reply(403, 'No podés darte de baja a vos mismo');

  const own = await caller
    .from('students')
    .select('profile_id')
    .eq('profile_id', studentId)
    .eq('trainer_id', auth.user.id) // un alumno también ve su propia fila
    .maybeSingle();
  if (!own.data) return reply(403, 'No es tu alumno');

  const admin = createClient(url, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!);
  const bucket = admin.storage.from('student-photos');
  const folder = own.data.profile_id;

  // Primero los archivos: si algo falla, el alumno sigue y se puede reintentar.
  for (;;) {
    const list = await bucket.list(folder, { limit: 100 });
    if (list.error) return reply(500, 'No se pudieron leer las fotos');
    if (list.data.length === 0) break;
    const removed = await bucket.remove(list.data.map((file) => `${folder}/${file.name}`));
    if (removed.error || removed.data.length === 0) return reply(500, 'No se pudieron borrar las fotos');
  }

  const user = await admin.auth.admin.getUserById(folder);
  const email = user.data.user?.email;
  const deleted = await admin.auth.admin.deleteUser(folder);
  if (deleted.error) return reply(500, 'No se pudo borrar el alumno');

  // Sin esto no se podría volver a invitar el mismo email.
  if (email) await admin.from('invitations').delete().eq('email', email.toLowerCase());

  return reply(200);
});
