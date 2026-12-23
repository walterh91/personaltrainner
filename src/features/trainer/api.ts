import type { Database, Json } from '../../lib/database.types';
import { isMinor, weekDates, weekStart } from '../../lib/date';
import { supabase } from '../../lib/supabase';
import { loadHabits } from '../habits/api';
import { loadMeasurements, loadPhotos } from '../progress/api';

export type RoutineStatus = Database['public']['Enums']['routine_status'];

export const STATUS_LABEL: Record<RoutineStatus, string> = {
  draft: 'Borrador',
  published: 'Publicada',
  archived: 'Archivada',
};

// ---------- Alumnos ----------

export async function loadStudents() {
  const [students, consents, sessions, invitations] = await Promise.all([
    supabase
      .from('students')
      .select('profile_id, birth_date, clearance_pending, profiles!students_profile_id_fkey(full_name)')
      .throwOnError(),
    supabase.from('consents').select('student_id, type').is('revoked_at', null).throwOnError(),
    supabase
      .from('workout_sessions')
      .select('student_id, performed_on, mood')
      .gte('performed_on', weekStart())
      .order('performed_on', { ascending: false })
      .throwOnError(),
    supabase.from('invitations').select('id, email, full_name').is('accepted_at', null).order('email').throwOnError(),
  ]);

  const has = (id: string, type: string) => consents.data.some((c) => c.student_id === id && c.type === type);

  return {
    invitations: invitations.data,
    students: students.data
      .map((s) => {
        const week = sessions.data.filter((w) => w.student_id === s.profile_id);
        const alerts: string[] = [];
        if (!has(s.profile_id, 'health_data')) alerts.push('Sin consentimiento');
        if (isMinor(s.birth_date) && !has(s.profile_id, 'guardian')) alerts.push('Falta autorización de padres');
        if (s.clearance_pending) alerts.push('Falta visto bueno médico');
        return {
          id: s.profile_id,
          name: s.profiles.full_name,
          alerts,
          // varias rutinas el mismo día cuentan como un entreno
          days: new Set(week.map((w) => w.performed_on)).size,
          mood: week.find((w) => w.mood)?.mood ?? null,
          week: weekDates().map((date) => week.some((w) => w.performed_on === date)),
        };
      })
      .sort((a, b) => a.name.localeCompare(b.name, 'es')),
  };
}

export async function invite(trainerId: string, email: string, fullName: string, birthDate: string) {
  return supabase.from('invitations').insert({
    trainer_id: trainerId,
    email: email.trim().toLowerCase(),
    full_name: fullName.trim(),
    birth_date: birthDate,
  });
}

export async function cancelInvitation(id: string) {
  await supabase.from('invitations').delete().eq('id', id).throwOnError();
}

export async function loadStudent(id: string) {
  const [student, health, consents, sessions, measurements, photos, assignments, routines, habits] =
    await Promise.all([
    supabase
      .from('students')
      .select('birth_date, clearance_pending, profiles!students_profile_id_fkey(full_name)')
      .eq('profile_id', id)
      .single()
      .throwOnError(),
    // sin consentimiento vigente, RLS no devuelve nada
    supabase
      .from('student_health')
      .select('goal, health_conditions, habits')
      .eq('student_id', id)
      .maybeSingle()
      .throwOnError(),
    supabase.from('consents').select('type, guardian_name').eq('student_id', id).is('revoked_at', null).throwOnError(),
    supabase
      .from('workout_sessions')
      .select('id, performed_on, routine_name, mood, set_logs(exercise_name, weight_kg)')
      .eq('student_id', id)
      .gte('performed_on', weekStart())
      .order('performed_on', { ascending: false })
      .throwOnError(),
    loadMeasurements(id),
    // sin permiso de fotos, RLS no devuelve ninguna
    loadPhotos(id),
    supabase.from('assignments').select('id, routine_id, routines(name, status)').eq('student_id', id).throwOnError(),
    supabase.from('routines').select('id, name').eq('status', 'published').order('name').throwOnError(),
    loadHabits(id),
  ]);

  return {
    name: student.data.profiles.full_name,
    birthDate: student.data.birth_date,
    minor: isMinor(student.data.birth_date),
    clearancePending: student.data.clearance_pending,
    hasHealthConsent: consents.data.some((c) => c.type === 'health_data'),
    guardian: consents.data.find((c) => c.type === 'guardian') ?? null,
    health: health.data,
    sessions: sessions.data,
    measurements,
    photos,
    habits,
    assignments: assignments.data,
    available: routines.data.filter((r) => !assignments.data.some((a) => a.routine_id === r.id)),
  };
}

/** .single() hace fallar el guardado si RLS no dejó tocar ninguna fila. */
export async function updateStudent(id: string, fullName: string, birthDate: string) {
  await supabase.from('profiles').update({ full_name: fullName.trim() }).eq('id', id).select('id').single().throwOnError();
  await supabase
    .from('students')
    .update({ birth_date: birthDate })
    .eq('profile_id', id)
    .select('profile_id')
    .single()
    .throwOnError();
}

/** Borra al alumno con sus datos y fotos. No se puede deshacer. */
export async function deleteStudent(studentId: string) {
  const { error } = await supabase.functions.invoke('delete-student', { body: { studentId } });
  if (error) throw error;
}

