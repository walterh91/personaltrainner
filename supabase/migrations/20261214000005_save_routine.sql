-- Guarda una rutina y sus ejercicios en una sola transacción.
-- "security invoker": corre con los permisos del que llama, así que aplica RLS.
-- p_items: [{id, exercise, sets, reps, seconds, per_side, note}], en orden.

create function public.save_routine(p_routine_id uuid, p_name text, p_description text, p_items jsonb)
returns void
language plpgsql security invoker set search_path = ''
as $$
declare
  item record;
  v_exercise uuid;
  v_kept uuid[] := '{}';
  v_id uuid;
begin
  update public.routines set name = btrim(p_name), description = nullif(btrim(p_description), '')
  where id = p_routine_id and trainer_id = auth.uid();
  if not found then
    raise exception 'La rutina no existe o no es tuya';
  end if;

  -- las posiciones se cruzan mientras se reordena
  set constraints public.routine_exercises_routine_id_position_key deferred;

  for item in
    select t.ordinality::int as position, x.*
    from jsonb_array_elements(p_items) with ordinality t,
         jsonb_to_record(t.value) as x(id uuid, exercise text, sets int, reps int, seconds int, per_side boolean, note text)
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
      per_side = coalesce(item.per_side, false), note = nullif(btrim(item.note), '')
    where id = item.id and routine_id = p_routine_id and exercise_id = v_exercise
    returning id into v_id;

    if not found then
      insert into public.routine_exercises (routine_id, exercise_id, position, sets, reps, seconds, per_side, note)
      values (p_routine_id, v_exercise, item.position, item.sets, item.reps, item.seconds,
              coalesce(item.per_side, false), nullif(btrim(item.note), ''))
      returning id into v_id;
    end if;
    v_kept := v_kept || v_id;
  end loop;

  delete from public.routine_exercises where routine_id = p_routine_id and id <> all (v_kept);
end $$;

revoke execute on function public.save_routine from public, anon;
grant execute on function public.save_routine to authenticated;
