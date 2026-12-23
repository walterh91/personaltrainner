-- Pruebas de permisos sobre los datos de seed.sql.  npm run db:test (ver run.mjs)
begin;
create extension if not exists pgtap with schema extensions;

-- Se parte de los datos de seed aunque la base local tenga otros cargados a mano.
-- Todo pasa dentro de la transacción: el rollback del final deja la base como estaba.
set local storage.allow_delete_query = 'true';
delete from storage.objects where bucket_id = 'student-photos';
delete from public.assignments;
delete from public.workout_sessions;
delete from public.routine_exercises;
delete from public.routines;
delete from public.exercises;
delete from public.consents;
delete from public.medical_clearances;
delete from public.students;
delete from public.invitations;
delete from auth.users;
\ir ../seed.sql
\ir ../contenido-inicial.sql
\ir ../seed-asignaciones.sql

select plan(83);

-- Segundo entrenador, sin alumnos.
insert into public.invitations (email, role, birth_date) values ('otro@example.com', 'trainer', '1988-04-01');
insert into auth.users (id, email) values ('00000000-0000-0000-0000-000000000002', 'otro@example.com');

create function pg_temp.login(uid text) returns void language sql as $$
  select set_config('role', 'authenticated', true),
         set_config('request.jwt.claims', json_build_object('sub', uid, 'role', 'authenticated')::text, true);
$$;
create function pg_temp.trainer() returns void language sql as $$ select pg_temp.login('00000000-0000-0000-0000-000000000001') $$;
create function pg_temp.other()   returns void language sql as $$ select pg_temp.login('00000000-0000-0000-0000-000000000002') $$;
create function pg_temp.ana()     returns void language sql as $$ select pg_temp.login('00000000-0000-0000-0000-0000000000a1') $$;
create function pg_temp.bruno()   returns void language sql as $$ select pg_temp.login('00000000-0000-0000-0000-0000000000b1') $$;
create function pg_temp.cami()    returns void language sql as $$ select pg_temp.login('00000000-0000-0000-0000-0000000000c1') $$;
create function pg_temp.dani()    returns void language sql as $$ select pg_temp.login('00000000-0000-0000-0000-0000000000d1') $$;

-- Cantidad de filas que afectó una sentencia (RLS filtra sin dar error).
create function pg_temp.affected(q text) returns int language plpgsql as $$
declare n int; begin execute q; get diagnostics n = row_count; return n; end $$;

create function pg_temp.train(routine text) returns text language sql as $$
  select format('insert into public.workout_sessions (routine_id) select id from public.routines where name = %L', routine)
$$;

select is(
  (select count(*)::int from pg_tables where schemaname = 'public' and not rowsecurity), 0,
  'todas las tablas tienen RLS');

select throws_ok(
  $$ insert into auth.users (id, email) values (gen_random_uuid(), 'intruso@example.com') $$,
  'P0001', 'No hay una invitación para este email', 'sin invitación no hay alta');

set local role anon;
select throws_ok('select * from public.profiles', '42501', null, 'sin sesión no se lee nada');
reset role;

-- Alumno
select pg_temp.ana();
select is((select count(*)::int from public.students), 1, 'el alumno solo ve su alta');
select is((select count(*)::int from public.measurements), 2, 've sus medidas');
select is((select count(*)::int from public.routines), 2, 've solo las rutinas asignadas');
select throws_ok($$ update public.profiles set role = 'trainer' $$, '42501', null, 'no puede cambiarse el rol');
select throws_ok($$ update public.students set clearance_pending = false $$, '42501', null, 'no puede tocar el visto bueno');
select throws_ok($$ insert into public.routines (name) values ('mía') $$, '42501', null, 'no puede crear rutinas');
select lives_ok(pg_temp.train('Calistenia inicial'), 'registra un entreno');
select lives_ok($$
  insert into public.set_logs (session_id, routine_exercise_id, set_number)
  select s.id, re.id, 1 from public.workout_sessions s
  join public.routine_exercises re on re.routine_id = s.routine_id and re.position = 1
$$, 'marca una serie');
select is((select exercise_name || ' x' || target_reps from public.set_logs), 'Flexiones x5',
  'la serie guarda copia del objetivo');
