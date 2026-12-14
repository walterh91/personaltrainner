-- Tablas. Los permisos están en 20261214000003_rls.sql.

create schema if not exists private; -- funciones internas, no expuestas por la API

create type public.user_role as enum ('trainer', 'student');
create type public.routine_status as enum ('draft', 'published', 'archived');
create type public.mood as enum ('tired', 'good', 'energized');
create type public.consent_type as enum ('health_data', 'photos', 'guardian', 'ai_photos');

-- "Hoy" según la hora local, no UTC.
create function private.app_today() returns date
language sql stable set search_path = ''
as $$ select (now() at time zone 'America/Argentina/Buenos_Aires')::date $$;

create table public.profiles (
  id uuid primary key references auth.users on delete cascade,
  role public.user_role not null,
  full_name text not null default '',
  created_at timestamptz not null default now()
);

-- Alta por invitación. La del entrenador se crea a mano desde SQL.
create table public.invitations (
  id uuid primary key default gen_random_uuid(),
  email text not null unique check (email = lower(btrim(email))),
  role public.user_role not null default 'student',
  trainer_id uuid references public.profiles on delete cascade,
  full_name text not null default '',
  birth_date date,
  created_at timestamptz not null default now(),
  accepted_at timestamptz,
  check ((role = 'student') = (trainer_id is not null)),
  check (role <> 'student' or birth_date is not null)
);

create table public.students (
  profile_id uuid primary key references public.profiles on delete cascade,
  trainer_id uuid not null references public.profiles,
  birth_date date not null,
  -- true: declaró una lesión o enfermedad y falta el visto bueno médico
  clearance_pending boolean not null default false
);
create index on public.students (trainer_id);

create table public.student_health (
  student_id uuid primary key references public.students on delete cascade,
  height_cm numeric(5,1) check (height_cm between 50 and 250),
  clothing_size text,
  goal text,
  health_conditions text,
  habits text
);

create table public.consents (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null references public.students on delete cascade,
  type public.consent_type not null,
  text_version text not null,
  granted_at timestamptz not null default now(),
  revoked_at timestamptz,
  recorded_by uuid default auth.uid() references public.profiles,
  guardian_name text,
  check (type <> 'guardian' or nullif(btrim(guardian_name), '') is not null)
);
create unique index consents_one_active on public.consents (student_id, type) where revoked_at is null;

create table public.medical_clearances (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null references public.students on delete cascade,
  cleared_on date not null default private.app_today(),
  recorded_by uuid default auth.uid() references public.profiles,
  note text,
  created_at timestamptz not null default now()
);
create index on public.medical_clearances (student_id);

create table public.exercises (
  id uuid primary key default gen_random_uuid(),
  trainer_id uuid not null default auth.uid() references public.profiles on delete cascade,
  name text not null check (btrim(name) <> ''),
  instructions text,
  unique (trainer_id, name)
);

create table public.routines (
  id uuid primary key default gen_random_uuid(),
  trainer_id uuid not null default auth.uid() references public.profiles on delete cascade,
  name text not null check (btrim(name) <> ''),
  description text,
  status public.routine_status not null default 'draft',
  created_at timestamptz not null default now()
);
create index on public.routines (trainer_id);

create table public.routine_exercises (
  id uuid primary key default gen_random_uuid(),
  routine_id uuid not null references public.routines on delete cascade,
  exercise_id uuid not null references public.exercises,
  position int not null,
  sets int not null default 3 check (sets between 1 and 20),
  reps int check (reps > 0),
  seconds int check (seconds > 0),
  per_side boolean not null default false,
  note text,
  check (num_nonnulls(reps, seconds) = 1),
  unique (routine_id, position) deferrable initially immediate
);

create table public.assignments (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null references public.students on delete cascade,
  routine_id uuid not null references public.routines, -- una rutina asignada se archiva, no se borra
  starts_on date not null default private.app_today(),
  ends_on date,
  check (ends_on >= starts_on)
);
create unique index assignments_one_open on public.assignments (student_id, routine_id) where ends_on is null;

create table public.workout_sessions (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null default auth.uid() references public.students on delete cascade,
  routine_id uuid references public.routines on delete set null,
  routine_name text not null, -- copia, la completa un trigger
  performed_on date not null default private.app_today(),
  mood public.mood,
  unique (student_id, routine_id, performed_on)
);

-- Una fila por serie hecha. Desmarcar = borrar.
create table public.set_logs (
  id uuid primary key default gen_random_uuid(),
  session_id uuid not null references public.workout_sessions on delete cascade,
  routine_exercise_id uuid references public.routine_exercises on delete set null,
  set_number int not null check (set_number > 0),
  -- copia del objetivo al momento de marcar, la completa un trigger
  exercise_name text not null,
  target_reps int,
  target_seconds int,
  done_at timestamptz not null default now(),
  unique (session_id, routine_exercise_id, set_number)
);

create table public.measurements (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null default auth.uid() references public.students on delete cascade,
  measured_on date not null default private.app_today(),
  weight_kg numeric(5,2) check (weight_kg between 20 and 400),
  waist_cm numeric(5,1) check (waist_cm between 30 and 250),
  pushups int check (pushups between 0 and 500),
  check (num_nonnulls(weight_kg, waist_cm, pushups) > 0),
  unique (student_id, measured_on)
);

create table public.photos (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null default auth.uid() references public.students on delete cascade,
  storage_path text not null unique,
  taken_on date not null default private.app_today(),
  check (starts_with(storage_path, student_id::text || '/'))
);
create index on public.photos (student_id, taken_on);
