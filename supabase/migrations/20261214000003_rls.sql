-- Permisos: primero se quita todo y después se da lo justo, por columna cuando importa.

alter table public.profiles enable row level security;
alter table public.invitations enable row level security;
alter table public.students enable row level security;
alter table public.student_health enable row level security;
alter table public.consents enable row level security;
alter table public.medical_clearances enable row level security;
alter table public.exercises enable row level security;
alter table public.routines enable row level security;
alter table public.routine_exercises enable row level security;
alter table public.assignments enable row level security;
alter table public.workout_sessions enable row level security;
alter table public.set_logs enable row level security;
alter table public.measurements enable row level security;
alter table public.photos enable row level security;

revoke all on all tables in schema public from anon, authenticated;
grant all on all tables in schema public to service_role;
grant select on all tables in schema public to authenticated;

-- profiles: el rol no se puede cambiar desde la app
grant update (full_name) on public.profiles to authenticated;

create policy "ver perfiles propios y vinculados" on public.profiles for select to authenticated
using (
  id = auth.uid()
  or private.is_trainer_of(id)
  or id in (select trainer_id from public.students where profile_id = auth.uid())
);
create policy "editar mi nombre" on public.profiles for update to authenticated
using (id = auth.uid()) with check (id = auth.uid());

-- invitations
grant insert (email, trainer_id, full_name, birth_date), delete on public.invitations to authenticated;

create policy "entrenador ve sus invitaciones" on public.invitations for select to authenticated
using (trainer_id = auth.uid());
create policy "entrenador invita alumnos" on public.invitations for insert to authenticated
with check (private.is_trainer() and trainer_id = auth.uid() and role = 'student');
create policy "entrenador anula pendientes" on public.invitations for delete to authenticated
using (trainer_id = auth.uid() and accepted_at is null);

-- students
grant update (birth_date) on public.students to authenticated;

create policy "ver alta" on public.students for select to authenticated
using (profile_id = auth.uid() or trainer_id = auth.uid());
create policy "entrenador corrige nacimiento" on public.students for update to authenticated
using (trainer_id = auth.uid()) with check (trainer_id = auth.uid());

-- student_health: si se revoca el consentimiento, el entrenador deja de verlo
grant update (height_cm, clothing_size, goal, health_conditions, habits)
  on public.student_health to authenticated;

create policy "ver ficha" on public.student_health for select to authenticated
using (
  student_id = auth.uid()
  or (private.is_trainer_of(student_id) and private.can_store_health(student_id))
);
create policy "editar mi ficha" on public.student_health for update to authenticated
using (student_id = auth.uid()) with check (student_id = auth.uid());

-- consents: la autorización de padres la registra el entrenador, el resto el alumno
grant insert (student_id, type, text_version, guardian_name), update (revoked_at)
  on public.consents to authenticated;

create policy "ver consentimientos" on public.consents for select to authenticated
using (student_id = auth.uid() or private.is_trainer_of(student_id));
create policy "otorgar" on public.consents for insert to authenticated
with check (
  (type <> 'guardian' and student_id = auth.uid())
  or (type = 'guardian' and private.is_trainer_of(student_id))
);
create policy "revocar" on public.consents for update to authenticated
using (student_id = auth.uid() or (type = 'guardian' and private.is_trainer_of(student_id)))
with check (revoked_at is not null);

-- medical_clearances
grant insert (student_id, cleared_on, note) on public.medical_clearances to authenticated;

create policy "ver visto bueno" on public.medical_clearances for select to authenticated
using (student_id = auth.uid() or private.is_trainer_of(student_id));
create policy "entrenador registra" on public.medical_clearances for insert to authenticated
with check (private.is_trainer_of(student_id));

-- exercises
grant insert (name, instructions), update (name, instructions), delete
  on public.exercises to authenticated;

create policy "ver ejercicios" on public.exercises for select to authenticated
using (trainer_id = auth.uid() or private.exercise_assigned(id));
create policy "entrenador crea" on public.exercises for insert to authenticated
with check (private.is_trainer() and trainer_id = auth.uid());
create policy "entrenador edita" on public.exercises for update to authenticated
using (trainer_id = auth.uid()) with check (trainer_id = auth.uid());
create policy "entrenador borra" on public.exercises for delete to authenticated
using (trainer_id = auth.uid());

-- routines
grant insert (name, description, status), update (name, description, status), delete
  on public.routines to authenticated;

