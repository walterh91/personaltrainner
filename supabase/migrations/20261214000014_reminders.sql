-- Recordatorios: horarios de cada persona y los celulares donde recibe los avisos.
-- El envío lo hace la función send-reminders, que corre cada minuto (ver supabase/programar-avisos.sql).

create table public.reminders (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references public.profiles on delete cascade,
  kind text not null check (kind in ('wake', 'train', 'water', 'move', 'sleep')),
  title text not null,
  body text not null,
  at time not null, -- hora de Argentina
  enabled boolean not null default true,
  last_sent_on date -- evita mandar dos veces el mismo aviso en un día
);
create index on public.reminders (user_id);

create table public.push_subscriptions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references public.profiles on delete cascade,
  endpoint text not null unique,
  p256dh text not null,
  auth text not null,
  created_at timestamptz not null default now()
);
create index on public.push_subscriptions (user_id);

alter table public.reminders enable row level security;
alter table public.push_subscriptions enable row level security;
revoke all on public.reminders, public.push_subscriptions from anon, authenticated;
grant all on public.reminders, public.push_subscriptions to service_role;
grant select on public.reminders, public.push_subscriptions to authenticated;
grant update (at, enabled) on public.reminders to authenticated;
grant insert (endpoint, p256dh, auth), delete on public.push_subscriptions to authenticated;

create policy "ver mis avisos" on public.reminders for select to authenticated using (user_id = auth.uid());
create policy "editar mis avisos" on public.reminders for update to authenticated
using (user_id = auth.uid()) with check (user_id = auth.uid());

create policy "ver mis celulares" on public.push_subscriptions for select to authenticated using (user_id = auth.uid());
create policy "activar avisos en este celular" on public.push_subscriptions for insert to authenticated
with check (user_id = auth.uid());
create policy "desactivar avisos en este celular" on public.push_subscriptions for delete to authenticated
using (user_id = auth.uid());

-- Los avisos de arranque, para cada persona.
create function private.create_default_reminders(uid uuid) returns void
language sql security definer set search_path = ''
as $$
  insert into public.reminders (user_id, kind, title, body, at)
  select uid, r.kind, r.title, r.body, r.at::time
  from (values
    ('wake',  'Arriba',                 'Son las 7. En media hora arranca tu entrenamiento.',        '07:00'),
    ('train', 'Hora de entrenar',       'Calentá cinco minutos y arrancá el circuito.',              '07:30'),
    ('water', 'Tomá agua',              'Un vaso ahora.',                                            '11:00'),
    ('move',  'Pausa activa',           'Cinco minutos para soltar el cuerpo.',                      '15:30'),
    ('water', 'Tomá agua',              'Un vaso ahora.',                                            '17:00'),
    ('move',  'A mover el cuerpo',      'Bici, caminata o vóley, con los chicos.',                   '19:30'),
    ('sleep', 'Hora de ir a dormir',    'Mañana te levantás a las 7. Pantallas afuera.',             '22:30')
  ) as r(kind, title, body, at)
  where not exists (select 1 from public.reminders where user_id = uid)
$$;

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
  perform private.create_default_reminders(new.id);
  update public.invitations set accepted_at = now() where id = inv.id;
  return new;
end $$;

-- Quienes ya existen
select private.create_default_reminders(profile_id) from public.students;

revoke execute on function private.create_default_reminders from public;
grant execute on function private.create_default_reminders to authenticated, service_role;
