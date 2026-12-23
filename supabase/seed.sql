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

insert into public.invitations (email, role, full_name, birth_date)
values ('entrenador@example.com', 'trainer', 'Entrenador de prueba', '1990-01-01');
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
