// Misma zona horaria que private.app_today() en la base.
const TIME_ZONE = 'America/Argentina/Buenos_Aires';

/** Hoy como AAAA-MM-DD. */
export const appToday = () => new Intl.DateTimeFormat('en-CA', { timeZone: TIME_ZONE }).format(new Date());

export const appTodayLabel = () =>
  new Intl.DateTimeFormat('es-AR', { timeZone: TIME_ZONE, weekday: 'long', day: 'numeric', month: 'long' }).format(
    new Date(),
  );

export const isMinor = (birthDate: string) => `${Number(birthDate.slice(0, 4)) + 18}${birthDate.slice(4)}` > appToday();

/** Hora actual (0 a 23) en la zona de la app. */
export const appHour = () =>
  Number(new Intl.DateTimeFormat('en-GB', { timeZone: TIME_ZONE, hour: '2-digit', hourCycle: 'h23' }).format(new Date()));

/** Lunes de la semana actual, como AAAA-MM-DD. */
export function weekStart() {
  const day = new Date(`${appToday()}T00:00:00Z`);
  day.setUTCDate(day.getUTCDate() - ((day.getUTCDay() + 6) % 7));
  return day.toISOString().slice(0, 10);
}

/** "2026-12-14" -> "lun 14/12" */
export const shortDate = (date: string) =>
  new Intl.DateTimeFormat('es-AR', { timeZone: 'UTC', weekday: 'short', day: 'numeric', month: 'numeric' }).format(
    new Date(`${date}T00:00:00Z`),
  );

/** Las siete fechas de la semana actual, de lunes a domingo. */
export const weekDates = () =>
  Array.from({ length: 7 }, (_, i) => {
    const day = new Date(`${weekStart()}T00:00:00Z`);
    day.setUTCDate(day.getUTCDate() + i);
    return day.toISOString().slice(0, 10);
  });
