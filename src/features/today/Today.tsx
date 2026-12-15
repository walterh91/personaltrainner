import { useEffect, useState } from 'react';
import { appToday, appTodayLabel } from '../../lib/date';
import { loadRoutines, MOODS, setKey, type Item, type Routine } from './api';
import { useTimer } from './useTimer';
import { useWorkout } from './useWorkout';

const STORAGE_KEY = 'ultima-rutina';
const REST_KEY = 'descanso';
const REST_OPTIONS = [30, 60, 90, 0];
const PREP_SECONDS = 5;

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
      <header className="hero">
        <h1>Hoy</h1>
        <p>{appTodayLabel()}</p>
      </header>
      {blockedReason && <p className="notice">{blockedReason}</p>}

      {!routine ? (
        <p>Todavía no tenés rutinas asignadas. Tu entrenador te las va a cargar.</p>
      ) : (
        <>
          <div className="chips" role="group" aria-label="Rutina">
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
  const [rest, setRest] = useState(() => Number(localStorage.getItem(REST_KEY) ?? 60));

  const isDone = (itemId: string, n: number) => workout?.done.has(setKey(itemId, n)) ?? false;
  const total = routine.items.reduce((sum, i) => sum + i.sets, 0);
  // se cuenta sobre la rutina actual: una marca vieja de un ejercicio quitado no suma
  const count = routine.items.reduce(
    (sum, i) => sum + Array.from({ length: i.sets }, (_, n) => n + 1).filter((n) => isDone(i.id, n)).length,
    0,
  );

  /** Marca o desmarca, y al marcar arranca el descanso si quedan series. */
  function mark(item: Item, n: number) {
    const marking = !isDone(item.id, n);
    toggleSet(item.id, n);
    if (!marking) return;
    if (rest > 0 && (workout?.done.size ?? 0) + 1 < total) clock.start('rest', rest, item.id, 'Descanso');
    else clock.stop();
  }

  const clock = useTimer((ended) => {
    const item = routine.items.find((i) => i.id === ended.itemId);
    if (!item?.seconds) return;
    if (ended.kind === 'prep') clock.start('work', item.seconds, item.id, item.name);
    if (ended.kind === 'work') {
      const next = Array.from({ length: item.sets }, (_, i) => i + 1).find((n) => !isDone(item.id, n));
      if (next) mark(item, next);
    }
  });

  function chooseRest(seconds: number) {
    setRest(seconds);
    localStorage.setItem(REST_KEY, String(seconds));
  }

  return (
    <>
      {error && (
        <p className="error" role="alert">
          {error}
        </p>
      )}
      <div className={count === total && total > 0 ? 'progress full' : 'progress'}>
        <p>
          <span>{count === total && total > 0 ? '¡Rutina completa!' : 'Tu avance'}</span>
          <span>
            {count} de {total} series
          </span>
        </p>
        <div className="bar" aria-hidden="true">
          <span style={{ width: `${total ? (count / total) * 100 : 0}%` }} />
        </div>
      </div>
      <label className="rest">
        Descanso entre series
        <select value={rest} onChange={(e) => chooseRest(Number(e.target.value))}>
          {REST_OPTIONS.map((s) => (
            <option key={s} value={s}>
              {s ? `${s} s` : 'Sin descanso'}
            </option>
          ))}
        </select>
      </label>
      <ul className="exercises">
        {routine.items.map((item) => (
          <Exercise
            key={item.id}
            item={item}
            done={workout?.done}
            disabled={blocked || !workout}
            onToggle={(n) => mark(item, n)}
            onStart={() => clock.start('prep', PREP_SECONDS, item.id, `Preparate: ${item.name}`)}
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

      {clock.timer && (
        <>
          <div className="timer-space" />
          <div className={`timer ${clock.timer.kind}`} role="timer">
            <div>
              <span>{clock.timer.label}</span>
              <strong>
                {Math.floor(clock.remaining / 60)}:{String(clock.remaining % 60).padStart(2, '0')}
              </strong>
            </div>
            {clock.timer.kind === 'rest' && <button onClick={() => clock.extend(15)}>+15 s</button>}
            <button onClick={clock.stop}>{clock.timer.kind === 'rest' ? 'Saltar' : 'Cancelar'}</button>
          </div>
        </>
      )}
    </>
  );
}

type ExerciseProps = {
  item: Item;
  done: Set<string> | undefined;
  disabled: boolean;
  onToggle: (setNumber: number) => void;
  onStart: () => void;
};

function Exercise({ item, done, disabled, onToggle, onStart }: ExerciseProps) {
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
      {(item.instructions || item.videoUrl) && (
        <details className="how">
          <summary>¿Cómo se hace?</summary>
          {item.instructions && <p>{item.instructions}</p>}
          {item.videoUrl && (
            <p>
              <a href={item.videoUrl} target="_blank" rel="noopener noreferrer">
                Ver video
              </a>
            </p>
          )}
          <p className="muted">Si sentís dolor, pará y avisale a tu entrenador.</p>
        </details>
      )}
      {item.seconds !== null && !complete && (
        <button className="wide" disabled={disabled} onClick={onStart}>
          ▶ Cronometrar {item.seconds} s
        </button>
      )}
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
