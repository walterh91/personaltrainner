import { useCallback, useEffect, useState } from 'react';
import { Meter } from '../../components/Meter';
import { appTodayLabel } from '../../lib/date';
import { useLoad } from '../../lib/useLoad';
import { Reminders } from '../reminders/Reminders';
import { loadHabits, loadWater, saveWater, setHabitDone, WATER_GOAL } from './api';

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
      <Water userId={userId} canStore={canStore} />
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
                    <small>
                      {habit.streak >= 2 ? `${habit.streak} días seguidos · ` : ''}
                      {habit.weekDays} de 7
                    </small>
                  </span>
                  <Meter filled={habit.weekDays} />
                </button>
              </li>
            ))}
          </ul>
          <p className="muted">El primer número es cuántos días seguidos llevás; el otro, cuántos días lo cumpliste esta semana.</p>
        </>
      )}
      <Reminders />
    </main>
  );
}

/** Vasos de hoy. Se suma de a uno; el botón de restar corrige un toque de más. */
function Water({ userId, canStore }: { userId: string; canStore: boolean }) {
  const [glasses, setGlasses] = useState<number>();
  const [error, setError] = useState(false);

  useEffect(() => {
    loadWater(userId).then(setGlasses, () => setError(true));
  }, [userId]);

  async function change(next: number) {
    const before = glasses ?? 0;
    setGlasses(next);
    setError(false);
    try {
      await saveWater(next);
    } catch {
      setGlasses(before);
      setError(true);
    }
  }

  if (glasses === undefined) return error ? <p className="error">No pudimos cargar el agua.</p> : null;

  return (
    <section className={glasses >= WATER_GOAL ? 'water full' : 'water'}>
      <div>
        <h2>Agua</h2>
        <p>
          <strong>{glasses}</strong> de {WATER_GOAL} vasos
        </p>
        <p className="muted">{glasses >= WATER_GOAL ? '¡Meta cumplida!' : 'Cada vaso es de unos 250 ml.'}</p>
      </div>
      <div className="water-buttons">
        <button aria-label="Quitar un vaso" disabled={!canStore || glasses <= 0} onClick={() => change(glasses - 1)}>
          −
        </button>
        <button className="primary" aria-label="Sumar un vaso" disabled={!canStore || glasses >= 30} onClick={() => change(glasses + 1)}>
          +
        </button>
      </div>
      {error && (
        <p className="error" role="alert">
          No se guardó. Probá de nuevo.
        </p>
      )}
    </section>
  );
}
