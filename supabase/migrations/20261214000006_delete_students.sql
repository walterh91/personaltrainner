-- Permite borrar un alumno. "recorded_by" apunta al propio perfil cuando el
-- consentimiento lo dio el alumno, y la referencia se revisaba antes de que la
-- cascada llegara a borrar el consentimiento. Ahora se revisa al confirmar.
alter table public.consents alter constraint consents_recorded_by_fkey deferrable initially deferred;
alter table public.medical_clearances alter constraint medical_clearances_recorded_by_fkey deferrable initially deferred;
