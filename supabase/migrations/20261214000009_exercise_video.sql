-- Enlace opcional a un video de cómo se hace el ejercicio.
alter table public.exercises add column video_url text check (video_url ~ '^https://');
grant update (video_url) on public.exercises to authenticated;
