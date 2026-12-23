-- Programa el reloj que llama a la función send-reminders cada minuto.
-- Se corre UNA vez en la base de la nube, después de cargar dos secretos en Vault:
--   select vault.create_secret('https://<proyecto>.supabase.co', 'project_url');
--   select vault.create_secret('<el mismo valor que CRON_SECRET de la función>', 'cron_secret');
-- Los secretos no van en el repositorio.

create extension if not exists pg_cron;
create extension if not exists pg_net;

select cron.unschedule('recordatorios') where exists (select 1 from cron.job where jobname = 'recordatorios');
select cron.schedule('recordatorios', '* * * * *', $$
  select net.http_post(
    url := (select decrypted_secret from vault.decrypted_secrets where name = 'project_url') || '/functions/v1/send-reminders',
    headers := jsonb_build_object(
      'Content-Type', 'application/json',
      'x-cron-secret', (select decrypted_secret from vault.decrypted_secrets where name = 'cron_secret')
    ),
    body := '{}'::jsonb
  )
$$);
