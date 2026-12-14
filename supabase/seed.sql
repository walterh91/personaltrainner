-- DATOS DE PRUEBA, solo para la base local. Personas inventadas.
-- Entrar con el código que llega a Mailpit (http://127.0.0.1:54324).

-- Crea un usuario de Auth ya confirmado; el trigger arma el perfil desde la invitación.
create function pg_temp.new_user(uid uuid, mail text) returns void
language plpgsql as $$
begin
  insert into auth.users (
    instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
    raw_app_meta_data, raw_user_meta_data, created_at, updated_at,
    confirmation_token, recovery_token, email_change, email_change_token_new
  ) values (
    '00000000-0000-0000-0000-000000000000', uid, 'authenticated', 'authenticated', mail, '', now(),
    '{"provider":"email","providers":["email"]}', '{}', now(), now(), '', '', '', ''
  );
  insert into auth.identities (id, user_id, provider_id, provider, identity_data, created_at, updated_at)
  values (gen_random_uuid(), uid, uid::text, 'email',
          jsonb_build_object('sub', uid::text, 'email', mail, 'email_verified', true), now(), now());
end $$;

insert into public.invitations (email, role, full_name)
values ('entrenador@example.com', 'trainer', 'Entrenador de prueba');
select pg_temp.new_user('00000000-0000-0000-0000-000000000001', 'entrenador@example.com');

insert into public.invitations (email, trainer_id, full_name, birth_date) values
  ('ana@example.com',   '00000000-0000-0000-0000-000000000001', 'Ana (adulta, al día)',       '1992-03-10'),
  ('bruno@example.com', '00000000-0000-0000-0000-000000000001', 'Bruno (con lesión)',         '1985-07-22'),
  ('cami@example.com',  '00000000-0000-0000-0000-000000000001', 'Cami (menor)',               '2011-05-04'),
  ('dani@example.com',  '00000000-0000-0000-0000-000000000001', 'Dani (sin consentimiento)',  '1998-11-30');

select pg_temp.new_user('00000000-0000-0000-0000-0000000000a1', 'ana@example.com');
select pg_temp.new_user('00000000-0000-0000-0000-0000000000b1', 'bruno@example.com');
select pg_temp.new_user('00000000-0000-0000-0000-0000000000c1', 'cami@example.com');
select pg_temp.new_user('00000000-0000-0000-0000-0000000000d1', 'dani@example.com');

insert into public.consents (student_id, type, text_version) values
  ('00000000-0000-0000-0000-0000000000a1', 'health_data', 'borrador-1'),
  ('00000000-0000-0000-0000-0000000000a1', 'photos',      'borrador-1'),
  ('00000000-0000-0000-0000-0000000000b1', 'health_data', 'borrador-1'),
  ('00000000-0000-0000-0000-0000000000c1', 'health_data', 'borrador-1');
insert into public.consents (student_id, type, text_version, guardian_name, recorded_by) values
  ('00000000-0000-0000-0000-0000000000c1', 'guardian', 'borrador-1', 'Madre de Cami',
   '00000000-0000-0000-0000-000000000001');

update public.student_health set height_cm = 165, goal = 'Ganar fuerza'
where student_id = '00000000-0000-0000-0000-0000000000a1';
update public.student_health set health_conditions = 'Dolor de rodilla derecha'
where student_id = '00000000-0000-0000-0000-0000000000b1';

insert into public.measurements (student_id, measured_on, weight_kg, waist_cm, pushups) values
  ('00000000-0000-0000-0000-0000000000a1', private.app_today() - 60, 68.5, 78, 4),
  ('00000000-0000-0000-0000-0000000000a1', private.app_today(),      66.9, 75, 9);

-- Rutinas iniciales (borradores a revisar por el entrenador), todas de 3 series.
create temp table seed_items (routine text, pos int, exercise text, reps int, secs int, per_side boolean, note text);
insert into seed_items values
  ('Calistenia inicial', 1, 'Flexiones',                        5,    null, false, 'Con rodillas apoyadas si hace falta'),
  ('Calistenia inicial', 2, 'Sentadillas',                      10,   null, false, null),
  ('Calistenia inicial', 3, 'Remo invertido',                   6,    null, false, null),
  ('Calistenia inicial', 4, 'Plancha',                          null, 20,   false, null),
  ('Cuerpo completo',    1, 'Sentadilla con salto suave',       8,    null, false, null),
  ('Cuerpo completo',    2, 'Flexiones inclinadas',             8,    null, false, null),
  ('Cuerpo completo',    3, 'Zancadas',                         8,    null, true,  null),
  ('Cuerpo completo',    4, 'Plancha lateral',                  null, 20,   false, null),
  ('Bajo impacto',       1, 'Sentarse y pararse de una silla',  8,    null, false, null),
  ('Bajo impacto',       2, 'Flexiones contra la pared',        8,    null, false, null),
  ('Bajo impacto',       3, 'Puente de glúteos',                10,   null, false, null),
  ('Bajo impacto',       4, 'Marcha en el lugar',               null, 60,   false, null),
  ('Vóley',              1, 'Rotación externa con banda',       12,   null, false, null),
  ('Vóley',              2, 'Salto y aterrizaje suave',         5,    null, false, null),
  ('Vóley',              3, 'Zancada lateral',                  8,    null, false, null),
  ('Vóley',              4, 'Plancha con toque de hombro',      10,   null, false, null);

insert into public.exercises (trainer_id, name)
select '00000000-0000-0000-0000-000000000001', exercise from seed_items;

-- En los datos de prueba se publican dos para poder asignarlas.
insert into public.routines (trainer_id, name, status)
select distinct '00000000-0000-0000-0000-000000000001'::uuid, routine,
  case when routine in ('Calistenia inicial', 'Bajo impacto')
       then 'published' else 'draft' end::public.routine_status
from seed_items;

insert into public.routine_exercises (routine_id, exercise_id, position, sets, reps, seconds, per_side, note)
select r.id, e.id, i.pos, 3, i.reps, i.secs, i.per_side, i.note
from seed_items i
join public.routines r on r.name = i.routine
join public.exercises e on e.name = i.exercise;

insert into public.assignments (student_id, routine_id)
select a.student::uuid, r.id
from (values
  ('00000000-0000-0000-0000-0000000000a1', 'Calistenia inicial'),
  ('00000000-0000-0000-0000-0000000000a1', 'Bajo impacto'),
  ('00000000-0000-0000-0000-0000000000b1', 'Bajo impacto'),
  ('00000000-0000-0000-0000-0000000000c1', 'Calistenia inicial'),
  ('00000000-0000-0000-0000-0000000000d1', 'Calistenia inicial')
) as a(student, routine)
join public.routines r on r.name = a.routine;

drop table seed_items;
