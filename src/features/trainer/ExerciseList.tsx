import { useState, type FormEvent } from 'react';
import { useLoad } from '../../lib/useLoad';
import { loadExercises, saveExercise } from './api';

type Exercise = Awaited<ReturnType<typeof loadExercises>>[number];

export function ExerciseList() {
  const { data, failed, reload } = useLoad(loadExercises);
  const [search, setSearch] = useState('');

  if (failed) return <p className="notice">No pudimos cargar los ejercicios. Revisá la conexión.</p>;
  if (!data) return <p className="center muted">Cargando…</p>;

  const shown = data.filter((e) => e.name.toLowerCase().includes(search.trim().toLowerCase()));

  return (
    <>
      <h1>Ejercicios</h1>
      <p className="muted">Lo que escribas acá lo ve el alumno en "¿Cómo se hace?". Se crean al armar una rutina.</p>
      <label>
        Buscar
        <input type="search" value={search} onChange={(e) => setSearch(e.target.value)} />
      </label>
      <ul className="list">
        {shown.map((exercise) => (
          <li key={exercise.id} className="card">
            <ExerciseForm exercise={exercise} onSaved={reload} />
          </li>
        ))}
      </ul>
    </>
  );
}

function ExerciseForm({ exercise, onSaved }: { exercise: Exercise; onSaved: () => Promise<void> }) {
  const [name, setName] = useState(exercise.name);
  const [instructions, setInstructions] = useState(exercise.instructions ?? '');
  const [videoUrl, setVideoUrl] = useState(exercise.video_url ?? '');
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<{ ok: boolean; text: string }>();

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (!name.trim()) return;
    setBusy(true);
    setMessage(undefined);
    const { error } = await saveExercise(exercise.id, name, instructions, videoUrl);
    if (error) {
      const text = error.code === '23505' ? 'Ya hay un ejercicio con ese nombre.' : 'No se pudo guardar.';
      setMessage({ ok: false, text });
    } else {
      await onSaved();
      setMessage({ ok: true, text: 'Guardado.' });
    }
    setBusy(false);
  }

  return (
    <details>
      <summary>
        <strong>{exercise.name}</strong>
        {!exercise.instructions && <span className="badge">Sin explicación</span>}
      </summary>
      <form onSubmit={submit}>
        <label>
          Nombre
          <input type="text" required value={name} onChange={(e) => setName(e.target.value)} />
        </label>
        <label>
          Cómo se hace
          <textarea rows={5} maxLength={1000} value={instructions} onChange={(e) => setInstructions(e.target.value)} />
        </label>
        <label>
          Enlace a un video (opcional)
          <input
            type="url"
            pattern="https://.*"
            placeholder="https://…"
            value={videoUrl}
            onChange={(e) => setVideoUrl(e.target.value)}
          />
        </label>
        {message && <p className={message.ok ? 'notice' : 'error'}>{message.text}</p>}
        <button className="primary" disabled={busy}>
          Guardar
        </button>
      </form>
    </details>
  );
}
