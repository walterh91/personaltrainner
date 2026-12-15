import { useState, type FormEvent } from 'react';
import { useLoad } from '../../lib/useLoad';
import { addHabit, loadAllHabits, setHabitArchived } from '../habits/api';

export function HabitList() {
  const { data, failed, reload } = useLoad(loadAllHabits);
  const [name, setName] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  if (failed) return <p className="notice">No pudimos cargar los hábitos. Revisá la conexión.</p>;
  if (!data) return <p className="center muted">Cargando…</p>;

  async function add(event: FormEvent) {
    event.preventDefault();
    if (!name.trim()) return;
    setBusy(true);
    setError('');
    const { error } = await addHabit(name, Math.max(0, ...data!.map((h) => h.position)) + 1);
    if (error) setError(error.code === '23505' ? 'Ese hábito ya está en la lista.' : 'No se pudo agregar.');
    else {
      setName('');
      await reload();
    }
    setBusy(false);
  }

  async function archive(id: string, archived: boolean) {
    setBusy(true);
    setError('');
    try {
      await setHabitArchived(id, archived);
      await reload();
    } catch {
      setError('No se guardó. Probá de nuevo.');
    }
    setBusy(false);
  }

  return (
    <>
      <h1>Hábitos</h1>
      <p className="muted">Todos tus alumnos ven la misma lista.</p>
      {error && <p className="error">{error}</p>}
      <ul className="list">
        {data.map((habit) => (
          <li key={habit.id} className="card inline">
            <span className={habit.archived ? 'muted' : undefined}>
              {habit.name}
              {habit.archived && ' (oculto)'}
            </span>
            <button className="link" disabled={busy} onClick={() => archive(habit.id, !habit.archived)}>
              {habit.archived ? 'Mostrar' : 'Ocultar'}
            </button>
          </li>
        ))}
      </ul>
      <section>
        <h2>Nuevo hábito</h2>
        <form onSubmit={add}>
          <label>
            Nombre
            <input type="text" required maxLength={80} value={name} onChange={(e) => setName(e.target.value)} />
          </label>
          <button className="primary" disabled={busy}>
            Agregar
          </button>
        </form>
      </section>
    </>
  );
}
