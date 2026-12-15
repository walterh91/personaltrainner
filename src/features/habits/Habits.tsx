import { useCallback, useState } from 'react';
import { Meter } from '../../components/Meter';
import { appTodayLabel } from '../../lib/date';
import { useLoad } from '../../lib/useLoad';
import { loadHabits, setHabitDone } from './api';

export function Habits({ userId, canStore }: { userId: string; canStore: boolean }) {
  const load = useCallback(() => loadHabits(userId), [userId]);
  const { data, failed, reload } = useLoad(load);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  if (failed) return <p className="notice">No pudimos cargar tus hábitos. Revisá la conexión.</p>;
  if (!data) return <p className="center muted">Cargando…</p>;

  async function toggle(id: string, done: boolean) {
    setBusy(true);
    setError('');
    try {
      await setHabitDone(id, done);
    } catch {
      setError('No se guardó. Probá de nuevo.');
    }
    await reload();
    setBusy(false);
  }

  return (
    <main>
      <header className="hero">
        <h1>Hábitos</h1>
        <p>{appTodayLabel()}</p>
      </header>
      {!canStore && <p className="notice">Falta la autorización de tus padres para guardar datos.</p>}
      {data.length === 0 ? (
        <p>Tu entrenador todavía no cargó hábitos.</p>
      ) : (
        <>
          <p>Marcá lo que hiciste hoy.</p>
          {error && (
            <p className="error" role="alert">
              {error}
            </p>
          )}
          <ul className="list">
            {data.map((habit) => (
              <li key={habit.id}>
                <button
                  className="habit"
                  aria-pressed={habit.doneToday}
                  disabled={busy || !canStore}
                  onClick={() => toggle(habit.id, !habit.doneToday)}
                >
                  <span className="inline">
                    <span>
                      {habit.doneToday ? '✓ ' : ''}
                      {habit.name}
                    </span>
                    <small>{habit.weekDays} de 7</small>
                  </span>
                  <Meter filled={habit.weekDays} />
                </button>
              </li>
            ))}
          </ul>
          <p className="muted">El número es cuántos días lo cumpliste esta semana.</p>
        </>
      )}
    </main>
  );
}
