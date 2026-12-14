-- Bucket privado. Cada alumno escribe en una carpeta con su id: <student_id>/<archivo>.
-- La app muestra las fotos con URLs firmadas de corta duración.

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('student-photos', 'student-photos', false, 10485760, array['image/jpeg', 'image/png', 'image/webp']);

create policy "fotos: ver" on storage.objects for select to authenticated
using (
  bucket_id = 'student-photos' and (
    (storage.foldername(name))[1] = auth.uid()::text
    or exists (
      select 1 from public.students s
      where s.profile_id::text = (storage.foldername(objects.name))[1]
        and s.trainer_id = auth.uid()
        and private.can_store_photos(s.profile_id)
    )
  )
);

create policy "fotos: subir" on storage.objects for insert to authenticated
with check (
  bucket_id = 'student-photos'
  and (storage.foldername(name))[1] = auth.uid()::text
  and private.can_store_photos(auth.uid())
);

create policy "fotos: borrar" on storage.objects for delete to authenticated
using (bucket_id = 'student-photos' and (storage.foldername(name))[1] = auth.uid()::text);
