import { useEffect, useState } from 'react';
import { appToday, appTodayLabel } from '../../lib/date';
import { loadRoutines, MOODS, setKey, type Item, type Routine } from './api';
import { useWorkout } from './useWorkout';

const STORAGE_KEY = 'ultima-rutina';

/** La fecha de hoy, actualizada si la app vuelve a primer plano otro día. */
function useToday() {
  const [date, setDate] = useState(appToday);
  useEffect(() => {
    const refresh = () => setDate(appToday());
    document.addEventListener('visibilitychange', refresh);
    return () => document.removeEventListener('visibilitychange', refresh);
  }, []);
  return date;
}

export function Today({ blockedReason }: { blockedReason: string | null }) {
  const date = useToday();
  const [routines, setRoutines] = useState<Routine[]>();
  const [selected, setSelected] = useState(() => localStorage.getItem(STORAGE_KEY));
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    loadRoutines().then(setRoutines, () => setFailed(true));
  }, [date]);

  if (failed) return <p className="notice">No pudimos cargar tus rutinas. Revisá la conexión y volvé a abrir la app.</p>;
  if (!routines) return <p className="center muted">Cargando…</p>;

  const routine = routines.find((r) => r.id === selected) ?? routines[0];

  function choose(id: string) {
    setSelected(id);
    localStorage.setItem(STORAGE_KEY, id);
  }

  return (
    <main>
      <h1>Hoy</h1>
      <p className="muted date">{appTodayLabel()}</p>
      {blockedReason && <p className="notice">{blockedReason}</p>}

      {!routine ? (
        <p>Todavía no tenés rutinas asignadas. Tu entrenador te las va a cargar.</p>
      ) : (
        <>
          <div className="tabs" role="group" aria-label="Rutina">
            {routines.map((r) => (
              <button key={r.id} aria-pressed={r.id === routine.id} onClick={() => choose(r.id)}>
                {r.name}
              </button>
            ))}
          </div>
          <Workout key={`${routine.id}:${date}`} routine={routine} date={date} blocked={blockedReason !== null} />
        </>
      )}
    </main>
  );
}

function Workout({ routine, date, blocked }: { routine: Routine; date: string; blocked: boolean }) {
  const { workout, error, toggleSet, setMood } = useWorkout(routine.id, date);

  return (
    <>
      {error && (
        <p className="error" role="alert">
          {error}
        </p>
      )}
      <ul className="exercises">
        {routine.items.map((item) => (
          <Exercise
            key={item.id}
            item={item}
            done={workout?.done}
            disabled={blocked || !workout}
            onToggle={(n) => toggleSet(item.id, n)}
          />
        ))}
      </ul>

      <section className="mood">
        <h2>¿Cómo te sentiste?</h2>
        <div className="moods">
          {MOODS.map((mood) => (
            <button
              key={mood.value}
              aria-pressed={workout?.mood === mood.value}
              disabled={blocked || !workout?.done.size}
              onClick={() => setMood(mood.value)}
            >
              {mood.label}
            </button>
          ))}
        </div>
        {!blocked && !workout?.done.size && <p className="muted">Marcá al menos una serie para elegir.</p>}
      </section>
    </>
  );
}

type ExerciseProps = {
  item: Item;
  done: Set<string> | undefined;
  disabled: boolean;
  onToggle: (setNumber: number) => void;
};

function Exercise({ item, done, disabled, onToggle }: ExerciseProps) {
  const sets = Array.from({ length: item.sets }, (_, i) => i + 1);
  const complete = sets.every((n) => done?.has(setKey(item.id, n)));

  return (
    <li className={complete ? 'exercise complete' : 'exercise'}>
      <h2>{item.name}</h2>
      <p className="target">
        {item.sets} x {item.reps ?? `${item.seconds} s`}
        {item.perSide && <small> por pierna</small>}
      </p>
      {item.note && <p className="muted">{item.note}</p>}
      <div className="sets">
        {sets.map((n) => {
          const marked = done?.has(setKey(item.id, n)) ?? false;
          return (
            <button
              key={n}
              aria-pressed={marked}
              aria-label={`${item.name}, serie ${n}`}
              disabled={disabled}
              onClick={() => onToggle(n)}
            >
              {marked ? '✓' : n}
            </button>
          );
        })}
      </div>
    </li>
  );
}
