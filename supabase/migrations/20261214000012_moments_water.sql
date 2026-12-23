-- Momento del día de cada rutina y contador de vasos de agua.

alter table public.routines
  add column moment text check (moment in ('morning', 'afternoon', 'evening')); -- null: cualquier momento

grant insert (moment), update (moment) on public.routines to authenticated;

create table public.water_logs (
  student_id uuid not null default auth.uid() references public.students on delete cascade,
  logged_on date not null default private.app_today(),
  glasses int not null check (glasses between 0 and 30),
  primary key (student_id, logged_on)
);

alter table public.water_logs enable row level security;
revoke all on public.water_logs from anon, authenticated;
grant all on public.water_logs to service_role;
grant select on public.water_logs to authenticated;
grant insert (logged_on, glasses), update (logged_on, glasses) on public.water_logs to authenticated;

create policy "ver agua" on public.water_logs for select to authenticated
using (
  student_id = auth.uid()
  or (private.is_trainer_of(student_id) and private.can_store_health(student_id))
);
create policy "anotar agua" on public.water_logs for insert to authenticated
with check (student_id = auth.uid() and private.can_store_health(student_id) and logged_on = private.app_today());
-- solo el día de hoy: el historial no se reescribe
create policy "corregir agua" on public.water_logs for update to authenticated
using (student_id = auth.uid() and logged_on = private.app_today())
with check (student_id = auth.uid() and private.can_store_health(student_id) and logged_on = private.app_today());
