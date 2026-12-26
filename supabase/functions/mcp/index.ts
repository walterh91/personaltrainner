// Servidor MCP: deja que Claude lea tus entrenos y cargue rutinas.
// Se conecta como "conector personalizado" en claude.ai con la dirección
//   https://<proyecto>.supabase.co/functions/v1/mcp/<MCP_TOKEN>
// El token es el secreto: quien tenga la dirección puede leer tus datos y crear borradores.
// Para cambiarlo: npx supabase secrets set MCP_TOKEN=<otro> y actualizar el conector.
//
// Claude solo crea borradores. Publicar es una herramienta aparte, para cuando lo pidas.
import { createClient } from 'npm:@supabase/supabase-js@2';

const TIME_ZONE = 'America/Argentina/Buenos_Aires';
const VERSIONS = ['2025-06-18', '2025-03-26', '2024-11-05'];
const MOODS: Record<string, string> = { tired: 'Cansado', good: 'Bien', energized: 'Con energía' };
const MOMENTS = ['morning', 'afternoon', 'evening'];

const admin = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!);
const owner = Deno.env.get('MCP_USER_ID')!;

// ---------- Utilidades ----------

const today = () => new Intl.DateTimeFormat('en-CA', { timeZone: TIME_ZONE }).format(new Date());
const daysAgo = (n: number) => {
  const day = new Date(`${today()}T00:00:00Z`);
  day.setUTCDate(day.getUTCDate() - n);
  return day.toISOString().slice(0, 10);
};

class ToolError extends Error {}
const must = <T>(result: { data: T | null; error: unknown }, what: string): T => {
  if (result.error || result.data === null) throw new ToolError(`No se pudo ${what}.`);
  return result.data;
};

const text = (value: unknown) => ({ content: [{ type: 'text', text: typeof value === 'string' ? value : JSON.stringify(value, null, 1) }] });

async function sameToken(given: string) {
  const expected = Deno.env.get('MCP_TOKEN') ?? '';
  if (!expected || !given) return false;
  const hash = async (s: string) => new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s)));
  const [a, b] = await Promise.all([hash(given), hash(expected)]);
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a[i] ^ b[i];
  return diff === 0;
}

// ---------- Herramientas ----------

type Args = Record<string, unknown>;

async function resumen(args: Args) {
  const days = Math.min(Math.max(Number(args.dias ?? 14) || 14, 1), 90);
  const since = daysAgo(days);
  const [sessions, water, habitLogs, measurements, health, habits] = await Promise.all([
    admin.from('workout_sessions').select('performed_on, routine_name, mood, set_logs(exercise_name, set_number, weight_kg, target_reps, target_seconds)')
      .eq('student_id', owner).gte('performed_on', since).order('performed_on', { ascending: false }),
    admin.from('water_logs').select('logged_on, glasses').eq('student_id', owner).gte('logged_on', since),
    admin.from('habit_logs').select('done_on, habits(name)').eq('student_id', owner).gte('done_on', since),
    admin.from('measurements').select('measured_on, weight_kg, waist_cm, pushups').eq('student_id', owner).order('measured_on', { ascending: false }).limit(10),
    admin.from('student_health').select('height_cm, goal, health_conditions, habits').eq('student_id', owner).maybeSingle(),
    admin.from('habits').select('name').eq('archived', false),
  ]);

  const dates = new Set<string>();
  sessions.data?.forEach((s) => dates.add(s.performed_on));
  water.data?.forEach((w) => dates.add(w.logged_on));
  habitLogs.data?.forEach((h) => dates.add(h.done_on));

  const perDay = [...dates].sort().reverse().map((date) => ({
    fecha: date,
    entrenos: (sessions.data ?? []).filter((s) => s.performed_on === date).map((s) => {
      const byExercise = new Map<string, { series: number; pesoMax: number | null; objetivo: string }>();
      for (const log of s.set_logs) {
        const item = byExercise.get(log.exercise_name) ?? { series: 0, pesoMax: null, objetivo: log.target_reps ? `${log.target_reps} reps` : `${log.target_seconds} s` };
        item.series++;
        if (log.weight_kg !== null) item.pesoMax = Math.max(item.pesoMax ?? 0, log.weight_kg);
        byExercise.set(log.exercise_name, item);
      }
      return {
        rutina: s.routine_name,
        animo: s.mood ? MOODS[s.mood] : null,
        series_hechas: s.set_logs.length,
        ejercicios: [...byExercise].map(([nombre, v]) => ({ nombre, series: v.series, objetivo: v.objetivo, peso_max_kg: v.pesoMax })),
      };
    }),
    agua_vasos: water.data?.find((w) => w.logged_on === date)?.glasses ?? 0,
    habitos_cumplidos: (habitLogs.data ?? []).filter((h) => h.done_on === date).map((h) => (h.habits as { name: string } | null)?.name),
  }));

  const trained = new Set((sessions.data ?? []).map((s) => s.performed_on)).size;
  return text({
    hoy: today(),
    periodo: `últimos ${days} días`,
    dias_con_entreno: trained,
    ficha: health.data,
    habitos_que_sigue: habits.data?.map((h) => h.name),
    medidas_recientes: measurements.data,
    por_dia: perDay,
  });
}

