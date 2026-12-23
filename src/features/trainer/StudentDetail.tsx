import { useCallback, useState, type FormEvent } from 'react';
import { appToday, shortDate } from '../../lib/date';
import { useLoad } from '../../lib/useLoad';
import { MetricsComparison, PhotoComparison } from '../progress/Comparison';
import { MOODS } from '../today/api';
import {
  assign,
  deleteStudent,
  loadStudent,
  recordClearance,
  recordGuardian,
  STATUS_LABEL,
  unassign,
  updateStudent,
} from './api';

/** El mayor peso usado en cada ejercicio de un entreno. */
function maxWeights(logs: { exercise_name: string; weight_kg: number | null }[]) {
  const max = new Map<string, number>();
  for (const { exercise_name: name, weight_kg: weight } of logs) {
    if (weight !== null) max.set(name, Math.max(weight, max.get(name) ?? 0));
  }
  return [...max];
}

export function StudentDetail({ id, selfId }: { id: string; selfId: string }) {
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
                {maxWeights(s.set_logs).map(([name, weight]) => (
                  <span key={name} className="inline">
                    <span>{name}</span>
                    <strong>{weight} kg</strong>
                  </span>
                ))}
              </li>
            ))}
          </ul>
        )}
      </section>

      {data.hasHealthConsent && data.habits.length > 0 && (
        <section>
          <h2>Hábitos esta semana</h2>
          <ul className="list">
            {data.habits.map((h) => (
              <li key={h.id} className="card inline">
                <span>{h.name}</span>
                <strong>{h.weekDays} de 7</strong>
              </li>
            ))}
          </ul>
        </section>
      )}

      <section>
        <h2>Progreso</h2>
        <MetricsComparison measurements={data.measurements} />
        <PhotoComparison photos={data.photos} />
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

      <EditStudent
        name={data.name}
        birthDate={data.birthDate}
        busy={busy}
        onSave={(name, birthDate) => run(() => updateStudent(id, name, birthDate))}
      />
      {id !== selfId && <DeleteStudent id={id} name={data.name} />}
    </>
  );
}

type EditStudentProps = {
  name: string;
  birthDate: string;
  busy: boolean;
  onSave: (name: string, birthDate: string) => void;
};

function EditStudent({ name, birthDate, busy, onSave }: EditStudentProps) {
  const [newName, setNewName] = useState(name);
  const [newDate, setNewDate] = useState(birthDate);

  function submit(event: FormEvent) {
    event.preventDefault();
    if (newName.trim()) onSave(newName, newDate);
  }

  return (
    <details>
      <summary>Corregir datos</summary>
      <form onSubmit={submit}>
        <label>
          Nombre
          <input type="text" required value={newName} onChange={(e) => setNewName(e.target.value)} />
        </label>
        <label>
          Fecha de nacimiento
          <input
            type="date"
            required
            min="1920-01-01"
            max={appToday()}
            value={newDate}
            onChange={(e) => setNewDate(e.target.value)}
          />
        </label>
        <button className="primary" disabled={busy || (newName === name && newDate === birthDate)}>
          Guardar datos
        </button>
      </form>
    </details>
  );
}

function DeleteStudent({ id, name }: { id: string; name: string }) {
  const [typed, setTyped] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const confirmed = typed.trim().toLowerCase() === name.trim().toLowerCase();

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (!confirmed) return;
    setBusy(true);
    setError('');
    try {
      await deleteStudent(id);
      location.hash = '#/alumnos';
    } catch {
      setError('No se pudo borrar. Probá de nuevo.');
      setBusy(false);
    }
  }

  return (
    <details>
      <summary>Dar de baja</summary>
      <form onSubmit={submit}>
        <p>
          Se borran <strong>para siempre</strong> sus datos, entrenos, medidas y fotos.
        </p>
        <label>
          Para confirmar, escribí: {name}
          <input type="text" autoComplete="off" value={typed} onChange={(e) => setTyped(e.target.value)} />
        </label>
        {error && <p className="error">{error}</p>}
        <button className="danger" disabled={!confirmed || busy}>
          {busy ? 'Borrando…' : 'Borrar alumno'}
        </button>
      </form>
    </details>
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
