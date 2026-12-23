import { useEffect, useState } from 'react';
import { useLoad } from '../../lib/useLoad';
import { supabase } from '../../lib/supabase';
import { disableHere, enableHere, isEnabledHere, pushSupported, sendTest } from './push';

async function loadReminders() {
  const { data } = await supabase.from('reminders').select('id, title, body, at, enabled').order('at').throwOnError();
  return data;
}

/** Avisos del día: se activan en cada celular y cada uno se puede apagar o cambiar de hora. */
export function Reminders() {
  const { data, failed, reload } = useLoad(loadReminders);
  const [here, setHere] = useState<boolean>();
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (pushSupported()) isEnabledHere().then(setHere, () => setHere(false));
  }, []);

  if (failed) return <p className="notice">No pudimos cargar los avisos.</p>;
  if (!data) return null;

  async function run(action: () => Promise<void>, error = 'No se pudo. Probá de nuevo.') {
    setBusy(true);
    setNote('');
    try {
      await action();
    } catch {
      setNote(error);
    }
    setBusy(false);
  }

  const toggleHere = () =>
    run(async () => {
      if (here) {
        await disableHere();
        setHere(false);
      } else if ((await enableHere()) === 'enabled') {
        setHere(true);
      } else {
        setNote('El celular bloqueó los avisos. Activalos desde los ajustes del navegador para este sitio.');
      }
    });

  const test = () =>
    run(async () => {
      const sent = await sendTest();
      setNote(sent ? 'Te mandamos un aviso. Tiene que llegar en unos segundos.' : 'No se pudo mandar el aviso.');
    }, 'No se pudo mandar el aviso de prueba.');

  const change = (id: string, patch: { at?: string; enabled?: boolean }) =>
    run(async () => {
      await supabase.from('reminders').update(patch).eq('id', id).throwOnError();
      await reload();
    });

  return (
    <section className="reminders">
      <h2>Avisos</h2>
      {!pushSupported() ? (
        <p className="muted">
          Este navegador no puede mostrar avisos. En iPhone, primero agregá la app a la pantalla de inicio (Compartir,
          Agregar a inicio).
        </p>
      ) : (
        <>
          <button className={here ? 'wide' : 'primary'} disabled={busy || here === undefined} onClick={toggleHere}>
            {here ? 'Desactivar avisos en este celular' : 'Activar avisos en este celular'}
          </button>
          {here && (
            <button className="wide" disabled={busy} onClick={test}>
              Mandame un aviso de prueba
            </button>
          )}
        </>
      )}
      {note && <p role="status">{note}</p>}
      <ul className="list">
        {data.map((r) => (
          <li key={r.id} className="card reminder">
            <label className="check">
              <input
                type="checkbox"
                checked={r.enabled}
                disabled={busy}
                onChange={(e) => change(r.id, { enabled: e.target.checked })}
              />
              <span>
                <strong>{r.title}</strong>
                <br />
                <span className="muted">{r.body}</span>
              </span>
            </label>
            <input
              type="time"
              aria-label={`Hora de "${r.title}"`}
              value={r.at.slice(0, 5)}
              disabled={busy}
              onChange={(e) => e.target.value && change(r.id, { at: e.target.value })}
            />
          </li>
        ))}
      </ul>
      <p className="muted">Los avisos de agua y de entrenar no suenan si ya lo hiciste.</p>
    </section>
  );
}
