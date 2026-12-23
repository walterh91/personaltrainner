-- Perfil único: el entrenador también entrena. Tiene su propia fila de alumno, con él
-- mismo como entrenador, y ve para entrenar todas sus rutinas publicadas sin asignárselas.

-- Los entrenadores también cargan la fecha de nacimiento (la usa la regla de menores).
-- Las invitaciones de entrenador que ya existían son de datos de prueba locales.
update public.invitations set birth_date = date '1990-01-01' where birth_date is null;
do $$
declare c text;
begin
  select conname into c from pg_constraint
  where conrelid = 'public.invitations'::regclass and pg_get_constraintdef(oid) like '%birth_date IS NOT NULL%';
  execute format('alter table public.invitations drop constraint %I', c);
end $$;
alter table public.invitations add check (birth_date is not null);

create or replace function private.handle_new_user() returns trigger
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
  -- un entrenador es su propio alumno
  insert into public.students (profile_id, trainer_id, birth_date)
  values (new.id, coalesce(inv.trainer_id, new.id), inv.birth_date);
  insert into public.student_health (student_id) values (new.id);
  update public.invitations set accepted_at = now() where id = inv.id;
  return new;
end $$;

-- Los entrenadores que ya existen
insert into public.students (profile_id, trainer_id, birth_date)
select p.id, p.id, coalesce(
  (select i.birth_date from public.invitations i join auth.users u on lower(u.email) = i.email where u.id = p.id),
  date '1990-01-01')
from public.profiles p where p.role = 'trainer'
on conflict do nothing;
insert into public.student_health (student_id)
select profile_id from public.students where profile_id = trainer_id
on conflict do nothing;

-- Rutina asignada, o propia y publicada si sos tu propio alumno.
create or replace function private.routine_assigned(rid uuid) returns boolean
language sql stable security definer set search_path = ''
as $$
  select exists (
    select 1 from public.assignments a join public.routines r on r.id = a.routine_id
    where a.routine_id = rid and a.student_id = auth.uid() and r.status = 'published'
      and a.starts_on <= private.app_today()
      and (a.ends_on is null or a.ends_on >= private.app_today())
  ) or exists (
    select 1 from public.routines r
    join public.students s on s.profile_id = auth.uid() and s.trainer_id = auth.uid()
    where r.id = rid and r.trainer_id = auth.uid() and r.status = 'published'
  )
$$;
