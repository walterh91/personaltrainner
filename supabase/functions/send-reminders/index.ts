// Manda los avisos que tocan. Dos formas de llamarla:
//  - el reloj de la base (cada minuto), con el encabezado x-cron-secret: manda todo lo que toca ahora;
//  - una persona con sesión, con {"test": true}: manda un aviso de prueba a sus celulares.
// Con ?dry=1 (y el secreto) solo dice qué mandaría, sin mandar nada.
import { createClient } from 'npm:@supabase/supabase-js@2';
import webpush from 'npm:web-push@3.6.7';

const TIME_ZONE = 'America/Argentina/Buenos_Aires';
const WATER_GOAL = 8; // vasos; igual que en la app
const WINDOW_MINUTES = 10; // si el reloj se atrasa, un aviso todavía sale hasta 10 minutos tarde

// La app (otro dominio) llama a esta función para el aviso de prueba.
const cors = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

const reply = (status: number, body: unknown) => Response.json(body, { status, headers: cors });

/** Fecha (AAAA-MM-DD) y minutos desde las 0:00, en Argentina. */
function localNow(at?: string) {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: TIME_ZONE, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23',
  }).formatToParts(new Date());
  const get = (type: string) => parts.find((p) => p.type === type)!.value;
  const [h, m] = at ? at.split(':').map(Number) : [Number(get('hour')), Number(get('minute'))];
  return { date: `${get('year')}-${get('month')}-${get('day')}`, minutes: h * 60 + m };
}

const toMinutes = (time: string) => {
  const [h, m] = time.split(':').map(Number);
  return h * 60 + m;
};

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors });

  const url = Deno.env.get('SUPABASE_URL')!;
  const admin = createClient(url, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!);
  webpush.setVapidDetails(
    Deno.env.get('VAPID_SUBJECT')!,
    Deno.env.get('VAPID_PUBLIC_KEY')!,
    Deno.env.get('VAPID_PRIVATE_KEY')!,
  );

  const secret = Deno.env.get('CRON_SECRET');
  const isCron = !!secret && req.headers.get('x-cron-secret') === secret;
  const params = new URL(req.url).searchParams;

  const failures: { status?: number; message: string }[] = [];

  async function send(subs: { id: string; endpoint: string; p256dh: string; auth: string }[], title: string, body: string) {
    let sent = 0;
    for (const sub of subs) {
      try {
        await webpush.sendNotification(
          { endpoint: sub.endpoint, keys: { p256dh: sub.p256dh, auth: sub.auth } },
          JSON.stringify({ title, body }),
          { TTL: 60 * 30 },
        );
        sent++;
      } catch (error) {
        const status = (error as { statusCode?: number }).statusCode;
        // el celular ya no recibe avisos (los desactivó o desinstaló la app)
        if (status === 404 || status === 410) await admin.from('push_subscriptions').delete().eq('id', sub.id);
        else console.error('No se pudo mandar un aviso', status, (error as Error).message);
        failures.push({ status, message: String((error as Error).message ?? error).slice(0, 200) });
      }
    }
    return sent;
  }

  if (!isCron) {
    // Aviso de prueba para quien llama
    const caller = createClient(url, Deno.env.get('SUPABASE_ANON_KEY')!, {
      global: { headers: { Authorization: req.headers.get('Authorization') ?? '' } },
    });
    const { data: auth } = await caller.auth.getUser();
    if (!auth.user) return reply(401, { error: 'Sin sesión' });
    const subs = await admin.from('push_subscriptions').select('id, endpoint, p256dh, auth').eq('user_id', auth.user.id);
    if (!subs.data?.length) return reply(409, { error: 'Este celular no tiene los avisos activados' });
    const sent = await send(subs.data, 'Así se ven tus avisos', 'Si lo ves, los recordatorios funcionan.');
    return reply(sent ? 200 : 502, { sent, failures });
  }

  // Diagnóstico: con el secreto, manda un aviso de prueba a todos los celulares y cuenta qué pasó.
  if (params.get('probe')) {
    const subs = await admin.from('push_subscriptions').select('id, endpoint, p256dh, auth');
    const sent = await send(subs.data ?? [], 'Prueba de avisos', 'Si lo ves, el envío funciona.');
    return reply(200, { celulares: subs.data?.length ?? 0, sent, failures });
  }

  const now = localNow(params.get('at') ?? undefined);
  const due = await admin
    .from('reminders')
    .select('id, user_id, kind, title, body, at, last_sent_on')
    .eq('enabled', true);
  if (due.error) return reply(500, { error: 'No se pudieron leer los avisos' });

  const toSend = due.data.filter((r) => {
    const at = toMinutes(r.at);
    return at <= now.minutes && at > now.minutes - WINDOW_MINUTES && r.last_sent_on !== now.date;
  });

  const report: { kind: string; at: string; action: string }[] = [];
  for (const r of toSend) {
    const subs = await admin.from('push_subscriptions').select('id, endpoint, p256dh, auth').eq('user_id', r.user_id);
    if (!subs.data?.length) {
      report.push({ kind: r.kind, at: r.at, action: 'sin celulares' });
      continue;
    }
    // no avisar de lo que ya hizo
    let skip = false;
    if (r.kind === 'water') {
      const water = await admin.from('water_logs').select('glasses').eq('student_id', r.user_id).eq('logged_on', now.date).maybeSingle();
      skip = (water.data?.glasses ?? 0) >= WATER_GOAL;
    } else if (r.kind === 'train') {
      const sessions = await admin.from('workout_sessions').select('id', { count: 'exact', head: true }).eq('student_id', r.user_id).eq('performed_on', now.date);
      skip = (sessions.count ?? 0) > 0;
    }
    if (skip) {
      report.push({ kind: r.kind, at: r.at, action: 'ya lo hizo' });
    } else if (params.get('dry')) {
      report.push({ kind: r.kind, at: r.at, action: 'mandaría' });
      continue;
    } else {
      const sent = await send(subs.data, r.title, r.body);
      report.push({ kind: r.kind, at: r.at, action: `enviado a ${sent}` });
    }
    if (!params.get('dry')) await admin.from('reminders').update({ last_sent_on: now.date }).eq('id', r.id);
  }
  return reply(200, { now, due: report });
});