select throws_ok($$
  insert into public.set_logs (session_id, routine_exercise_id, set_number)
  select session_id, routine_exercise_id, 4 from public.set_logs
$$, 'P0001', 'La rutina tiene 3 series', 'no puede marcar series de más');

select pg_temp.bruno();
select is((select count(*)::int from public.measurements), 0, 'no ve medidas de otro');
select is((select count(*)::int from public.workout_sessions), 0, 'no ve entrenos de otro');
select throws_ok(pg_temp.train('Bajo impacto'), '42501', null, 'con lesión y sin visto bueno no entrena');
update public.student_health set health_conditions = null;
select throws_ok(pg_temp.train('Bajo impacto'), '42501', null, 'borrar la lesión no destraba');

-- Entrenador
select pg_temp.trainer();
select is((select count(*)::int from public.students where profile_id <> auth.uid()), 4, 'el entrenador ve a sus alumnos');
select is((select count(*)::int from public.set_logs), 1, 've las series de sus alumnos');
select is(pg_temp.affected('delete from public.measurements'), 0, 'no borra datos de alumnos');
select lives_ok($$
  insert into public.medical_clearances (student_id) values ('00000000-0000-0000-0000-0000000000b1')
$$, 'registra el visto bueno');
select pg_temp.bruno();
select lives_ok(pg_temp.train('Bajo impacto'), 'con visto bueno ya entrena');

-- Otro entrenador
select pg_temp.other();
select is((select count(*)::int from public.students where profile_id <> auth.uid()), 0, 'otro entrenador no ve alumnos');
select is((select count(*)::int from public.student_health where student_id <> auth.uid()), 0, 'ni sus fichas');
select is((select count(*)::int from public.routines), 0, 'ni rutinas ajenas');

-- Consentimientos y menores
select pg_temp.dani();
select throws_ok($$ insert into public.measurements (weight_kg) values (70) $$, '42501', null,
  'sin consentimiento no se guardan medidas');
select throws_ok($$ update public.student_health set goal = 'x' $$, 'P0001', null, 'ni datos de la ficha');
select throws_ok(pg_temp.train('Calistenia inicial'), '42501', null, 'ni entrenos');

select pg_temp.cami();
select throws_ok($$
  insert into public.consents (student_id, type, text_version, guardian_name)
  values ('00000000-0000-0000-0000-0000000000c1', 'guardian', 'x', 'yo')
$$, '42501', null, 'un menor no carga la autorización de sus padres');
update public.consents set revoked_at = now() where type = 'health_data';
select throws_ok($$ insert into public.measurements (weight_kg) values (50) $$, '42501', null,
  'al revocar deja de guardarse');

-- Fotos
select pg_temp.ana();
select lives_ok($$
  insert into storage.objects (bucket_id, name)
  values ('student-photos', '00000000-0000-0000-0000-0000000000a1/inicial.jpg')
$$, 'sube una foto a su carpeta');
select pg_temp.bruno();
select is((select count(*)::int from storage.objects where bucket_id = 'student-photos'), 0,
  'otro alumno no la ve');
select pg_temp.trainer();
select is((select count(*)::int from storage.objects where bucket_id = 'student-photos'), 1,
  'su entrenador sí, con consentimiento');
select pg_temp.ana();
update public.consents set revoked_at = now() where type = 'photos';
select pg_temp.trainer();
select is((select count(*)::int from storage.objects where bucket_id = 'student-photos'), 0,
  'al revocar, el entrenador deja de verla');

-- Guardar rutinas
create function pg_temp.items() returns jsonb language sql as $$
  select jsonb_agg(jsonb_build_object('id', re.id, 'exercise', e.name, 'sets', re.sets, 'reps', re.reps, 'seconds', re.seconds)
                   order by re.position desc)
  from public.routine_exercises re
  join public.exercises e on e.id = re.exercise_id
  join public.routines r on r.id = re.routine_id where r.name = 'Calistenia inicial'
$$;
create function pg_temp.save(items text) returns text language sql as $$
  select format('select public.save_routine(id, name, null, %s) from public.routines where name = %L', items, 'Calistenia inicial')