async function listarRutinas() {
  const data = must(
    await admin.from('routines').select('name, status, moment, circuit, duration, intensity, routine_exercises(count)').eq('trainer_id', owner).order('name'),
    'leer las rutinas',
  );
  return text(data.map((r) => ({ nombre: r.name, estado: r.status, momento: r.moment, circuito: r.circuit, duracion: r.duration, intensidad: r.intensity, ejercicios: r.routine_exercises[0]?.count ?? 0 })));
}

async function findRoutine(name: unknown) {
  const all = must(await admin.from('routines').select('id, name, status').eq('trainer_id', owner), 'leer las rutinas');
  return all.find((r) => r.name.toLowerCase() === String(name ?? '').trim().toLowerCase());
}

async function verRutina(args: Args) {
  const found = await findRoutine(args.nombre);
  if (!found) throw new ToolError('No hay una rutina con ese nombre. Usá listar_rutinas.');
  const r = must(
    await admin.from('routines').select('name, description, status, moment, circuit, duration, intensity, rest_seconds, switch_seconds, warmup, routine_exercises(position, sets, reps, seconds, per_side, note, load, exercises(name, instructions))')
      .eq('id', found.id).order('position', { referencedTable: 'routine_exercises' }).single(),
    'leer la rutina',
  );
  return text({
    nombre: r.name, estado: r.status, momento: r.moment, circuito: r.circuit, objetivo: r.description, duracion: r.duration, intensidad: r.intensity,
    descanso_segundos: r.rest_seconds, cambio_entre_ejercicios_segundos: r.switch_seconds, calentamiento: r.warmup?.split('\n'),
    ejercicios: r.routine_exercises.map((e) => ({
      ejercicio: (e.exercises as { name: string }).name, series_o_vueltas: e.sets, repeticiones: e.reps, segundos: e.seconds, por_lado: e.per_side, nota: e.note, carga: e.load,
    })),
  });
}

const int = (value: unknown, min: number, max: number, what: string) => {
  const n = Number(value);
  if (!Number.isInteger(n) || n < min || n > max) throw new ToolError(`${what} tiene que ser un número entero entre ${min} y ${max}.`);
  return n;
};

