-- Hábitos diarios. La lista la arma el entrenador; el alumno marca cada día.

create table public.habits (
  id uuid primary key default gen_random_uuid(),
  trainer_id uuid not null default auth.uid() references public.profiles on delete cascade,
  name text not null check (btrim(name) <> ''),
  position int not null default 0,
  archived boolean not null default false, -- no se borran, para no perder el historial
  unique (trainer_id, name)
);

create table public.habit_logs (
  student_id uuid not null default auth.uid() references public.students on delete cascade,
  habit_id uuid not null references public.habits on delete cascade,
  done_on date not null default private.app_today(),
  primary key (student_id, habit_id, done_on)
);

alter table public.habits enable row level security;
alter table public.habit_logs enable row level security;

revoke all on public.habits, public.habit_logs from anon, authenticated;
grant all on public.habits, public.habit_logs to service_role;
grant select on public.habits, public.habit_logs to authenticated;
grant insert (name, position), update (name, position, archived) on public.habits to authenticated;
grant insert (habit_id, done_on), delete on public.habit_logs to authenticated;

create policy "ver habitos" on public.habits for select to authenticated
using (
  trainer_id = auth.uid()
  or trainer_id in (select trainer_id from public.students where profile_id = auth.uid())
);
create policy "entrenador crea" on public.habits for insert to authenticated
with check (private.is_trainer() and trainer_id = auth.uid());
create policy "entrenador edita" on public.habits for update to authenticated
using (trainer_id = auth.uid()) with check (trainer_id = auth.uid());

create policy "ver marcas" on public.habit_logs for select to authenticated
using (
  student_id = auth.uid()
  or (private.is_trainer_of(student_id) and private.can_store_health(student_id))
);
create policy "marcar" on public.habit_logs for insert to authenticated
with check (
  student_id = auth.uid()
  and private.can_store_health(student_id)
  and done_on = private.app_today()
  and habit_id in (
    select h.id from public.habits h join public.students s on s.trainer_id = h.trainer_id
    where s.profile_id = auth.uid() and not h.archived
  )
);
create policy "desmarcar" on public.habit_logs for delete to authenticated
using (student_id = auth.uid());