$$;

select pg_temp.trainer();
create temp table before_ids as select id from public.routine_exercises;
grant select on before_ids to authenticated;
select lives_ok(pg_temp.save('pg_temp.items()'), 'reordena una rutina');
select is(
  (select e.name from public.routine_exercises re join public.exercises e on e.id = re.exercise_id
   join public.routines r on r.id = re.routine_id where r.name = 'Calistenia inicial' and re.position = 1),
  'Plancha', 'con el orden nuevo');
select is((select count(*)::int from public.routine_exercises where id not in (select id from before_ids)), 0,
  'sin recrear los ejercicios');
select lives_ok(pg_temp.save($q$ '[{"exercise":"Burpees","sets":3,"reps":5}]'::jsonb $q$), 'reemplaza por un ejercicio nuevo');
select is((select count(*)::int from public.routine_exercises re join public.routines r on r.id = re.routine_id
  where r.name = 'Calistenia inicial'), 1, 'y quita los que sobran');
select lives_ok($$ select public.save_routine(id, name, null, '[{"exercise":"Burpees","sets":3,"seconds":30}]',
  p_rest_seconds => 90, p_circuit => true, p_switch_seconds => 15) from public.routines where name = 'Calistenia inicial' $$,
  'guarda una rutina como circuito');
select is((select circuit::text || ' ' || switch_seconds from public.routines where name = 'Calistenia inicial'),
  'true 15', 'con su tiempo de cambio');

select pg_temp.ana();
select throws_ok(
  $$ select public.save_routine(id, 'hackeada', null, '[]') from public.routines limit 1 $$,
  'P0001', 'La rutina no existe o no es tuya', 'un alumno no puede editar rutinas');

-- Hábitos
create function pg_temp.check_habit() returns text language sql as $$
  select 'insert into public.habit_logs (habit_id) select id from public.habits order by position limit 1'
$$;
select pg_temp.bruno();
select lives_ok(pg_temp.check_habit(), 'el alumno marca un hábito');
select throws_ok($$ insert into public.habits (name) values ('mío') $$, '42501', null, 'pero no crea hábitos');
select throws_ok($$ insert into public.habit_logs (habit_id, done_on) select id, current_date - 30 from public.habits limit 1 $$,
  '42501', null, 'ni marca días pasados');
select pg_temp.trainer();
select is((select count(*)::int from public.habit_logs), 1, 'su entrenador ve la marca');
select pg_temp.other();
select is((select count(*)::int from public.habit_logs), 0, 'otro entrenador no');
select pg_temp.dani();
select throws_ok(pg_temp.check_habit(), '42501', null, 'sin consentimiento no se marca');

-- Perfil único: el entrenador entrena con sus propias rutinas
select pg_temp.trainer();
select is((select trainer_id from public.students where profile_id = auth.uid()), auth.uid(), 'el entrenador es su propio alumno');
select lives_ok($$ insert into public.consents (student_id, type, text_version) values (auth.uid(), 'health_data', 'borrador-1') $$,
  'da su consentimiento');
select lives_ok($$ insert into public.workout_sessions (routine_id) select id from public.routines where name = 'Bajo impacto' $$,
  'registra un entreno de una rutina propia y publicada, sin asignársela');
select throws_ok($$ insert into public.workout_sessions (routine_id, performed_on)
  select id, current_date - 1 from public.routines where name = 'Core y estabilidad' $$, '42501', null,
  'pero no de un borrador');
select is((select count(*)::int from public.workout_sessions where student_id = auth.uid()), 1, 'y lo ve');
select pg_temp.other();
select is(pg_temp.affected($$ insert into public.workout_sessions (routine_id) select id from public.routines
  where name = 'Bajo impacto' $$), 0, 'otro entrenador no entrena con rutinas ajenas');
select is((select count(*)::int from public.workout_sessions), 0, 'ni ve ese entreno');
select pg_temp.trainer();
select throws_ok($$ delete from public.students where profile_id = auth.uid() $$, '42501', null, 'no puede borrarse como alumno');