async function guardarRutina(args: Args) {
  const name = String(args.nombre ?? '').trim();
  if (!name) throw new ToolError('Falta el nombre.');
  const items = Array.isArray(args.ejercicios) ? (args.ejercicios as Args[]) : [];
  if (items.length < 1 || items.length > 30) throw new ToolError('La rutina tiene que tener entre 1 y 30 ejercicios.');
  const circuit = args.circuito === true;
  const rounds = circuit ? int(args.vueltas ?? 3, 1, 20, 'vueltas') : 0;
  const moment = args.momento == null ? null : String(args.momento);
  if (moment !== null && !MOMENTS.includes(moment)) throw new ToolError('momento tiene que ser morning, afternoon o evening.');

  const rows = items.map((item, i) => {
    const exercise = String(item.ejercicio ?? '').trim();
    if (!exercise) throw new ToolError(`Al ejercicio ${i + 1} le falta el nombre.`);
    const reps = item.repeticiones == null ? null : int(item.repeticiones, 1, 500, `repeticiones de "${exercise}"`);
    const seconds = item.segundos == null ? null : int(item.segundos, 1, 7200, `segundos de "${exercise}"`);
    if ((reps === null) === (seconds === null)) throw new ToolError(`"${exercise}": indicá repeticiones o segundos, uno solo.`);
    return {
      exercise, reps, seconds,
      sets: circuit ? rounds : int(item.series ?? 3, 1, 20, `series de "${exercise}"`),
      per_side: item.por_lado === true,
      note: item.nota ? String(item.nota).slice(0, 200) : null,
      load: item.carga ? String(item.carga).slice(0, 40) : null,
      how: item.como_se_hace ? String(item.como_se_hace).slice(0, 600) : null,
    };
  });

  const fields = {
    description: args.objetivo ? String(args.objetivo) : null,
    duration: args.duracion ? String(args.duracion).slice(0, 30) : null,
    intensity: args.intensidad == null ? null : int(args.intensidad, 1, 10, 'intensidad'),
    rest_seconds: args.descanso_segundos == null ? null : int(args.descanso_segundos, 0, 600, 'descanso_segundos'),
    switch_seconds: args.cambio_segundos == null ? null : int(args.cambio_segundos, 0, 120, 'cambio_segundos'),
    warmup: Array.isArray(args.calentamiento) ? (args.calentamiento as unknown[]).map(String).join('\n') : null,
    moment, circuit,
  };

  const existing = await findRoutine(name);
  if (existing && existing.status === 'published') {
    throw new ToolError(`"${existing.name}" ya está publicada y la ves en la app. Para no cambiarla sin que lo notes, guardá la versión nueva con otro nombre.`);
  }
  let id = existing?.id;
  if (id) {
    must(await admin.from('routines').update(fields).eq('id', id).select('id').single(), 'actualizar la rutina');
    await admin.from('routine_exercises').delete().eq('routine_id', id); // un borrador no tiene entrenos
  } else {
    id = must(await admin.from('routines').insert({ ...fields, name, trainer_id: owner, status: 'draft' }).select('id').single(), 'crear la rutina').id;
  }

  const known = must(await admin.from('exercises').select('id, name, instructions').eq('trainer_id', owner), 'leer los ejercicios');
  const ids: string[] = [];
  for (const row of rows) {
    let ex = known.find((e) => e.name.toLowerCase() === row.exercise.toLowerCase());
    if (!ex) {
      ex = must(await admin.from('exercises').insert({ trainer_id: owner, name: row.exercise, instructions: row.how }).select('id, name, instructions').single(), 'crear un ejercicio');
      known.push(ex);
    } else if (row.how && !ex.instructions) {
      await admin.from('exercises').update({ instructions: row.how }).eq('id', ex.id);
    }
    ids.push(ex.id);
  }
  must(
    await admin.from('routine_exercises').insert(rows.map((row, i) => ({
      routine_id: id, exercise_id: ids[i], position: i + 1, sets: row.sets, reps: row.reps, seconds: row.seconds, per_side: row.per_side, note: row.note, load: row.load,
    }))).select('id'),
    'guardar los ejercicios',
  );
  return text(`${existing ? 'Actualicé' : 'Creé'} el borrador "${name}" con ${rows.length} ejercicios. Para verlo en "Hoy", publicalo desde la app (Administrar, Rutinas) o pedime que lo publique.`);
}

async function publicarRutina(args: Args) {
  const found = await findRoutine(args.nombre);
  if (!found) throw new ToolError('No hay una rutina con ese nombre.');
  if (found.status === 'published') return text(`"${found.name}" ya estaba publicada.`);
  const count = await admin.from('routine_exercises').select('id', { count: 'exact', head: true }).eq('routine_id', found.id);
  if (!count.count) throw new ToolError('La rutina no tiene ejercicios.');
  must(await admin.from('routines').update({ status: 'published' }).eq('id', found.id).select('id').single(), 'publicar la rutina');
  return text(`Publiqué "${found.name}". Ya aparece en "Hoy".`);
}

const exerciseSchema = {
  type: 'object',
  properties: {
    ejercicio: { type: 'string', description: 'Nombre, por ejemplo "Sentadillas".' },
    repeticiones: { type: 'integer', description: 'Repeticiones. Usá repeticiones o segundos, no los dos.' },
    segundos: { type: 'integer', description: 'Segundos de trabajo (o de duración, por ejemplo 2400 para 40 minutos).' },
    series: { type: 'integer', description: 'Series (se ignora en circuitos: ahí valen las vueltas). Por defecto 3.' },
    por_lado: { type: 'boolean' },
    nota: { type: 'string' },
    carga: { type: 'string', description: 'Carga sugerida, por ejemplo "5 kg" o "banda".' },
    como_se_hace: { type: 'string', description: 'Explicación breve de cómo se hace; se guarda si el ejercicio todavía no la tiene.' },
  },
  required: ['ejercicio'],
};

