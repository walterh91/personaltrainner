import { useState, type FormEvent } from 'react';
import { Meter } from '../../components/Meter';
import { appToday } from '../../lib/date';
import { useLoad } from '../../lib/useLoad';
import { MOODS } from '../today/api';
import { cancelInvitation, invite, loadStudents } from './api';

export function StudentList({ trainerId }: { trainerId: string }) {
  const { data, failed, reload } = useLoad(loadStudents);
  const [error, setError] = useState('');

  if (failed) return <p className="notice">No pudimos cargar los alumnos. Revisá la conexión.</p>;
  if (!data) return <p className="center muted">Cargando…</p>;

  function cancel(id: string, email: string) {
    if (!confirm(`¿Anular la invitación de ${email}?`)) return;
    setError('');
    cancelInvitation(id).then(reload, () => setError('No se pudo anular.'));
  }

  return (
    <>
      <h1>Alumnos</h1>
      {data.students.length === 0 && <p className="muted">Todavía no tenés alumnos. Invitá al primero.</p>}
      <ul className="list">
        {data.students.map((student) => (
          <li key={student.id}>
            <a className="card" href={`#/alumnos/${student.id}`}>
              <span className="person">
                <span className="avatar" aria-hidden="true">
                  {student.name.charAt(0).toUpperCase()}
                </span>
                <strong>{student.name}</strong>
              </span>
              <Meter filled={student.week} />
              <span className="muted">
                Entrenos esta semana: {student.days}
                {student.mood && ` · ${MOODS.find((m) => m.value === student.mood)!.label}`}
              </span>
              {student.alerts.map((alert) => (
                <span key={alert} className="badge">
                  {alert}
                </span>
              ))}
            </a>
          </li>
        ))}
      </ul>

      {data.invitations.length > 0 && (
        <section>
          <h2>Invitaciones pendientes</h2>
          {error && <p className="error">{error}</p>}
          <ul className="list">
            {data.invitations.map((inv) => (
              <li key={inv.id} className="card inline">
                <span>
                  {inv.full_name}
                  <br />
                  <span className="muted">{inv.email}</span>
                </span>
                <button className="link" onClick={() => cancel(inv.id, inv.email)}>
                  Anular
                </button>
              </li>
            ))}
          </ul>
        </section>
      )}

      <InviteForm trainerId={trainerId} onInvited={reload} />
    </>
  );
}

function InviteForm({ trainerId, onInvited }: { trainerId: string; onInvited: () => void }) {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [birthDate, setBirthDate] = useState('');
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<{ ok: boolean; text: string }>();

  async function submit(event: FormEvent) {
    event.preventDefault();
    setBusy(true);
    setMessage(undefined);
    const { error } = await invite(trainerId, email, name, birthDate);
    setBusy(false);
    if (error) {
      const text = error.code === '23505' ? 'Ese email ya está invitado.' : 'No se pudo invitar. Probá de nuevo.';
      setMessage({ ok: false, text });
      return;
    }
    // La invitación no manda ningún email: el código sale cuando el alumno entra.
    setMessage({ ok: true, text: `Listo. Avisale que entre a la app con ${email.trim().toLowerCase()}.` });
    setName('');
    setEmail('');
    setBirthDate('');
    onInvited();
  }

  return (
    <section>
      <h2>Invitar alumno</h2>
      <form onSubmit={submit}>
        <label>
          Nombre
          <input type="text" required value={name} onChange={(e) => setName(e.target.value)} />
        </label>
        <label>
          Email
          <input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
        </label>
        <label>
          Fecha de nacimiento
          <input
            type="date"
            required
            min="1920-01-01"
            max={appToday()}
            value={birthDate}
            onChange={(e) => setBirthDate(e.target.value)}
          />
        </label>
        {message && <p className={message.ok ? 'notice' : 'error'}>{message.text}</p>}
        <button className="primary" disabled={busy}>
          Invitar
        </button>
      </form>
    </section>
  );
}
