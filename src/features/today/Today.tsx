import { useEffect, useState } from 'react';
import { appHour, appToday, appTodayLabel } from '../../lib/date';
import { CircuitPlayer } from './CircuitPlayer';
import { loadLastWeights, loadRoutines, MOMENTS, MOODS, setKey, type Item, type Moment, type Routine } from './api';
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
  const [tab, setTab] = useState<Moment | 'other'>();

  useEffect(() => {
    loadRoutines().then(setRoutines, () => setFailed(true));
  }, [date]);

  if (failed) return <p className="notice">No pudimos cargar tus rutinas. Revisá la conexión y volvé a abrir la app.</p>;
  if (!routines) return <p className="center muted">Cargando…</p>;

  // Con rutinas de varios momentos del día se muestra el que toca ahora; si no, la lista entera.
  const groups = [...MOMENTS, { value: 'other' as const, label: 'Otras' }].filter((g) =>
    routines.some((r) => (r.moment ?? 'other') === g.value),
  );
  const hour = appHour();
  const now: Moment = hour < 12 ? 'morning' : hour < 18 ? 'afternoon' : 'evening';
  const tabs = groups.length > 1;
  const shown = (groups.find((g) => g.value === tab) ?? groups.find((g) => g.value === now) ?? groups[0])?.value;
  const visible = tabs ? routines.filter((r) => (r.moment ?? 'other') === shown) : routines;
  const routine = visible.find((r) => r.id === selected) ?? visible[0];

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
          {tabs && (
            <div className="chips moments" role="group" aria-label="Momento del día">
              {groups.map((m) => (
                <button key={m.value} aria-pressed={m.value === shown} onClick={() => setTab(m.value)}>
                  {m.label}
                </button>
              ))}
            </div>
          )}
          <div className="chips" role="group" aria-label="Rutina">
            {visible.map((r) => (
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
  const { workout, error, toggleSet, setWeight, setMood } = useWorkout(routine.id, date);
  // manda el descanso de la rutina; si no tiene, el último que eligió el alumno
  const [rest, setRest] = useState(() => routine.restSeconds ?? Number(localStorage.getItem(REST_KEY) ?? 60));
  const restOptions = [...new Set([...REST_OPTIONS, rest])].sort((a, b) => (a || 999) - (b || 999));
  const [lastWeights, setLastWeights] = useState<Record<string, number>>();
  const [typed, setTyped] = useState<Record<string, string>>({});

  useEffect(() => {
    // si falla, no hay sugerencia y se puede anotar igual
    loadLastWeights().then(setLastWeights, () => setLastWeights({}));
  }, []);

  /** Lo escrito; si no, lo anotado hoy; si no, lo de la última vez. */
  const weightText = (item: Item) =>
    typed[item.id] ?? String(workout?.weights[item.id] ?? lastWeights?.[item.name] ?? '');
  const weightOf = (item: Item) => (usesWeight(item) && weightText(item) !== '' ? Number(weightText(item)) : null);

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
    toggleSet(item.id, n, weightOf(item));
    if (!marking || routine.circuit) return;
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
            {count} de {total} {routine.circuit ? 'estaciones' : 'series'}
          </span>
        </p>
        <div className="bar" aria-hidden="true">
          <span style={{ width: `${total ? (count / total) * 100 : 0}%` }} />
        </div>
      </div>
      <RoutineInfo routine={routine} />
      {routine.circuit ? (
        <CircuitPlayer
          routine={routine}
          isDone={isDone}
          disabled={blocked || !workout}
          onDone={(item, round) => !isDone(item.id, round) && mark(item, round)}
        />
      ) : (
        <label className="rest">
          Descanso entre series
          <select value={rest} onChange={(e) => chooseRest(Number(e.target.value))}>
            {restOptions.map((s) => (
              <option key={s} value={s}>
                {s ? `${s} s` : 'Sin descanso'}
              </option>
            ))}
          </select>
        </label>
      )}
      <ul className="exercises">
        {routine.items.map((item) => (
          <Exercise
            key={item.id}
            item={item}
            circuit={routine.circuit}
            done={workout?.done}
            weight={weightText(item)}
            onWeight={(value) => setTyped({ ...typed, [item.id]: value })}
            onWeightSave={() => setWeight(item.id, weightOf(item))}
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

const usesWeight = (item: Item) => /kg/i.test(item.load ?? '');

/** Datos de la sesión y entrada en calor. La lista se tilda para ir guiándose; no se guarda. */
function RoutineInfo({ routine }: { routine: Routine }) {
  const { description, duration, intensity, warmup } = routine;
  if (!description && !duration && !intensity && warmup.length === 0) return null;

  return (
    <div className="info">
      {(duration || intensity) && (
        <p className="facts">
          {duration && <span>Duración: {duration}</span>}
          {intensity && <span>Intensidad: {intensity}/10</span>}
        </p>
      )}
      {description && <p className="description">{description}</p>}
      {warmup.length > 0 && (
        <details className="warmup">
          <summary>Calentamiento</summary>
          {warmup.map((line, i) => (
            <label key={i} className="check">
              <input type="checkbox" />
              {line}
            </label>
          ))}
        </details>
      )}
    </div>
  );
}

type ExerciseProps = {
  circuit: boolean;
  weight: string;
  onWeight: (value: string) => void;
  onWeightSave: () => void;
  item: Item;
  done: Set<string> | undefined;
  disabled: boolean;
  onToggle: (setNumber: number) => void;
  onStart: () => void;
};

function Exercise({ item, circuit, done, disabled, onToggle, onStart, weight, onWeight, onWeightSave }: ExerciseProps) {
  const sets = Array.from({ length: item.sets }, (_, i) => i + 1);
  const complete = sets.every((n) => done?.has(setKey(item.id, n)));

  return (
    <li className={complete ? 'exercise complete' : 'exercise'}>
      <h2>{item.name}</h2>
      <p className="target">
        {circuit ? (item.reps ?? `${item.seconds} s`) : `${item.sets} x ${item.reps ?? `${item.seconds} s`}`}
        {item.perSide && <small> por lado</small>}
      </p>
      {item.note && <p className="muted">{item.note}</p>}
      {item.load && <p className="load">Carga sugerida: {item.load}</p>}
      {usesWeight(item) && (
        <label className="weight">
          Peso que usaste (kg)
          <input
            type="number"
            inputMode="decimal"
            min={0}
            max={500}
            step={0.5}
            disabled={disabled}
            value={weight}
            onChange={(e) => onWeight(e.target.value)}
            onBlur={onWeightSave}
          />
        </label>
      )}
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
      {!circuit && item.seconds !== null && !complete && (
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
              aria-label={`${item.name}, ${circuit ? 'vuelta' : 'serie'} ${n}`}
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
