import { appToday, weekStart } from '../../lib/date';

const STREAK_DAYS = 60;

const addDays = (date: string, days: number) => {
  const day = new Date(`${date}T00:00:00Z`);
  day.setUTCDate(day.getUTCDate() + days);
  return day.toISOString().slice(0, 10);
};
import { supabase } from '../../lib/supabase';

/** Hábitos vigentes y las marcas de esta semana de un alumno. */
export async function loadHabits(studentId: string) {
  const [habits, logs] = await Promise.all([
    supabase.from('habits').select('id, name').eq('archived', false).order('position').order('name').throwOnError(),
    supabase
      .from('habit_logs')
      .select('habit_id, done_on')
      .eq('student_id', studentId)
      .gte('done_on', addDays(appToday(), -STREAK_DAYS))
      .throwOnError(),
  ]);
  const today = appToday();
  const week = weekStart();

  return habits.data.map((habit) => {
    const days = new Set(logs.data.filter((l) => l.habit_id === habit.id).map((l) => l.done_on));
    // racha: días seguidos hasta hoy; si hoy todavía no lo marcó, cuenta desde ayer
    let streak = 0;
    for (let day = days.has(today) ? today : addDays(today, -1); days.has(day); day = addDays(day, -1)) streak++;
    return {
      ...habit,
      weekDays: [...days].filter((d) => d >= week).length,
      doneToday: days.has(today),
      streak,
    };
  });
}

export async function setHabitDone(habitId: string, done: boolean) {
  if (done) {
    await supabase.from('habit_logs').insert({ habit_id: habitId, done_on: appToday() }).throwOnError();
  } else {
    await supabase.from('habit_logs').delete().match({ habit_id: habitId, done_on: appToday() }).throwOnError();
  }
}

export const WATER_GOAL = 8; // vasos de 250 ml, unos 2 litros

export async function loadWater(studentId: string): Promise<number> {
  const { data } = await supabase
    .from('water_logs')
    .select('glasses')
    .eq('student_id', studentId)
    .eq('logged_on', appToday())
    .maybeSingle()
    .throwOnError();
  return data?.glasses ?? 0;
}

export async function saveWater(glasses: number) {
  await supabase
    .from('water_logs')
    .upsert({ logged_on: appToday(), glasses }, { onConflict: 'student_id,logged_on' })
    .throwOnError();
}

// ---------- Entrenador ----------

export async function loadAllHabits() {
  const { data } = await supabase
    .from('habits')
    .select('id, name, position, archived')
    .order('archived')
    .order('position')
    .order('name')
    .throwOnError();
  return data;
}

export async function addHabit(name: string, position: number) {
  return supabase.from('habits').insert({ name: name.trim(), position });
}

export async function setHabitArchived(id: string, archived: boolean) {
  await supabase.from('habits').update({ archived }).eq('id', id).throwOnError();
}
