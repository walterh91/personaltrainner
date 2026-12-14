-- Funciones que usan las políticas, y triggers con las reglas de negocio.
-- Son "security definer" para poder consultar otras tablas sin recursión de RLS.

create function private.is_trainer() returns boolean
language sql stable security definer set search_path = ''
as $$ select exists (select 1 from public.profiles where id = auth.uid() and role = 'trainer') $$;

create function private.is_trainer_of(sid uuid) returns boolean
language sql stable security definer set search_path = ''
as $$ select exists (select 1 from public.students where profile_id = sid and trainer_id = auth.uid()) $$;

create function private.has_consent(sid uuid, kind public.consent_type) returns boolean
language sql stable security definer set search_path = ''
as $$
  select exists (select 1 from public.consents where student_id = sid and type = kind and revoked_at is null)
$$;

-- Consentimiento de datos de salud y, si es menor, autorización de los padres.
create function private.can_store_health(sid uuid) returns boolean
language sql stable security definer set search_path = ''
as $$
  select private.has_consent(sid, 'health_data') and exists (
    select 1 from public.students s
    where s.profile_id = sid
      and (s.birth_date <= private.app_today() - interval '18 years'
           or private.has_consent(sid, 'guardian'))
  )
$$;

create function private.can_store_photos(sid uuid) returns boolean
language sql stable security definer set search_path = ''
as $$ select private.can_store_health(sid) and private.has_consent(sid, 'photos') $$;

create function private.can_train(sid uuid) returns boolean
language sql stable security definer set search_path = ''
as $$
  select private.can_store_health(sid)
     and exists (select 1 from public.students where profile_id = sid and not clearance_pending)
$$;

create function private.owns_routine(rid uuid) returns boolean
language sql stable security definer set search_path = ''
as $$ select exists (select 1 from public.routines where id = rid and trainer_id = auth.uid()) $$;

create function private.owns_exercise(eid uuid) returns boolean
language sql stable security definer set search_path = ''
as $$ select exists (select 1 from public.exercises where id = eid and trainer_id = auth.uid()) $$;

-- Rutina publicada y asignada hoy al usuario actual.
create function private.routine_assigned(rid uuid) returns boolean
language sql stable security definer set search_path = ''
as $$
  select exists (
    select 1 from public.assignments a join public.routines r on r.id = a.routine_id
    where a.routine_id = rid and a.student_id = auth.uid() and r.status = 'published'
      and a.starts_on <= private.app_today()
      and (a.ends_on is null or a.ends_on >= private.app_today())
  )
$$;

create function private.exercise_assigned(eid uuid) returns boolean
language sql stable security definer set search_path = ''
as $$
  select exists (
    select 1 from public.routine_exercises re
    where re.exercise_id = eid and private.routine_assigned(re.routine_id)
  )
$$;

-- Alta: solo emails invitados.
create function private.handle_new_user() returns trigger
language plpgsql security definer set search_path = ''
as $$
declare inv public.invitations;
begin
  select * into inv from public.invitations
  where email = lower(new.email) and accepted_at is null;
  if not found then
    raise exception 'No hay una invitación para este email';
  end if;

  insert into public.profiles (id, role, full_name) values (new.id, inv.role, inv.full_name);
  if inv.role = 'student' then
    insert into public.students (profile_id, trainer_id, birth_date)
    values (new.id, inv.trainer_id, inv.birth_date);
    insert into public.student_health (student_id) values (new.id);
  end if;
  update public.invitations set accepted_at = now() where id = inv.id;
  return new;
end $$;

create trigger on_auth_user_created after insert on auth.users
for each row execute function private.handle_new_user();

-- Guardar datos de salud exige consentimiento. Vaciarlos siempre se puede.
create function private.check_health_consent() returns trigger
language plpgsql security definer set search_path = ''
as $$
begin
  if ((new.height_cm is not null and new.height_cm is distinct from old.height_cm)
      or (new.clothing_size is not null and new.clothing_size is distinct from old.clothing_size)
      or (new.goal is not null and new.goal is distinct from old.goal)
      or (new.health_conditions is not null and new.health_conditions is distinct from old.health_conditions)
      or (new.habits is not null and new.habits is distinct from old.habits))
     and not private.can_store_health(new.student_id) then
    raise exception 'Falta el consentimiento para guardar datos de salud';
  end if;

  -- Declarar o cambiar una lesión o enfermedad pide un visto bueno nuevo.
  -- Borrar el texto no lo levanta: solo lo hace el entrenador.
  if nullif(btrim(new.health_conditions), '') is not null
     and new.health_conditions is distinct from old.health_conditions then
    update public.students set clearance_pending = true where profile_id = new.student_id;
  end if;
  return new;
end $$;

create trigger check_health_consent before update on public.student_health
for each row execute function private.check_health_consent();

create function private.apply_clearance() returns trigger
language plpgsql security definer set search_path = ''
as $$
begin
  update public.students set clearance_pending = false where profile_id = new.student_id;
  return new;
end $$;

create trigger apply_clearance after insert on public.medical_clearances
for each row execute function private.apply_clearance();

-- La revocación lleva la hora del servidor y no se puede deshacer.
create function private.stamp_revocation() returns trigger
language plpgsql set search_path = ''
as $$
begin
  if old.revoked_at is not null then
    raise exception 'El consentimiento ya estaba revocado';
  end if;
  if new.revoked_at is not null then
    new.revoked_at := now();
  end if;
  return new;
end $$;

create trigger stamp_revocation before update on public.consents
for each row execute function private.stamp_revocation();

create function private.fill_session() returns trigger
language plpgsql security definer set search_path = ''
as $$
begin
  select name into new.routine_name from public.routines where id = new.routine_id;
  if not found then
    raise exception 'La rutina no existe';
  end if;
  return new;
end $$;

create trigger fill_session before insert on public.workout_sessions
for each row execute function private.fill_session();

create function private.fill_set_log() returns trigger
language plpgsql security definer set search_path = ''
as $$
declare item record;
begin
  select e.name, re.reps, re.seconds, re.sets into item
  from public.workout_sessions s
  join public.routine_exercises re on re.routine_id = s.routine_id
  join public.exercises e on e.id = re.exercise_id
  where s.id = new.session_id and re.id = new.routine_exercise_id;
  if not found then
    raise exception 'El ejercicio no es parte de la rutina de este entreno';
  end if;
  if new.set_number > item.sets then
    raise exception 'La rutina tiene % series', item.sets;
  end if;
  new.exercise_name := item.name;
  new.target_reps := item.reps;
  new.target_seconds := item.seconds;
  return new;
end $$;

create trigger fill_set_log before insert on public.set_logs
for each row execute function private.fill_set_log();

revoke execute on all functions in schema private from public;
grant usage on schema private to authenticated, service_role;
grant execute on all functions in schema private to authenticated, service_role;
