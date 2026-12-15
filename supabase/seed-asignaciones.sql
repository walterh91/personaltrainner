-- DATOS DE PRUEBA: se publican dos rutinas del contenido inicial para poder asignarlas.
update public.routines set status = 'published' where name in ('Calistenia inicial', 'Bajo impacto');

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
