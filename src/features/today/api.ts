import type { Database, TablesInsert } from '../../lib/database.types';
import { supabase } from '../../lib/supabase';

export type Mood = Database['public']['Enums']['mood'];

export const MOODS: { value: Mood; label: string }[] = [
  { value: 'tired', label: 'Cansado' },
  { value: 'good', label: 'Bien' },
  { value: 'energized', label: 'Con energía' },
];

export type Moment = 'morning' | 'afternoon' | 'evening';

export const MOMENTS: { value: Moment; label: string }[] = [
  { value: 'morning', label: 'Mañana' },
  { value: 'afternoon', label: 'Tarde' },
  { value: 'evening', label: 'Noche' },
];

export type Item = {
  id: string;
  name: string;
  sets: number;
  reps: number | null;
  seconds: number | null;
  perSide: boolean;
  note: string | null;
  instructions: string | null;
  videoUrl: string | null;
  /** Carga sugerida por el entrenador. */
  load: string | null;
};

export type Routine = {
  id: string;
  name: string;
  description: string | null;
  duration: string | null;
  intensity: number | null;
  restSeconds: number | null;
  /** En un circuito, cada serie es una vuelta. */
  moment: Moment | null;
  circuit: boolean;
  switchSeconds: number | null;
  warmup: string[];
  items: Item[];
};

/** Entreno de hoy de una rutina. `done` tiene claves `ejercicio:serie`. */
export type Workout = {
  sessionId: string | null;
  mood: Mood | null;
  done: Set<string>;
  /** Peso usado hoy, por ejercicio de la rutina. */
  weights: Record<string, number>;
};

export const setKey = (itemId: string, setNumber: number) => `${itemId}:${setNumber}`;

/** RLS devuelve solo las rutinas publicadas y asignadas hoy. */
export async function loadRoutines(): Promise<Routine[]> {
  const { data } = await supabase
    .from('routines')
    .select('id, name, description, duration, intensity, rest_seconds, circuit, switch_seconds, moment, warmup, routine_exercises(id, position, sets, reps, seconds, per_side, note, load, exercises(name, instructions, video_url))')
    .eq('status', 'published') // un entrenador ve también sus borradores
    .order('name')
    .order('position', { referencedTable: 'routine_exercises' })
    .throwOnError();

  return data.map((routine) => ({
    id: routine.id,
    name: routine.name,
    description: routine.description,
    duration: routine.duration,
    intensity: routine.intensity,
    restSeconds: routine.rest_seconds,
    circuit: routine.circuit,
    moment: routine.moment as Moment | null,
    switchSeconds: routine.switch_seconds,
    warmup: (routine.warmup ?? '').split('\n').filter((line) => line.trim()),
    items: routine.routine_exercises.map((re) => ({
      id: re.id,
      name: re.exercises.name,
      sets: re.sets,
      reps: re.reps,
      seconds: re.seconds,
      perSide: re.per_side,
      note: re.note,
      instructions: re.exercises.instructions,
      videoUrl: re.exercises.video_url,
      load: re.load,
    })),
  }));
}

export async function loadWorkout(routineId: string, date: string): Promise<Workout> {
  const { data } = await supabase
    .from('workout_sessions')
    .select('id, mood, set_logs(routine_exercise_id, set_number, weight_kg)')
    .eq('routine_id', routineId)
    .eq('performed_on', date)
    .maybeSingle()
    .throwOnError();

  return {
    sessionId: data?.id ?? null,
    mood: data?.mood ?? null,
    done: new Set(data?.set_logs.map((s) => setKey(s.routine_exercise_id ?? '', s.set_number))),
    weights: Object.fromEntries(
      (data?.set_logs ?? []).flatMap((s) => (s.weight_kg === null ? [] : [[s.routine_exercise_id, s.weight_kg]])),
    ),
  };
}

// routine_name y los datos copiados de la serie los completa la base (triggers),
// y el cliente no tiene permiso para mandarlos. Por eso los "as".

export async function createSession(routineId: string, date: string): Promise<string> {
  const { data } = await supabase
    .from('workout_sessions')
    .insert({ routine_id: routineId, performed_on: date } as TablesInsert<'workout_sessions'>)
    .select('id')
    .single()
    .throwOnError();
  return data.id;
}

/** Último peso anotado en cada ejercicio, por nombre. RLS devuelve solo los propios. */
export async function loadLastWeights(): Promise<Record<string, number>> {
  const { data } = await supabase
    .from('set_logs')
    .select('exercise_name, weight_kg')
    .not('weight_kg', 'is', null)
    .order('done_at', { ascending: false })
    .limit(500)
    .throwOnError();
  const last: Record<string, number> = {};
  for (const log of data) last[log.exercise_name] ??= log.weight_kg!;
  return last;
}

export async function saveWeight(sessionId: string, itemId: string, weight: number | null) {
  await supabase
    .from('set_logs')
    .update({ weight_kg: weight })
    .match({ session_id: sessionId, routine_exercise_id: itemId })
    .throwOnError();
}

export async function addSet(sessionId: string, itemId: string, setNumber: number, weight: number | null) {
  await supabase
    .from('set_logs')
    .insert({
      session_id: sessionId,
      routine_exercise_id: itemId,
      set_number: setNumber,
      weight_kg: weight,
    } as TablesInsert<'set_logs'>)
    .throwOnError();
}

export async function removeSet(sessionId: string, itemId: string, setNumber: number) {
  await supabase
    .from('set_logs')
    .delete()
    .match({ session_id: sessionId, routine_exercise_id: itemId, set_number: setNumber })
    .throwOnError();
}

export async function deleteSession(sessionId: string) {
  await supabase.from('workout_sessions').delete().eq('id', sessionId).throwOnError();
}

export async function saveMood(sessionId: string, mood: Mood) {
  await supabase.from('workout_sessions').update({ mood }).eq('id', sessionId).throwOnError();
}