const TOOLS = [
  {
    name: 'resumen',
    description: 'Resumen de entrenos, ánimo, agua, hábitos y medidas de los últimos días, más la ficha (objetivo, lesiones). Empezá por acá para saber cómo viene.',
    inputSchema: { type: 'object', properties: { dias: { type: 'integer', description: 'Cuántos días mirar (1 a 90). Por defecto 14.' } } },
    annotations: { readOnlyHint: true },
    run: resumen,
  },
  {
    name: 'listar_rutinas',
    description: 'Lista las rutinas con su estado (borrador, publicada o archivada), el momento del día y si son circuito.',
    inputSchema: { type: 'object', properties: {} },
    annotations: { readOnlyHint: true },
    run: () => listarRutinas(),
  },
  {
    name: 'ver_rutina',
    description: 'Muestra una rutina completa con sus ejercicios, cargas y calentamiento.',
    inputSchema: { type: 'object', properties: { nombre: { type: 'string' } }, required: ['nombre'] },
    annotations: { readOnlyHint: true },
    run: verRutina,
  },
  {
    name: 'guardar_rutina',
    description:
      'Crea una rutina nueva o actualiza un borrador existente con ese nombre. Siempre queda como BORRADOR: el usuario no la ve en "Hoy" hasta que se publica. ' +
      'No pisa una rutina ya publicada (usá otro nombre). En un circuito, "vueltas" reemplaza a las series y cada ejercicio se hace por segundos.',
    inputSchema: {
      type: 'object',
      properties: {
        nombre: { type: 'string' },
        objetivo: { type: 'string', description: 'Objetivo y reglas, en pocas líneas.' },
        momento: { type: 'string', enum: MOMENTS, description: 'morning, afternoon o evening. Omitilo si es para cualquier momento.' },
        duracion: { type: 'string', description: 'Por ejemplo "30 min".' },
        intensidad: { type: 'integer', description: '1 a 10.' },
        descanso_segundos: { type: 'integer', description: 'Descanso entre series; en un circuito, la pausa entre vueltas.' },
        calentamiento: { type: 'array', items: { type: 'string' }, description: 'Una línea por paso.' },
        circuito: { type: 'boolean' },
        vueltas: { type: 'integer', description: 'Solo circuito. Por defecto 3.' },
        cambio_segundos: { type: 'integer', description: 'Solo circuito: segundos para cambiar de ejercicio.' },
        ejercicios: { type: 'array', items: exerciseSchema },
      },
      required: ['nombre', 'ejercicios'],
    },
    annotations: { readOnlyHint: false, destructiveHint: false },
    run: guardarRutina,
  },
  {
    name: 'publicar_rutina',
    description: 'Publica un borrador para que aparezca en "Hoy". Usala solo si el usuario lo pidió explícitamente.',
    inputSchema: { type: 'object', properties: { nombre: { type: 'string' } }, required: ['nombre'] },
    annotations: { readOnlyHint: false, destructiveHint: false },
    run: publicarRutina,
  },
];

// ---------- Protocolo MCP (JSON-RPC sobre HTTP, sin sesión) ----------

type Rpc = { jsonrpc: '2.0'; id?: string | number | null; method: string; params?: Record<string, unknown> };

async function handle(msg: Rpc) {
  const ok = (result: unknown) => ({ jsonrpc: '2.0', id: msg.id, result });
  const fail = (code: number, message: string) => ({ jsonrpc: '2.0', id: msg.id, error: { code, message } });

  switch (msg.method) {
    case 'initialize': {
      const asked = String(msg.params?.protocolVersion ?? '');
      return ok({
        protocolVersion: VERSIONS.includes(asked) ? asked : VERSIONS[0],
        capabilities: { tools: {} },
        serverInfo: { name: 'entrenamiento', version: '1.0.0' },
        instructions: 'Datos de entrenamiento de una sola persona. Empezá con "resumen". Las rutinas nuevas quedan como borrador hasta que se publican.',
      });
    }
    case 'ping':
      return ok({});
    case 'tools/list':
      return ok({ tools: TOOLS.map(({ run: _run, ...tool }) => tool) });
    case 'tools/call': {
      const tool = TOOLS.find((t) => t.name === msg.params?.name);
      if (!tool) return fail(-32602, 'Herramienta desconocida');
      try {
        return ok(await tool.run((msg.params?.arguments ?? {}) as Args));
      } catch (error) {
        if (!(error instanceof ToolError)) console.error(error);
        const message = error instanceof ToolError ? error.message : 'Algo falló del lado del servidor.';
        return ok({ content: [{ type: 'text', text: message }], isError: true });
      }
    }
    default:
      // las notificaciones (sin id) no se contestan
      return msg.id === undefined ? null : fail(-32601, 'Método no soportado');
  }
}

Deno.serve(async (req) => {
  const token = new URL(req.url).pathname.split('/').filter(Boolean).pop() ?? '';
  // sin el token correcto la dirección "no existe"
  if (!owner || !(await sameToken(token))) return new Response('Not found', { status: 404 });
  if (req.method !== 'POST') return new Response('Method not allowed', { status: 405, headers: { Allow: 'POST' } });

  let body: Rpc | Rpc[];
  try {
    body = await req.json();
  } catch {
    return Response.json({ jsonrpc: '2.0', id: null, error: { code: -32700, message: 'JSON inválido' } }, { status: 400 });
  }
  const replies = (await Promise.all((Array.isArray(body) ? body : [body]).map(handle))).filter((r) => r !== null);
  if (replies.length === 0) return new Response(null, { status: 202 });
  return Response.json(Array.isArray(body) ? replies : replies[0]);
});