export async function assign(studentId: string, routineId: string) {
  await supabase.from('assignments').insert({ student_id: studentId, routine_id: routineId }).throwOnError();
}

export async function unassign(assignmentId: string) {
  await supabase.from('assignments').delete().eq('id', assignmentId).throwOnError();
}

export async function recordGuardian(studentId: string, guardianName: string) {
  await supabase
    .from('consents')
    .insert({ student_id: studentId, type: 'guardian', text_version: 'borrador-1', guardian_name: guardianName.trim() })
    .throwOnError();
}

export async function recordClearance(studentId: string, note: string) {
  await supabase
    .from('medical_clearances')
    .insert({ student_id: studentId, note: note.trim() || null })
    .throwOnError();
}

// ---------- Rutinas ----------

export async function loadRoutineList() {
  const { data } = await supabase
    .from('routines')
    .select('id, name, status, circuit, routine_exercises(id)')
    .order('name')
    .throwOnError();
  return data;
}

export async function createRoutine(name: string) {
  const { data } = await supabase.from('routines').insert({ name: name.trim() }).select('id').single().throwOnError();
  return data.id;
}

/** Fila del editor. Los números son texto mientras se escriben. */
export type DraftItem = {
  key: string;
  id: string | null;
  exercise: string;
  sets: string;
  unit: 'reps' | 'seconds';
  amount: string;
  perSide: boolean;
  note: string;
  load: string;
};

export type RoutineDraft = {
  name: string;
  description: string;
  duration: string;
  intensity: string;
  rest: string;
  warmup: string;
  circuit: boolean;
  rounds: string;
  switchSeconds: string;
  moment: string;
};

export async function loadRoutine(id: string) {
  const [routine, exercises] = await Promise.all([
    supabase
      .from('routines')
      .select('name, description, duration, intensity, rest_seconds, warmup, circuit, switch_seconds, moment, status, routine_exercises(id, sets, reps, seconds, per_side, note, load, exercises(name))')
      .eq('id', id)
      .order('position', { referencedTable: 'routine_exercises' })
      .single()
      .throwOnError(),
    supabase.from('exercises').select('name').order('name').throwOnError(),
  ]);

  return {
    fields: {
      name: routine.data.name,
      description: routine.data.description ?? '',
      duration: routine.data.duration ?? '',
      intensity: String(routine.data.intensity ?? ''),
      rest: String(routine.data.rest_seconds ?? ''),
      warmup: routine.data.warmup ?? '',
      circuit: routine.data.circuit,
      moment: routine.data.moment ?? '',
      rounds: String(routine.data.routine_exercises[0]?.sets ?? 3),
      switchSeconds: String(routine.data.switch_seconds ?? ''),
    } satisfies RoutineDraft,
    status: routine.data.status,
    exerciseNames: exercises.data.map((e) => e.name),
    items: routine.data.routine_exercises.map(
      (re): DraftItem => ({
        key: re.id,
        id: re.id,
        exercise: re.exercises.name,
        sets: String(re.sets),
        unit: re.seconds === null ? 'reps' : 'seconds',
        amount: String(re.seconds ?? re.reps),
        perSide: re.per_side,
        note: re.note ?? '',
        load: re.load ?? '',
      }),
    ),
  };
}

export async function saveRoutine(id: string, fields: RoutineDraft, items: DraftItem[]) {
  const payload: Json = items.map((item) => ({
    id: item.id,
    exercise: item.exercise,
    sets: Number(fields.circuit ? fields.rounds : item.sets),
    reps: item.unit === 'reps' ? Number(item.amount) : null,
    seconds: item.unit === 'seconds' ? Number(item.amount) : null,
    per_side: item.perSide,
    note: item.note,
    load: item.load,
  }));
  await supabase
    .from('routines')
    .update({ moment: fields.moment || null })
    .eq('id', id)
    .select('id')
    .single()
    .throwOnError();
  await supabase
    .rpc('save_routine', {
      p_routine_id: id,
      p_name: fields.name,
      p_description: fields.description,
      p_items: payload,
      p_duration: fields.duration,
      p_intensity: fields.intensity === '' ? undefined : Number(fields.intensity),
      p_rest_seconds: fields.rest === '' ? undefined : Number(fields.rest),
      p_warmup: fields.warmup,
      p_circuit: fields.circuit,
      p_switch_seconds: fields.switchSeconds === '' ? undefined : Number(fields.switchSeconds),
    })
    .throwOnError();
}

export async function setRoutineStatus(id: string, status: RoutineStatus) {
  await supabase.from('routines').update({ status }).eq('id', id).throwOnError();
}

// ---------- Ejercicios ----------

export async function loadExercises() {
  const { data } = await supabase
    .from('exercises')
    .select('id, name, instructions, video_url')
    .order('name')
    .throwOnError();
  return data;
}

export async function saveExercise(id: string, name: string, instructions: string, videoUrl: string) {
  return supabase
    .from('exercises')
    .update({ name: name.trim(), instructions: instructions.trim() || null, video_url: videoUrl.trim() || null })
    .eq('id', id)
    .select('id')
    .single();
}
