-- El entrenador puede corregir el nombre de sus alumnos.
-- La única columna editable de profiles sigue siendo full_name.
create policy "entrenador corrige el nombre" on public.profiles for update to authenticated
using (private.is_trainer_of(id)) with check (private.is_trainer_of(id));