create policy "ver rutinas" on public.routines for select to authenticated
using (trainer_id = auth.uid() or private.routine_assigned(id));
create policy "entrenador crea" on public.routines for insert to authenticated
with check (private.is_trainer() and trainer_id = auth.uid());
create policy "entrenador edita" on public.routines for update to authenticated
using (trainer_id = auth.uid()) with check (trainer_id = auth.uid());
create policy "entrenador borra" on public.routines for delete to authenticated
using (trainer_id = auth.uid());

-- routine_exercises
grant insert (routine_id, exercise_id, position, sets, reps, seconds, per_side, note),
      update (exercise_id, position, sets, reps, seconds, per_side, note),
      delete
  on public.routine_exercises to authenticated;

create policy "ver ejercicios de la rutina" on public.routine_exercises for select to authenticated
using (private.owns_routine(routine_id) or private.routine_assigned(routine_id));
create policy "entrenador agrega" on public.routine_exercises for insert to authenticated
with check (private.owns_routine(routine_id) and private.owns_exercise(exercise_id));
create policy "entrenador edita" on public.routine_exercises for update to authenticated
using (private.owns_routine(routine_id))
with check (private.owns_routine(routine_id) and private.owns_exercise(exercise_id));
create policy "entrenador quita" on public.routine_exercises for delete to authenticated
using (private.owns_routine(routine_id));

-- assignments
grant insert (student_id, routine_id, starts_on, ends_on), update (starts_on, ends_on), delete
  on public.assignments to authenticated;

create policy "ver asignaciones" on public.assignments for select to authenticated
using (student_id = auth.uid() or private.is_trainer_of(student_id));
create policy "entrenador asigna" on public.assignments for insert to authenticated
with check (
  private.is_trainer_of(student_id)
  and routine_id in (select id from public.routines where trainer_id = auth.uid() and status = 'published')
);
create policy "entrenador edita" on public.assignments for update to authenticated
using (private.is_trainer_of(student_id)) with check (private.is_trainer_of(student_id));
create policy "entrenador quita" on public.assignments for delete to authenticated
using (private.is_trainer_of(student_id));

-- workout_sessions
grant insert (id, routine_id, performed_on, mood), update (mood), delete
  on public.workout_sessions to authenticated;

create policy "ver entrenos" on public.workout_sessions for select to authenticated
using (
  student_id = auth.uid()
  or (private.is_trainer_of(student_id) and private.can_store_health(student_id))
);
create policy "registrar mi entreno" on public.workout_sessions for insert to authenticated
with check (
  student_id = auth.uid()
  and private.can_train(student_id)
  and private.routine_assigned(routine_id)
  and performed_on <= private.app_today()
);
create policy "cargar cómo me sentí" on public.workout_sessions for update to authenticated
using (student_id = auth.uid())
with check (student_id = auth.uid() and private.can_store_health(student_id));
create policy "borrar mi entreno" on public.workout_sessions for delete to authenticated
using (student_id = auth.uid());

-- set_logs: la visibilidad sale de la de workout_sessions
grant insert (id, session_id, routine_exercise_id, set_number), delete
  on public.set_logs to authenticated;

create policy "ver series" on public.set_logs for select to authenticated
using (session_id in (select id from public.workout_sessions));
create policy "marcar serie" on public.set_logs for insert to authenticated
with check (session_id in (
  select id from public.workout_sessions
  where student_id = auth.uid() and private.can_train(student_id)
));
create policy "desmarcar serie" on public.set_logs for delete to authenticated
using (session_id in (select id from public.workout_sessions where student_id = auth.uid()));

-- measurements
grant insert (measured_on, weight_kg, waist_cm, pushups),
      update (measured_on, weight_kg, waist_cm, pushups),
      delete
  on public.measurements to authenticated;

create policy "ver medidas" on public.measurements for select to authenticated
using (
  student_id = auth.uid()
  or (private.is_trainer_of(student_id) and private.can_store_health(student_id))
);
create policy "cargar mis medidas" on public.measurements for insert to authenticated
with check (student_id = auth.uid() and private.can_store_health(student_id));
create policy "corregir mis medidas" on public.measurements for update to authenticated
using (student_id = auth.uid())
with check (student_id = auth.uid() and private.can_store_health(student_id));
create policy "borrar mis medidas" on public.measurements for delete to authenticated
using (student_id = auth.uid());

-- photos
grant insert (storage_path, taken_on), delete on public.photos to authenticated;

create policy "ver fotos" on public.photos for select to authenticated
using (
  student_id = auth.uid()
  or (private.is_trainer_of(student_id) and private.can_store_photos(student_id))
);
create policy "subir mis fotos" on public.photos for insert to authenticated
with check (student_id = auth.uid() and private.can_store_photos(student_id));
create policy "borrar mis fotos" on public.photos for delete to authenticated
using (student_id = auth.uid());
