-- Plan de sesión: datos de la rutina, calentamiento, carga sugerida y peso usado.

alter table public.routines
  add column duration text,
  add column intensity int check (intensity between 1 and 10),
  add column rest_seconds int check (rest_seconds between 0 and 600),
  add column warmup text; -- un ítem por línea; se muestra, no se registra

alter table public.routine_exercises add column load text; -- carga sugerida: "5 kg", "Banda"…

alter table public.set_logs add column weight_kg numeric(5,1) check (weight_kg between 0 and 500);

grant insert (duration, intensity, rest_seconds, warmup), update (duration, intensity, rest_seconds, warmup)
  on public.routines to authenticated;
grant insert (load), update (load) on public.routine_exercises to authenticated;
grant insert (weight_kg), update (weight_kg) on public.set_logs to authenticated;

create policy "corregir el peso usado" on public.set_logs for update to authenticated
using (session_id in (select id from public.workout_sessions where student_id = auth.uid()))
with check (session_id in (
  select id from public.workout_sessions where student_id = auth.uid() and private.can_train(student_id)
));

drop function public.save_routine(uuid, text, text, jsonb);

create function public.save_routine(
  p_routine_id uuid, p_name text, p_description text, p_items jsonb,
  p_duration text default null, p_intensity int default null,
  p_rest_seconds int default null, p_warmup text default null
)
returns void
language plpgsql security invoker set search_path = ''
as $$
declare
  item record;
  v_exercise uuid;
  v_kept uuid[] := '{}';
  v_id uuid;
begin
  update public.routines set
    name = btrim(p_name), description = nullif(btrim(p_description), ''),
    duration = nullif(btrim(p_duration), ''), intensity = p_intensity,
    rest_seconds = p_rest_seconds, warmup = nullif(btrim(p_warmup), '')
  where id = p_routine_id and trainer_id = auth.uid();
  if not found then
    raise exception 'La rutina no existe o no es tuya';
  end if;

  -- las posiciones se cruzan mientras se reordena
  set constraints public.routine_exercises_routine_id_position_key deferred;

  for item in
    select t.ordinality::int as position, x.*
    from jsonb_array_elements(p_items) with ordinality t,
         jsonb_to_record(t.value)
           as x(id uuid, exercise text, sets int, reps int, seconds int, per_side boolean, note text, load text)
  loop
    select id into v_exercise from public.exercises
    where trainer_id = auth.uid() and lower(name) = lower(btrim(item.exercise)) limit 1;
    if v_exercise is null then
      insert into public.exercises (name) values (btrim(item.exercise)) returning id into v_exercise;
    end if;

    -- Mismo ejercicio: se actualiza la fila y se conservan las series ya marcadas.
    -- Ejercicio distinto: es una fila nueva (el historial guarda su propia copia).
    update public.routine_exercises set
      position = item.position, sets = item.sets, reps = item.reps, seconds = item.seconds,
      per_side = coalesce(item.per_side, false), note = nullif(btrim(item.note), ''),
      load = nullif(btrim(item.load), '')
    where id = item.id and routine_id = p_routine_id and exercise_id = v_exercise
    returning id into v_id;

    if not found then
      insert into public.routine_exercises
        (routine_id, exercise_id, position, sets, reps, seconds, per_side, note, load)
      values (p_routine_id, v_exercise, item.position, item.sets, item.reps, item.seconds,
              coalesce(item.per_side, false), nullif(btrim(item.note), ''), nullif(btrim(item.load), ''))
      returning id into v_id;
    end if;
    v_kept := v_kept || v_id;
  end loop;

  delete from public.routine_exercises where routine_id = p_routine_id and id <> all (v_kept);
end $$;

revoke execute on function public.save_routine from public, anon;
grant execute on function public.save_routine to authenticated;
