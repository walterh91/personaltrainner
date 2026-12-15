import { useCallback, useEffect, useRef, useState } from 'react';
import * as api from './api';

/**
 * Entreno del día. La pantalla responde al toque y los guardados van en fila,
 * para que dos toques seguidos no creen dos entrenos. Si algo falla, se vuelve
 * a leer lo que quedó en la base.
 */
export function useWorkout(routineId: string, date: string) {
  const [workout, setWorkout] = useState<api.Workout>();
  const [error, setError] = useState('');
  const current = useRef<api.Workout>(undefined);
  const queue = useRef(Promise.resolve());

  const show = useCallback((next: api.Workout) => {
    current.current = next;
    setWorkout(next);
  }, []);

  const reload = useCallback(
    () =>
      api.loadWorkout(routineId, date).then(show, () => setError('No pudimos cargar el entreno. Revisá la conexión.')),
    [routineId, date, show],
  );

  useEffect(() => {
    void reload();
  }, [reload]);

  function enqueue(save: () => Promise<void>) {
    setError('');
    queue.current = queue.current.then(save).catch(async () => {
      await reload();
      setError('No se guardó. Revisá la conexión y probá de nuevo.');
    });
  }

  function toggleSet(itemId: string, setNumber: number, weight: number | null) {
    const before = current.current;
    if (!before) return;
    const key = api.setKey(itemId, setNumber);
    const done = new Set(before.done);
    const marking = !done.delete(key);
    if (marking) done.add(key);
    show({ ...before, done, mood: done.size ? before.mood : null });

    enqueue(async () => {
      const sessionId = current.current!.sessionId;
      if (marking) {
        const id = sessionId ?? (await api.createSession(routineId, date));
        show({ ...current.current!, sessionId: id });
        await api.addSet(id, itemId, setNumber, weight);
      } else if (sessionId) {
        await api.removeSet(sessionId, itemId, setNumber);
        // Sin series marcadas no cuenta como entreno.
        if (current.current!.done.size === 0) {
          await api.deleteSession(sessionId);
          show({ ...current.current!, sessionId: null });
        }
      }
    });
  }

  /** Corrige el peso de las series ya marcadas hoy de un ejercicio. */
  function setWeight(itemId: string, weight: number | null) {
    enqueue(async () => {
      const sessionId = current.current!.sessionId;
      if (sessionId) await api.saveWeight(sessionId, itemId, weight);
    });
  }

  function setMood(mood: api.Mood) {
    const before = current.current;
    if (!before) return;
    show({ ...before, mood });
    enqueue(async () => {
      const sessionId = current.current!.sessionId;
      if (sessionId) await api.saveMood(sessionId, mood);
    });
  }

  return { workout, error, toggleSet, setWeight, setMood };
}
