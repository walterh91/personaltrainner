-- Rutinas y hábitos para arrancar. BORRADORES: el entrenador los revisa y edita.
-- Se los agrega a cada entrenador que no los tenga; se puede correr más de una vez.

create temp table new_items (routine text, pos int, exercise text, reps int, secs int, per_side boolean, note text);
insert into new_items values
  ('Core y estabilidad', 1, 'Plancha',                          null, 20, false, null),
  ('Core y estabilidad', 2, 'Bicho muerto',                     8,    null, true,  'Espalda baja apoyada en el piso'),
  ('Core y estabilidad', 3, 'Perro de caza',                    8,    null, true,  'Lento, sin girar la cadera'),
  ('Core y estabilidad', 4, 'Plancha lateral',                  null, 20, false, 'Hacer de los dos lados'),
  ('Piernas y glúteos',  1, 'Sentadillas',                      10,   null, false, null),
  ('Piernas y glúteos',  2, 'Zancada hacia atrás',              8,    null, true,  null),
  ('Piernas y glúteos',  3, 'Puente de glúteos',                12,   null, false, null),
  ('Piernas y glúteos',  4, 'Elevación de talones',             15,   null, false, null),
  ('Tren superior',      1, 'Flexiones inclinadas',             8,    null, false, 'Manos en una mesa o banco firme'),
  ('Tren superior',      2, 'Remo con banda',                   12,   null, false, null),
  ('Tren superior',      3, 'Press de hombros con banda',       10,   null, false, null),
  ('Tren superior',      4, 'Plancha con toque de hombro',      10,   null, false, null),
  ('Movilidad',          1, 'Gato y vaca',                      null, 30, false, null),
  ('Movilidad',          2, 'Rotación de columna en el piso',   6,    null, false, 'Hacer de los dos lados'),
  ('Movilidad',          3, 'Estiramiento de cadera',           null, 30, false, 'Hacer de los dos lados'),
  ('Movilidad',          4, 'Círculos de hombros',              10,   null, false, null);

insert into public.exercises (trainer_id, name)
select p.id, i.exercise from public.profiles p cross join (select distinct exercise from new_items) i
where p.role = 'trainer'
on conflict (trainer_id, name) do nothing;

with created as (
  insert into public.routines (trainer_id, name)
  select p.id, i.routine from public.profiles p cross join (select distinct routine from new_items) i
  where p.role = 'trainer'
    and not exists (select 1 from public.routines r where r.trainer_id = p.id and r.name = i.routine)
  returning id, trainer_id, name
)
insert into public.routine_exercises (routine_id, exercise_id, position, sets, reps, seconds, per_side, note)
select c.id, e.id, i.pos, 3, i.reps, i.secs, i.per_side, i.note
from created c
join new_items i on i.routine = c.name
join public.exercises e on e.trainer_id = c.trainer_id and e.name = i.exercise;

drop table new_items;

insert into public.habits (trainer_id, name, position)
select p.id, h.name, h.position
from public.profiles p
cross join (values
  (1, 'Tomé agua durante el día'),
  (2, 'Dormí lo suficiente'),
  (3, 'Caminé o me moví al menos 30 minutos'),
  (4, 'Comí frutas o verduras'),
  (5, 'Estiré unos minutos'),
  (6, 'Dejé las pantallas antes de dormir')
) as h(position, name)
where p.role = 'trainer'
on conflict (trainer_id, name) do nothing;
