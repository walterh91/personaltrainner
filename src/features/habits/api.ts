import { appToday, weekStart } from '../../lib/date';
import { supabase } from '../../lib/supabase';

/** Hábitos vigentes y las marcas de esta semana de un alumno. */
export async function loadHabits(studentId: string) {
  const [habits, logs] = await Promise.all([
    supabase.from('habits').select('id, name').eq('archived', false).order('position').order('name').throwOnError(),
    supabase
      .from('habit_logs')
      .select('habit_id, done_on')
      .eq('student_id', studentId)
      .gte('done_on', weekStart())
      .throwOnError(),
  ]);
  const today = appToday();

  return habits.data.map((habit) => {
    const days = logs.data.filter((l) => l.habit_id === habit.id);
    return { ...habit, weekDays: days.length, doneToday: days.some((l) => l.done_on === today) };
  });
}

export async function setHabitDone(habitId: string, done: boolean) {
  if (done) {
    await supabase.from('habit_logs').insert({ habit_id: habitId, done_on: appToday() }).throwOnError();
  } else {
    await supabase.from('habit_logs').delete().match({ habit_id: habitId, done_on: appToday() }).throwOnError();
  }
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
