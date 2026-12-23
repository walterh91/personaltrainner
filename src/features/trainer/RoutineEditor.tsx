import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { useLoad } from '../../lib/useLoad';
import { MOMENTS } from '../today/api';
import { loadRoutine, saveRoutine, setRoutineStatus, STATUS_LABEL, type DraftItem, type RoutineDraft, type RoutineStatus } from './api';

export function RoutineEditor({ id }: { id: string }) {
  const load = useCallback(() => loadRoutine(id), [id]);
  const { data, failed, reload } = useLoad(load);
  // cambia después de cada guardado para rearmar el formulario con lo que quedó en la base
  const [version, setVersion] = useState(0);

  if (failed) return <p className="notice">No pudimos cargar la rutina.</p>;
  if (!data) return <p className="center muted">Cargando…</p>;

  const refresh = async () => {
    await reload();
    setVersion((v) => v + 1);
  };

  return <Form key={version} id={id} routine={data} onSaved={refresh} saved={version > 0} />;
}

type FormProps = {
  id: string;
  routine: Awaited<ReturnType<typeof loadRoutine>>;
  saved: boolean;
  onSaved: () => Promise<void>;
};

const emptyItem = (circuit: boolean): DraftItem => ({
  // no usar crypto.randomUUID: no existe al probar por http en la red local
  key: `nuevo-${Date.now()}-${Math.random()}`,
  id: null,
  exercise: '',
  sets: '3',
  unit: circuit ? 'seconds' : 'reps',
  amount: circuit ? '30' : '',
  perSide: false,
  note: '',
  load: '',
});

