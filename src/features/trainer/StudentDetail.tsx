import { useCallback, useState, type FormEvent } from 'react';
import { shortDate } from '../../lib/date';
import { useLoad } from '../../lib/useLoad';
import { MOODS } from '../today/api';
import { assign, loadStudent, recordClearance, recordGuardian, STATUS_LABEL, unassign } from './api';

export function StudentDetail({ id }: { id: string }) {
  const load = useCallback(() => loadStudent(id), [id]);
  const { data, failed, reload } = useLoad(load);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  if (failed) return <p className="notice">No pudimos cargar este alumno.</p>;
  if (!data) return <p className="center muted">Cargando…</p>;

  async function run(action: () => Promise<void>) {
    setBusy(true);
    setError('');
    try {
      await action();
      await reload();
    } catch {
      setError('No se guardó. Probá de nuevo.');
    }
    setBusy(false);
  }

  const first = data.weights[0];
  const last = data.weights.at(-1);

  return (
    <>
      <a href="#/alumnos">← Alumnos</a>
      <h1>{data.name}</h1>
      {error && (
        <p className="error" role="alert">
          {error}
        </p>
      )}
      {!data.hasHealthConsent && (
        <p className="notice">No dio el consentimiento de datos de salud (o lo retiró): no vas a ver sus datos.</p>
      )}

      {data.minor && (
        <section>
          <h2>Autorización de padres</h2>
          {data.guardian ? (
            <p>Registrada: {data.guardian.guardian_name}</p>
          ) : (
            <RecordForm
              label="Nombre de quien autoriza"
              button="Registrar autorización"
              warning="Registrala solo si tenés la autorización firmada."
              required
              busy={busy}
              onSave={(name) => run(() => recordGuardian(id, name))}
            />
          )}
        </section>
      )}

      {data.health?.health_conditions && (
        <section>
          <h2>Lesiones o enfermedades</h2>
          <p>{data.health.health_conditions}</p>
        </section>
      )}
      {data.clearancePending && (
        <section>
          <h2>Visto bueno médico</h2>
          <RecordForm
            label="Nota (opcional)"
            button="Marcar visto bueno"
            warning="Marcalo solo si viste el certificado médico."
            busy={busy}
            onSave={(note) => run(() => recordClearance(id, note))}
          />
        </section>
      )}

      <section>
        <h2>Esta semana</h2>
        {data.sessions.length === 0 ? (
          <p className="muted">Sin entrenos registrados.</p>
        ) : (
          <ul className="list">
            {data.sessions.map((s) => (
              <li key={s.id} className="card">
                <strong>
                  {shortDate(s.performed_on)} · {s.routine_name}
                </strong>
                <span className="muted">
                  Series: {s.set_logs.length}
                  {s.mood && ` · ${MOODS.find((m) => m.value === s.mood)!.label}`}
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section>
        <h2>Peso</h2>
        {!last ? (
          <p className="muted">Sin registros.</p>
        ) : (
          <p>
            <strong>{last.weight_kg} kg</strong> <span className="muted">({shortDate(last.measured_on)})</span>
            {first !== last && (
              <span className="muted">
                {' '}
                · antes {first.weight_kg} kg ({shortDate(first.measured_on)})
              </span>
            )}
          </p>
        )}
        {data.health?.goal && <p className="muted">Objetivo: {data.health.goal}</p>}
        {data.health?.habits && <p className="muted">Hábitos: {data.health.habits}</p>}
      </section>

      <section>
        <h2>Rutinas</h2>
        {data.assignments.length === 0 && <p className="muted">No tiene rutinas asignadas.</p>}
        <ul className="list">
          {data.assignments.map((a) => (
            <li key={a.id} className="card inline">
              <span>
                {a.routines.name}
                {a.routines.status !== 'published' && (
                  <span className="muted"> ({STATUS_LABEL[a.routines.status]}: no la ve)</span>
                )}
              </span>
              <button className="link" disabled={busy} onClick={() => run(() => unassign(a.id))}>
                Quitar
              </button>
            </li>
          ))}
        </ul>
        {data.available.length > 0 ? (
          <label>
            Asignar rutina
            <select value="" disabled={busy} onChange={(e) => run(() => assign(id, e.target.value))}>
              <option value="" disabled>
                Elegir…
              </option>
              {data.available.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.name}
                </option>
              ))}
            </select>
          </label>
        ) : (
          <p className="muted">
            No quedan rutinas publicadas para asignar. <a href="#/rutinas">Ver rutinas</a>
          </p>
        )}
      </section>
    </>
  );
}

type RecordFormProps = {
  label: string;
  button: string;
  warning: string;
  required?: boolean;
  busy: boolean;
  onSave: (text: string) => void;
};

function RecordForm({ label, button, warning, required, busy, onSave }: RecordFormProps) {
  const [text, setText] = useState('');

  function submit(event: FormEvent) {
    event.preventDefault();
    if (required && !text.trim()) return;
    onSave(text);
  }

  return (
    <form onSubmit={submit}>
      <p className="muted">{warning}</p>
      <label>
        {label}
        <input type="text" required={required} value={text} onChange={(e) => setText(e.target.value)} />
      </label>
      <button className="primary" disabled={busy}>
        {button}
      </button>
    </form>
  );
}
