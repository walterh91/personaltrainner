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

-- Cómo se hace cada ejercicio. Solo completa los que estén vacíos: no pisa lo que edite el entrenador.
update public.exercises e set instructions = h.how
from (values
  ('Flexiones', 'Manos en el piso, un poco más abiertas que los hombros, y el cuerpo en línea recta. Bajá el pecho doblando los codos y volvé a subir. Con las rodillas apoyadas es más fácil.'),
  ('Sentadillas', 'Pies al ancho de los hombros. Llevá la cadera hacia atrás y abajo como para sentarte, con la espalda derecha y las rodillas apuntando hacia los pies. Subí empujando con los talones.'),
  ('Remo invertido', 'Acostate debajo de una barra firme y bien sujeta, y agarrala con los brazos estirados. Con el cuerpo en línea recta, llevá el pecho hacia la barra y bajá despacio. Con las rodillas dobladas es más fácil.'),
  ('Plancha', 'Apoyá antebrazos y puntas de pie, con los codos debajo de los hombros. Mantené el cuerpo en línea recta, sin hundir la cintura, y respirá normal.'),
  ('Sentadilla con salto suave', 'Hacé una sentadilla y al subir dá un salto chico. Caé con las puntas primero y las rodillas flexionadas, sin hacer ruido.'),
  ('Flexiones inclinadas', 'Apoyá las manos en una mesa o banco firme, con el cuerpo en línea recta. Bajá el pecho hacia el borde y empujá para volver.'),
  ('Zancadas', 'Dá un paso largo hacia adelante y bajá hasta que las dos rodillas queden dobladas, con el torso derecho. Empujá con la pierna de adelante para volver y cambiá de pierna.'),
  ('Plancha lateral', 'De costado, apoyá el antebrazo con el codo debajo del hombro. Levantá la cadera hasta que el cuerpo quede en línea recta y sostené. Con las rodillas apoyadas es más fácil.'),
  ('Sentarse y pararse de una silla', 'Sentate en una silla firme, sin ruedas, con los pies apoyados. Parate sin usar las manos si podés y volvé a sentarte despacio.'),
  ('Flexiones contra la pared', 'Parate a un paso de la pared y apoyá las manos a la altura de los hombros. Acercá el pecho doblando los codos y empujá para volver.'),
  ('Puente de glúteos', 'Boca arriba, rodillas dobladas y pies apoyados. Apretá los glúteos y levantá la cadera hasta alinear hombros, cadera y rodillas. Bajá despacio.'),
  ('Marcha en el lugar', 'Caminá sin avanzar, levantando las rodillas hasta donde te resulte cómodo y moviendo los brazos. Mantené un ritmo en el que puedas hablar.'),
  ('Rotación externa con banda', 'Codo pegado al cuerpo y doblado a 90 grados, sosteniendo la banda. Girá el antebrazo hacia afuera sin despegar el codo y volvé despacio. Hacé los dos brazos.'),
  ('Salto y aterrizaje suave', 'Saltá hacia arriba y caé en silencio, con la cadera atrás, las rodillas flexionadas y apuntando hacia los pies. Quedate quieto un segundo antes del siguiente.'),
  ('Zancada lateral', 'Dá un paso largo al costado y bajá la cadera sobre esa pierna, con la otra estirada. Empujá para volver y cambiá de lado.'),
  ('Plancha con toque de hombro', 'En posición de flexión, tocá con una mano el hombro contrario y alterná. Separá los pies para que la cadera se mueva lo menos posible.'),
  ('Bicho muerto', 'Boca arriba, brazos hacia el techo y piernas levantadas con las rodillas a 90 grados. Estirá un brazo y la pierna contraria sin despegar la espalda baja, volvé y alterná.'),
  ('Perro de caza', 'En cuatro apoyos, estirá un brazo y la pierna contraria hasta que queden a la altura del cuerpo. Sostené un segundo, volvé y alterná.'),
  ('Zancada hacia atrás', 'Dá un paso largo hacia atrás y bajá doblando las dos rodillas, con el torso derecho. Empujá con la pierna de adelante para volver.'),
  ('Elevación de talones', 'De pie, apoyándote en una pared si hace falta, subí en puntas de pie, sostené un segundo y bajá despacio.'),
  ('Remo con banda', 'Sujetá la banda a algo firme o pasala por los pies. Tirá llevando los codos hacia atrás, pegados al cuerpo, juntando los omóplatos, y volvé despacio.'),
  ('Press de hombros con banda', 'Pisá la banda y llevá las manos a la altura de los hombros. Empujá hacia arriba sin arquear la espalda y bajá despacio.'),
  ('Gato y vaca', 'En cuatro apoyos, redondeá la espalda mientras soltás el aire y arqueala suave mientras lo tomás. Alterná sin apurarte.'),
  ('Rotación de columna en el piso', 'Acostate de costado con las rodillas dobladas y los brazos estirados adelante. Abrí el brazo de arriba hacia el otro lado, siguiéndolo con la mirada, y volvé. Las rodillas no se separan del piso.'),
  ('Estiramiento de cadera', 'Con una rodilla en el piso y el otro pie adelante, llevá la cadera hacia adelante con el torso derecho hasta sentir que estira. Sin rebotar.'),
  ('Círculos de hombros', 'Con los brazos sueltos, hacé círculos grandes y lentos con los hombros, hacia atrás y después hacia adelante.')
) as h(name, how)
where e.name = h.name and e.instructions is null;