function Form({ id, routine, saved, onSaved }: FormProps) {
  const [fields, setFields] = useState<RoutineDraft>(routine.fields);
  const [items, setItems] = useState(routine.items);
  const [dirty, setDirty] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!dirty) return;
    const warn = (event: BeforeUnloadEvent) => event.preventDefault();
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [dirty]);

  function edit(next: DraftItem[]) {
    setItems(next);
    setDirty(true);
  }
  const change = (index: number, patch: Partial<DraftItem>) =>
    edit(items.map((item, i) => (i === index ? { ...item, ...patch } : item)));

  const field = (key: Exclude<keyof RoutineDraft, 'circuit' | 'moment'>) => ({
    value: fields[key],
    onChange: (e: { target: { value: string } }) => {
      setFields({ ...fields, [key]: e.target.value });
      setDirty(true);
    },
  });

  function move(index: number, step: -1 | 1) {
    const next = [...items];
    [next[index], next[index + step]] = [next[index + step], next[index]];
    edit(next);
  }

  async function run(action: () => Promise<void>) {
    setBusy(true);
    setError('');
    try {
      await action();
      await onSaved();
    } catch {
      setError('No se guardó. Revisá los datos y la conexión.');
      setBusy(false);
    }
  }

  function save(event: FormEvent) {
    event.preventDefault();
    void run(() => saveRoutine(id, fields, items));
  }

  const changeStatus = (status: RoutineStatus) => run(() => setRoutineStatus(id, status));

  return (
    <>
      <a href="#/rutinas" onClick={(e) => dirty && !confirm('¿Salir sin guardar los cambios?') && e.preventDefault()}>
        ← Rutinas
      </a>
      <h1>{routine.fields.name}</h1>
      <p className="muted">
        {STATUS_LABEL[routine.status]}
        {routine.status === 'published' && ' · los cambios que guardes los ven los alumnos'}
      </p>

      <form onSubmit={save}>
        <label>
          Nombre
          <input type="text" required {...field('name')} />
        </label>
        <label>
          Objetivo y reglas (opcional)
          <textarea rows={3} {...field('description')} />
        </label>
        <label>
          Momento del día
          <select
            value={fields.moment}
            onChange={(e) => {
              setFields({ ...fields, moment: e.target.value });
              setDirty(true);
            }}
          >
            <option value="">Cualquiera</option>
            {MOMENTS.map((m) => (
              <option key={m.value} value={m.value}>
                {m.label}
              </option>
            ))}
          </select>
        </label>
        <div className="fields even">
          <label>
            Duración
            <input type="text" maxLength={30} placeholder="30 min" {...field('duration')} />
          </label>
          <label>
            Intensidad 1-10
            <input type="number" min={1} max={10} {...field('intensity')} />
          </label>
          <label>
            {fields.circuit ? 'Entre vueltas (s)' : 'Descanso (s)'}
            <input type="number" min={0} max={600} step={5} {...field('rest')} />
          </label>
        </div>
        <label className="check">
          <input
            type="checkbox"
            checked={fields.circuit}
            onChange={(e) => {
              setFields({ ...fields, circuit: e.target.checked });
              setDirty(true);
            }}
          />
          Es un circuito (un ejercicio atrás de otro, en vueltas)
        </label>
        {fields.circuit && (
          <div className="fields even">
            <label>
              Vueltas
              <input type="number" required min={1} max={20} {...field('rounds')} />
            </label>
            <label>
              Cambio de ejercicio (s)
              <input type="number" min={0} max={120} step={5} {...field('switchSeconds')} />
            </label>
          </div>
        )}
        <label>
          Calentamiento (uno por línea)
          <textarea rows={5} {...field('warmup')} />
        </label>

        <datalist id="exercise-names">
          {routine.exerciseNames.map((n) => (
            <option key={n} value={n} />
          ))}
        </datalist>

        <ol className="list">
          {items.map((item, i) => (
            <li key={item.key} className="card">
              <label>
                Ejercicio
                <input
                  type="text"
                  required
                  list="exercise-names"
                  value={item.exercise}
                  onChange={(e) => change(i, { exercise: e.target.value })}
                />
              </label>
              <div className="fields">
                {!fields.circuit && (
                  <label>
                    Series
                    <input
                      type="number"
                      required
                      min={1}
                      max={20}
                      value={item.sets}
                      onChange={(e) => change(i, { sets: e.target.value })}
                    />
                  </label>
                )}
                <label>
                  Cantidad
                  <input
                    type="number"
                    required
                    min={1}
                    max={3600}
                    value={item.amount}
                    onChange={(e) => change(i, { amount: e.target.value })}
                  />
                </label>
                <label>
                  Unidad
                  <select value={item.unit} onChange={(e) => change(i, { unit: e.target.value as DraftItem['unit'] })}>
                    <option value="reps">reps</option>
                    <option value="seconds">segundos</option>
                  </select>
                </label>
              </div>
              <label className="check">
                <input
                  type="checkbox"
                  checked={item.perSide}
                  onChange={(e) => change(i, { perSide: e.target.checked })}
                />
                Por lado
              </label>
              <label>
                Carga sugerida (opcional)
                <input
                  type="text"
                  maxLength={40}
                  placeholder="5 kg, banda, sin peso…"
                  value={item.load}
                  onChange={(e) => change(i, { load: e.target.value })}
                />
              </label>
              <label>
                Nota (opcional)
                <input type="text" value={item.note} onChange={(e) => change(i, { note: e.target.value })} />
              </label>
              <div className="inline">
                <span>
                  <button type="button" className="small" aria-label="Subir" disabled={i === 0} onClick={() => move(i, -1)}>
                    ↑
                  </button>{' '}
                  <button
                    type="button"
                    className="small"
                    aria-label="Bajar"
                    disabled={i === items.length - 1}
                    onClick={() => move(i, 1)}
                  >
                    ↓
                  </button>
                </span>
                <button type="button" className="link" onClick={() => edit(items.filter((_, j) => j !== i))}>
                  Quitar ejercicio
                </button>
              </div>
            </li>
          ))}
        </ol>

        <button type="button" className="wide" onClick={() => edit([...items, emptyItem(fields.circuit)])}>
          Agregar ejercicio
        </button>
        {error && (
          <p className="error" role="alert">
            {error}
          </p>
        )}
        {saved && !dirty && <p className="notice">Guardado.</p>}
        <button className="primary" disabled={busy || !dirty}>
          Guardar cambios
        </button>
      </form>

      <section>
        {dirty && <p className="muted">Guardá los cambios antes de publicar o archivar.</p>}
        {routine.status !== 'published' && (
          <button
            className="wide"
            disabled={busy || dirty || routine.items.length === 0}
            onClick={() => changeStatus('published')}
          >
            Publicar
          </button>
        )}
        {routine.status !== 'archived' && (
          <button
            className="wide"
            disabled={busy || dirty}
            onClick={() =>
              confirm('Los alumnos que la tengan asignada dejan de verla. ¿Archivar?') && changeStatus('archived')
            }
          >
            Archivar
          </button>
        )}
      </section>
    </>
  );
}
