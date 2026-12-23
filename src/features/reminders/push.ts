import { supabase } from '../../lib/supabase';

const PUBLIC_KEY = import.meta.env.VITE_VAPID_PUBLIC_KEY as string | undefined;

/** El navegador puede recibir avisos y la app tiene la clave para pedirlos. */
export const pushSupported = () =>
  !!PUBLIC_KEY && 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;

const toBytes = (base64: string) => {
  const padded = (base64 + '='.repeat((4 - (base64.length % 4)) % 4)).replace(/-/g, '+').replace(/_/g, '/');
  return Uint8Array.from(atob(padded), (c) => c.charCodeAt(0));
};

async function currentSubscription() {
  const registration = await navigator.serviceWorker.ready;
  return registration.pushManager.getSubscription();
}

/** ¿Este celular ya tiene los avisos activados? */
export async function isEnabledHere() {
  return Notification.permission === 'granted' && (await currentSubscription()) !== null;
}

/** Pide permiso, suscribe este celular y guarda cómo avisarle. */
export async function enableHere() {
  if ((await Notification.requestPermission()) !== 'granted') return 'denied' as const;
  const registration = await navigator.serviceWorker.ready;
  const sub =
    (await registration.pushManager.getSubscription()) ??
    (await registration.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: toBytes(PUBLIC_KEY!) }));
  const { endpoint, keys } = sub.toJSON() as { endpoint: string; keys: { p256dh: string; auth: string } };
  await supabase
    .from('push_subscriptions')
    .upsert({ endpoint, p256dh: keys.p256dh, auth: keys.auth }, { onConflict: 'endpoint', ignoreDuplicates: true })
    .throwOnError();
  return 'enabled' as const;
}

export async function disableHere() {
  const sub = await currentSubscription();
  if (!sub) return;
  await supabase.from('push_subscriptions').delete().eq('endpoint', sub.endpoint).throwOnError();
  await sub.unsubscribe();
}

/** Manda un aviso de prueba a los celulares de quien está conectado. */
export async function sendTest() {
  const { data, error } = await supabase.functions.invoke('send-reminders', { body: { test: true } });
  if (error) throw error;
  return (data as { sent: number }).sent;
}
