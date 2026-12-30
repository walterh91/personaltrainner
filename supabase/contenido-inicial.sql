-- Rutinas y hábitos para arrancar. BORRADORES: el entrenador los revisa y edita.
-- Se los agrega a cada entrenador que no los tenga; se puede correr más de una vez.

create temp table new_routines (
  name text, description text, duration text, intensity int, rest_seconds int, warmup text
);
insert into new_routines values
  ('Calistenia inicial', null, null, null, null, null),
  ('Cuerpo completo', null, null, null, null, null),
  ('Bajo impacto', null, null, null, null, null),
  ('Vóley', null, null, null, null, null),
  ('Core y estabilidad', null, null, null, null, null),
  ('Piernas y glúteos', null, null, null, null, null),
  ('Tren superior', null, null, null, null, null),
  ('Movilidad', null, null, null, null, null),
  ('Reconocimiento Fénix', 'Objetivo: descubrir tus cargas iniciales y ver cómo responde el cuerpo.
Regla: terminamos sintiendo que podríamos haber hecho bastante más.
Terminá las dos series de un ejercicio antes de pasar al siguiente.', '25 a 30 min', 5, 60, '2 min de marcha suave (puede ser en la cama elástica, sin saltar)
10 círculos de hombros hacia adelante y 10 hacia atrás
8 sentadillas sin peso
8 bisagras de cadera
10 step-touch por lado
Movilidad suave de tobillos y cadera');

-- Circuitos: cada serie es una vuelta y el descanso es la pausa entre vueltas.
create temp table new_circuits (name text, switch_seconds int);
insert into new_circuits values
  ('Circuito con step', 15),
  ('Circuito con step suave', 20),
  ('Circuito para arrancar', 30),
  ('Circuito cardio sin saltos', 15),
  ('Circuito cuerpo completo', 15),
  ('Circuito vóley', 20);
insert into new_routines values
  ('Circuito con step', 'Coordinación, agilidad, potencia de piernas y equilibrio. Necesitás un step firme.
Incluye saltos: si molestan las rodillas, hacé la versión con step suave.', '12 a 15 min', 7, 90, '2 min de marcha suave
10 círculos de hombros hacia adelante y 10 hacia atrás
8 sentadillas sin peso
Movilidad suave de tobillos y cadera'),
  ('Circuito con step suave', 'Sin saltos. Andá a tu ritmo: tenés que poder hablar.', '10 a 12 min', 4, 90, '2 min de marcha suave
10 círculos de hombros hacia adelante y 10 hacia atrás
8 sentadillas sin peso
Movilidad suave de tobillos y cadera'),
  ('Circuito para arrancar', 'Todo el cuerpo, sin material. Si te sale bien, la semana que viene sumá una vuelta.', '12 min', 5, 60, '2 min de marcha suave
10 círculos de hombros hacia adelante y 10 hacia atrás
8 sentadillas sin peso
Movilidad suave de tobillos y cadera'),
  ('Circuito cardio sin saltos', 'Para moverte sin impacto. Siempre un pie en el piso.', '12 min', 5, 60, '2 min de marcha suave
10 círculos de hombros hacia adelante y 10 hacia atrás
8 sentadillas sin peso
Movilidad suave de tobillos y cadera'),
  ('Circuito cuerpo completo', 'Fuerza y resistencia. Priorizá hacerlo bien antes que rápido.', '18 min', 7, 90, '2 min de marcha suave
10 círculos de hombros hacia adelante y 10 hacia atrás
8 sentadillas sin peso
Movilidad suave de tobillos y cadera'),
  ('Circuito vóley', 'Desplazamientos, saltos y hombros.', '15 min', 6, 90, '2 min de marcha suave
10 círculos de hombros hacia adelante y 10 hacia atrás
8 sentadillas sin peso
Movilidad suave de tobillos y cadera');

insert into new_circuits values
  ('Mañana de 30 minutos', 15),
  ('Pausa activa de 5 minutos', 5),
  ('Cinco con técnica', 15);
insert into new_routines values
  ('Cinco con técnica', 'Cinco ejercicios de todo el cuerpo, cada uno con su técnica bien hecha. Primero la forma, después la velocidad. Cada ejercicio tiene una versión más fácil: usala si te duelen las muñecas, la espalda o las rodillas.', '12 min', 7, 60, '2 min de marcha en el lugar
10 círculos de hombros hacia adelante y 10 hacia atrás
8 sentadillas sin peso
Movilidad suave de muñecas'),
  ('Mañana de 30 minutos', 'Bloque de 7:30 a 8:00. Calentá 5 minutos, hacé el circuito y cerrá con 3 minutos de estiramiento suave. Terminás con ganas de ducharte, no de acostarte.', '30 min', 6, 60, '2 min de marcha en el lugar
10 círculos de hombros hacia adelante y 10 hacia atrás
8 sentadillas sin peso
10 toques de rodilla alternados
1 min de movilidad de cadera'),
  ('Pausa activa de 5 minutos', 'Para cortar el trabajo sentado y soltar el cuerpo. Se hace en cualquier lado.', '5 min', 2, 15, null),
  ('Bici con los chicos', 'Ritmo tranquilo: tenés que poder charlar. Mejor cuando baja el sol, con casco y luces si ya oscurece.', '40 min', 4, null, null),
  ('Caminata', 'A paso vivo, el que te deja hablar pero no cantar.', '30 min', 3, null, null),
  ('Partido de vóley', 'Jugar también es entrenar. Entrá en calor antes de saltar.', '45 min', 5, null, '5 min de trote suave o marcha
10 círculos de hombros
10 sentadillas sin peso
Saltitos suaves en el lugar');

create temp table new_items (
  routine text, pos int, exercise text, sets int, reps int, secs int, per_side boolean, note text, load text
);
insert into new_items values
  ('Calistenia inicial', 1, 'Flexiones', 3, 5, null, false, 'Con rodillas apoyadas si hace falta', null),
  ('Calistenia inicial', 2, 'Sentadillas', 3, 10, null, false, null, null),
  ('Calistenia inicial', 3, 'Remo invertido', 3, 6, null, false, null, null),
  ('Calistenia inicial', 4, 'Plancha', 3, null, 20, false, null, null),
  ('Cuerpo completo', 1, 'Sentadilla con salto suave', 3, 8, null, false, null, null),
  ('Cuerpo completo', 2, 'Flexiones inclinadas', 3, 8, null, false, null, null),
  ('Cuerpo completo', 3, 'Zancadas', 3, 8, null, true, null, null),
  ('Cuerpo completo', 4, 'Plancha lateral', 3, null, 20, false, null, null),
  ('Bajo impacto', 1, 'Sentarse y pararse de una silla', 3, 8, null, false, null, null),
  ('Bajo impacto', 2, 'Flexiones contra la pared', 3, 8, null, false, null, null),
  ('Bajo impacto', 3, 'Puente de glúteos', 3, 10, null, false, null, null),
  ('Bajo impacto', 4, 'Marcha en el lugar', 3, null, 60, false, null, null),
  ('Vóley', 1, 'Rotación externa con banda', 3, 12, null, false, null, null),
  ('Vóley', 2, 'Salto y aterrizaje suave', 3, 5, null, false, null, null),
  ('Vóley', 3, 'Zancada lateral', 3, 8, null, false, null, null),
  ('Vóley', 4, 'Plancha con toque de hombro', 3, 10, null, false, null, null),
  ('Core y estabilidad', 1, 'Plancha', 3, null, 20, false, null, null),
  ('Core y estabilidad', 2, 'Bicho muerto', 3, 8, null, true, 'Espalda baja apoyada en el piso', null),
  ('Core y estabilidad', 3, 'Perro de caza', 3, 8, null, true, 'Lento, sin girar la cadera', null),
  ('Core y estabilidad', 4, 'Plancha lateral', 3, null, 20, false, 'Hacer de los dos lados', null),
  ('Piernas y glúteos', 1, 'Sentadillas', 3, 10, null, false, null, null),
  ('Piernas y glúteos', 2, 'Zancada hacia atrás', 3, 8, null, true, null, null),
  ('Piernas y glúteos', 3, 'Puente de glúteos', 3, 12, null, false, null, null),
  ('Piernas y glúteos', 4, 'Elevación de talones', 3, 15, null, false, null, null),
  ('Tren superior', 1, 'Flexiones inclinadas', 3, 8, null, false, 'Manos en una mesa o banco firme', null),
  ('Tren superior', 2, 'Remo con banda', 3, 12, null, false, null, null),
  ('Tren superior', 3, 'Press de hombros con banda', 3, 10, null, false, null, null),
  ('Tren superior', 4, 'Plancha con toque de hombro', 3, 10, null, false, null, null),
  ('Movilidad', 1, 'Gato y vaca', 3, null, 30, false, null, null),
  ('Movilidad', 2, 'Rotación de columna en el piso', 3, 6, null, false, 'Hacer de los dos lados', null),
  ('Movilidad', 3, 'Estiramiento de cadera', 3, null, 30, false, 'Hacer de los dos lados', null),
  ('Movilidad', 4, 'Círculos de hombros', 3, 10, null, false, null, null),
  ('Reconocimiento Fénix', 1, 'Sentadilla goblet', 2, 10, null, false, null, '5 kg'),
  ('Reconocimiento Fénix', 2, 'Peso muerto rumano', 2, 10, null, false, null, '10 kg en total'),
  ('Reconocimiento Fénix', 3, 'Remo con mancuerna', 2, 10, null, true, null, '5 kg'),
  ('Reconocimiento Fénix', 4, 'Press de pecho en el suelo', 2, 10, null, false, null, '2,5 kg por mano'),
  ('Reconocimiento Fénix', 5, 'Press Pallof', 2, 10, null, true, null, 'Banda'),
  ('Reconocimiento Fénix', 6, 'Bicho muerto', 2, 6, null, true, null, 'Sin peso'),
  ('Circuito con step', 1, 'Toques rápidos al step', 3, null, 25, false, null, null),
  ('Circuito con step', 2, 'Saltos abriendo y cerrando en el step', 3, null, 25, false, null, null),
  ('Circuito con step', 3, 'Bajar del step a sentadilla', 3, null, 25, false, null, null),
  ('Circuito con step', 4, 'Paso lateral sobre el step', 3, null, 25, false, null, null),
  ('Circuito con step', 5, 'Zancada cruzada con step', 3, null, 25, false, null, null),
  ('Circuito con step suave', 1, 'Subir y bajar del step', 2, null, 30, false, null, null),
  ('Circuito con step suave', 2, 'Toques alternados al step', 2, null, 30, false, null, null),
  ('Circuito con step suave', 3, 'Paso lateral sobre el step', 2, null, 30, false, 'Despacio, sin saltar', null),
  ('Circuito con step suave', 4, 'Sentarse y pararse de una silla', 2, null, 30, false, null, null),
  ('Circuito con step suave', 5, 'Flexiones contra la pared', 2, null, 30, false, null, null),
  ('Circuito para arrancar', 1, 'Sentadillas', 2, null, 30, false, null, null),
  ('Circuito para arrancar', 2, 'Flexiones inclinadas', 2, null, 30, false, null, null),
  ('Circuito para arrancar', 3, 'Marcha en el lugar', 2, null, 30, false, null, null),
  ('Circuito para arrancar', 4, 'Puente de glúteos', 2, null, 30, false, null, null),
  ('Circuito para arrancar', 5, 'Plancha', 2, null, 30, false, 'Con rodillas apoyadas si hace falta', null),
  ('Circuito para arrancar', 6, 'Paso al costado', 2, null, 30, false, null, null),
  ('Circuito cardio sin saltos', 1, 'Marcha en el lugar', 3, null, 30, false, null, null),
  ('Circuito cardio sin saltos', 2, 'Paso al costado', 3, null, 30, false, null, null),
  ('Circuito cardio sin saltos', 3, 'Boxeo al aire', 3, null, 30, false, null, null),
  ('Circuito cardio sin saltos', 4, 'Talones a la cola', 3, null, 30, false, null, null),
  ('Circuito cardio sin saltos', 5, 'Rodilla al codo de pie', 3, null, 30, false, null, null),
  ('Circuito cuerpo completo', 1, 'Sentadillas', 3, null, 30, false, null, null),
  ('Circuito cuerpo completo', 2, 'Flexiones', 3, null, 30, false, 'Con rodillas apoyadas si hace falta', null),
  ('Circuito cuerpo completo', 3, 'Zancada hacia atrás', 3, null, 30, false, null, null),
  ('Circuito cuerpo completo', 4, 'Perro de caza', 3, null, 30, false, null, null),
  ('Circuito cuerpo completo', 5, 'Plancha', 3, null, 30, false, null, null),
  ('Circuito cuerpo completo', 6, 'Escaladores', 3, null, 30, false, null, null),
  ('Circuito vóley', 1, 'Desplazamiento lateral', 3, null, 25, false, null, null),
  ('Circuito vóley', 2, 'Salto y aterrizaje suave', 3, null, 25, false, null, null),
  ('Circuito vóley', 3, 'Toques rápidos al step', 3, null, 25, false, null, null),
  ('Circuito vóley', 4, 'Plancha con toque de hombro', 3, null, 25, false, null, null),
  ('Circuito vóley', 5, 'Rotación externa con banda', 3, null, 25, false, null, null),
  ('Mañana de 30 minutos', 1, 'Sentadillas', 3, null, 40, false, null, null),
  ('Mañana de 30 minutos', 2, 'Flexiones', 3, null, 40, false, 'Con rodillas apoyadas si hace falta', null),
  ('Mañana de 30 minutos', 3, 'Zancada hacia atrás', 3, null, 40, false, 'Alterná las piernas', null),
  ('Mañana de 30 minutos', 4, 'Rodilla al codo de pie', 3, null, 40, false, null, null),
  ('Mañana de 30 minutos', 5, 'Puente de glúteos', 3, null, 40, false, null, null),
  ('Mañana de 30 minutos', 6, 'Escaladores', 3, null, 40, false, null, null),
  ('Mañana de 30 minutos', 7, 'Plancha', 3, null, 40, false, null, null),
  ('Cinco con técnica', 1, 'Plancha con toque de hombro', 3, null, 30, false, 'Con rodillas apoyadas si hace falta', null),
  ('Cinco con técnica', 2, 'Zancadas', 3, null, 30, false, 'Alterná las piernas', null),
  ('Cinco con técnica', 3, 'Escaladores', 3, null, 30, false, 'Más lento es más fácil', null),
  ('Cinco con técnica', 4, 'Burpee', 3, null, 30, false, 'Sin salto y sin flexión si hace falta', null),
  ('Cinco con técnica', 5, 'Sentadilla con pausa y salto', 3, null, 30, false, 'Sin salto: subí en puntas de pie', null),
  ('Pausa activa de 5 minutos', 1, 'Círculos de hombros', 2, null, 30, false, null, null),
  ('Pausa activa de 5 minutos', 2, 'Gato y vaca', 2, null, 30, false, null, null),
  ('Pausa activa de 5 minutos', 3, 'Estiramiento de cadera', 2, null, 30, false, 'Cambiá de lado a la mitad del tiempo', null),
  ('Pausa activa de 5 minutos', 4, 'Sentadillas', 2, null, 30, false, null, null),
  ('Pausa activa de 5 minutos', 5, 'Elevación de talones', 2, null, 30, false, null, null),
  ('Bici con los chicos', 1, 'Andar en bici', 1, null, 2400, false, null, null),
  ('Caminata', 1, 'Caminata a paso vivo', 1, null, 1800, false, null, null),
  ('Partido de vóley', 1, 'Jugar al vóley', 1, null, 2700, false, null, null);

insert into public.exercises (trainer_id, name)
select p.id, i.exercise from public.profiles p cross join (select distinct exercise from new_items) i
where p.role = 'trainer'
on conflict (trainer_id, name) do nothing;

with created as (
  insert into public.routines
    (trainer_id, name, description, duration, intensity, rest_seconds, warmup, circuit, switch_seconds)
  select p.id, n.name, n.description, n.duration, n.intensity, n.rest_seconds, n.warmup,
         c.name is not null, c.switch_seconds
  from public.profiles p cross join new_routines n
  left join new_circuits c on c.name = n.name
  where p.role = 'trainer'
    and not exists (select 1 from public.routines r where r.trainer_id = p.id and r.name = n.name)
  returning id, trainer_id, name
)
insert into public.routine_exercises
  (routine_id, exercise_id, position, sets, reps, seconds, per_side, note, load)
select c.id, e.id, i.pos, i.sets, i.reps, i.secs, i.per_side, i.note, i.load
from created c
join new_items i on i.routine = c.name
join public.exercises e on e.trainer_id = c.trainer_id and e.name = i.exercise;

-- Momento del día sugerido. Solo a las que todavía no tienen uno: no pisa lo que elija el entrenador.
update public.routines r set moment = m.moment
from (values
  ('Mañana de 30 minutos', 'morning'),
  ('Cinco con técnica', 'morning'),
  ('Circuito con step', 'morning'),
  ('Circuito para arrancar', 'morning'),
  ('Circuito cuerpo completo', 'morning'),
  ('Circuito cardio sin saltos', 'morning'),
  ('Circuito con step suave', 'morning'),
  ('Calistenia inicial', 'morning'),
  ('Cuerpo completo', 'morning'),
  ('Bajo impacto', 'morning'),
  ('Piernas y glúteos', 'morning'),
  ('Tren superior', 'morning'),
  ('Core y estabilidad', 'morning'),
  ('Reconocimiento Fénix', 'morning'),
  ('Pausa activa de 5 minutos', 'afternoon'),
  ('Movilidad', 'afternoon'),
  ('Bici con los chicos', 'evening'),
  ('Caminata', 'evening'),
  ('Partido de vóley', 'evening'),
  ('Circuito vóley', 'evening'),
  ('Vóley', 'evening')
) as m(name, moment)
where r.name = m.name and r.moment is null;

drop table new_items;
drop table new_routines;
drop table new_circuits;

insert into public.habits (trainer_id, name, position)
select p.id, h.name, h.position
from public.profiles p
cross join (values
  (1, 'Tomé agua durante el día'),
  (2, 'Dormí lo suficiente'),
  (3, 'Caminé o me moví al menos 30 minutos'),
  (4, 'Comí frutas o verduras'),
  (5, 'Estiré unos minutos'),
  (6, 'Dejé las pantallas antes de dormir'),
  (0, 'Me levanté a la hora que me propuse')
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
  ('Círculos de hombros', 'Con los brazos sueltos, hacé círculos grandes y lentos con los hombros, hacia atrás y después hacia adelante.'),
  ('Sentadilla goblet', 'Sostené una mancuerna contra el pecho con las dos manos. Bajá en sentadilla con la espalda derecha y los codos por dentro de las rodillas, y subí empujando el piso.'),
  ('Peso muerto rumano', 'De pie con el peso adelante de los muslos y las rodillas apenas dobladas. Llevá la cadera hacia atrás con la espalda derecha, bajando el peso pegado a las piernas, y volvé apretando los glúteos.'),
  ('Remo con mancuerna', 'Apoyá una mano y la rodilla del mismo lado en un banco o silla firme, con la espalda paralela al piso. Con la otra mano, llevá la mancuerna hacia la cadera y bajá despacio.'),
  ('Press de pecho en el suelo', 'Boca arriba con las rodillas dobladas y una mancuerna en cada mano. Empujá hacia arriba hasta estirar los brazos y bajá hasta que los codos toquen el piso.'),
  ('Press Pallof', 'De costado a una banda sujeta a la altura del pecho, agarrala con las dos manos. Estirá los brazos al frente sin dejar que el cuerpo gire, sostené un segundo y volvé.'),
  ('Toques rápidos al step', 'De frente al step, tocá el borde de arriba con la punta de un pie y cambiá al otro, cada vez más rápido. Mové los brazos como al trotar.'),
  ('Saltos abriendo y cerrando en el step', 'Parado sobre el step, saltá abriendo las piernas para caer a los costados, en el piso, y volvé arriba juntándolas. Caé suave, con las rodillas flexionadas. Sin salto: bajá un pie por vez.'),
  ('Bajar del step a sentadilla', 'Parado sobre el step, bajá hacia atrás o al costado y hacé una sentadilla en el piso. Volvé a subir apoyando todo el pie.'),
  ('Paso lateral sobre el step', 'De costado al step, subí un pie, después el otro y bajá por el otro lado. Volvé igual. Mirá dónde pisás antes de apurarte.'),
  ('Zancada cruzada con step', 'Con un pie apoyado en el step, llevá la otra pierna atrás en zancada y cambiá de pierna, alternando. Rodilla de adelante apuntando al pie.'),
  ('Subir y bajar del step', 'Subí un pie y después el otro apoyando toda la planta, y bajá de a uno. Cambiá la pierna que sube primero a mitad del tiempo.'),
  ('Toques alternados al step', 'De frente al step, apoyá la punta de un pie arriba, volvé y cambiá. Con calma y la espalda derecha.'),
  ('Paso al costado', 'Dá un paso hacia un lado, juntá el otro pie y volvé. Sumá los brazos para subir el ritmo.'),
  ('Boxeo al aire', 'Pies separados y rodillas apenas flexionadas. Tirá golpes al frente alternando los brazos, sin trabar los codos.'),
  ('Talones a la cola', 'Caminando en el lugar, llevá el talón hacia atrás y arriba, alternando las piernas.'),
  ('Rodilla al codo de pie', 'De pie, subí una rodilla y acercale el codo contrario. Volvé y alterná.'),
  ('Escaladores', 'En posición de flexión, llevá una rodilla hacia el pecho y cambiá de pierna. Más lento es más fácil, o apoyá las manos en un banco.'),
  ('Burpee', 'De pie, apoyá las manos en el piso y llevá los pies atrás hasta quedar en plancha, con el cuerpo en línea recta. Volvé los pies hacia las manos y subí, con un salto suave si podés. Bajá con control, sin tirarte al piso. Versión fácil: un pie por vez, sin salto y sin flexión.'),
  ('Sentadilla con pausa y salto', 'Bajá en sentadilla y quedate quieto un segundo abajo, con la espalda derecha. Subí con un salto y caé suave, con las rodillas flexionadas. Sin salto: subí empujando con los talones y terminá en puntas de pie.'),
  ('Desplazamiento lateral', 'En posición baja, dá pasos laterales rápidos sin cruzar los pies, tocá un punto y volvé para el otro lado.')
,
  ('Andar en bici', 'Pedaleá a un ritmo en el que puedas conversar. Ajustá el asiento para que la rodilla quede apenas flexionada abajo, y usá casco.'),
  ('Caminata a paso vivo', 'Caminá con la espalda derecha y los brazos sueltos, a un paso en el que puedas hablar pero no cantar. Calzado cómodo.'),
  ('Jugar al vóley', 'Entrá en calor antes de saltar y cuidá los hombros: si algo molesta, jugá más suave o descansá un rato.')
) as h(name, how)
where e.name = h.name and e.instructions is null;
