import { useState, type FormEvent } from 'react';
import { useLoad } from '../../lib/useLoad';
import { createRoutine, loadRoutineList, STATUS_LABEL } from './api';

export function RoutineList() {
  const { data, failed } = useLoad(loadRoutineList);
  const [name, setName] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  if (failed) return <p className="notice">No pudimos cargar las rutinas. Revisá la conexión.</p>;
  if (!data) return <p className="center muted">Cargando…</p>;

  async function create(event: FormEvent) {
    event.preventDefault();
    if (!name.trim()) return;
    setBusy(true);
    setError('');
    try {
      location.hash = `#/rutinas/${await createRoutine(name)}`;
    } catch {
      setError('No se pudo crear.');
      setBusy(false);
    }
  }

  return (
    <>
      <h1>Rutinas</h1>
      <ul className="list">
        {data.map((routine) => (
          <li key={routine.id}>
            <a className="card" href={`#/rutinas/${routine.id}`}>
              <strong>{routine.name}</strong>
              <span className="muted">
                {STATUS_LABEL[routine.status]} · {routine.circuit ? 'Circuito · ' : ''}Ejercicios: {routine.routine_exercises.length}
              </span>
            </a>
          </li>
        ))}
      </ul>
      <section>
        <h2>Nueva rutina</h2>
        <form onSubmit={create}>
          <label>
            Nombre
            <input type="text" required value={name} onChange={(e) => setName(e.target.value)} />
          </label>
          {error && <p className="error">{error}</p>}
          <button className="primary" disabled={busy}>
            Crear
          </button>
        </form>
      </section>
    </>
  );
}