-- Recordatorios
select pg_temp.ana();
select is((select count(*)::int from public.reminders), 7, 'cada persona tiene sus avisos de arranque');
select is((select count(*)::int from public.reminders where user_id <> auth.uid()), 0, 'y no ve los de otros');
select ok(pg_temp.affected($$ update public.reminders set at = '06:45', enabled = false where kind = 'wake' $$) = 1, 'cambia la hora y apaga un aviso');
select throws_ok($$ update public.reminders set title = 'otro' $$, '42501', null, 'pero no el texto');
select lives_ok($$ insert into public.push_subscriptions (endpoint, p256dh, auth) values ('https://push.example/a', 'k', 'a') $$,
  'activa los avisos en su celular');
select pg_temp.trainer();
select is((select count(*)::int from public.push_subscriptions), 0, 'el entrenador no ve celulares ajenos');
select is(pg_temp.affected($$ update public.reminders set enabled = false where user_id <> auth.uid() $$), 0, 'ni cambia avisos ajenos');
select pg_temp.ana();
select is(pg_temp.affected($$ delete from public.push_subscriptions $$), 1, 'desactiva los avisos de su celular');

-- Agua
select pg_temp.ana();
select lives_ok($$ insert into public.water_logs (glasses) values (3) $$, 'el alumno anota sus vasos de hoy');
select lives_ok($$ update public.water_logs set glasses = 4 $$, 'y los corrige');
select throws_ok($$ insert into public.water_logs (logged_on, glasses) values (current_date - 5, 2) $$, '42501', null, 'pero no anota días pasados');
select pg_temp.trainer();
select is((select glasses from public.water_logs limit 1), 4, 'su entrenador los ve');
select is(pg_temp.affected('update public.water_logs set glasses = 8'), 0, 'y no los cambia');
select pg_temp.other();
select is((select count(*)::int from public.water_logs), 0, 'otro entrenador no');

-- Peso usado
select pg_temp.ana();
select ok(pg_temp.affected('update public.set_logs set weight_kg = 5') > 0, 'el alumno anota el peso usado');
select pg_temp.trainer();
select is(pg_temp.affected('update public.set_logs set weight_kg = 50'), 0, 'el entrenador no lo cambia');
select pg_temp.bruno();
select is(pg_temp.affected($$ update public.set_logs set weight_kg = 50
  where session_id not in (select id from public.workout_sessions where student_id = auth.uid()) $$), 0, 'otro alumno tampoco');

-- Explicaciones de ejercicios
select pg_temp.ana();
select ok((select count(*) from public.exercises where instructions is not null) > 0, 'el alumno lee cómo se hacen sus ejercicios');
select is(pg_temp.affected($$ update public.exercises set instructions = 'x' $$), 0, 'pero no las edita');
select pg_temp.trainer();
select ok(pg_temp.affected($$ update public.exercises set video_url = 'https://example.com/v' $$) > 0, 'el entrenador sí');
select throws_ok($$ update public.exercises set video_url = 'javascript:alert(1)' $$, '23514', null, 'solo enlaces https');

-- Corregir datos de un alumno
select pg_temp.trainer();
select is(pg_temp.affected($$ update public.profiles set full_name = 'Corregido' where id = '00000000-0000-0000-0000-0000000000b1' $$), 1,
  'el entrenador corrige el nombre de su alumno');
select throws_ok($$ update public.profiles set role = 'trainer' $$, '42501', null, 'pero no el rol');
select pg_temp.other();
select is(pg_temp.affected($$ update public.profiles set full_name = 'x' where id = '00000000-0000-0000-0000-0000000000b1' $$), 0,
  'otro entrenador no');
select pg_temp.bruno();
select is(pg_temp.affected($$ update public.profiles set full_name = 'x' where id <> auth.uid() $$), 0,
  'un alumno no cambia nombres ajenos');

-- Baja de un alumno (derecho a borrar sus datos)
reset role;
select lives_ok($$ delete from auth.users where id = '00000000-0000-0000-0000-0000000000a1' $$, 'se puede borrar un alumno');
select lives_ok('set constraints all immediate', 'sin referencias colgadas');

select * from finish();
rollback;
