import { useState } from 'react';
import type { Item, Routine } from './api';
import { useTimer } from './useTimer';

const PREP_SECONDS = 5;

type Props = {
  routine: Routine;
  isDone: (itemId: string, round: number) => boolean;
  disabled: boolean;
  onDone: (item: Item, round: number) => void;
};

/**
 * Guía el circuito a pantalla completa: preparación, trabajo, cambio y pausa
 * entre vueltas. Cada estación terminada queda marcada como la serie de esa vuelta.
 */
export function CircuitPlayer({ routine, isDone, disabled, onDone }: Props) {
  const rounds = Math.max(0, ...routine.items.map((i) => i.sets));
  const steps = Array.from({ length: rounds }, (_, r) => r + 1).flatMap((round) =>
    routine.items.filter((item) => item.sets >= round).map((item) => ({ item, round })),
  );
  /** Estación actual; null: cerrado. */
  const [index, setIndex] = useState<number | null>(null);

  const clock = useTimer((ended) => {
    if (index === null) return;
    if (ended.kind === 'work') finish(index);
    else work(index);
  });

  function work(at: number) {
    const { item } = steps[at];
    // los de repeticiones no tienen reloj: se avanza con "Listo"
    if (item.seconds) clock.start('work', item.seconds, item.id, item.name);
    else clock.stop();
  }

  /** Pasa a una estación, con la pausa que corresponda antes. */
  function go(at: number, wait: number, kind: 'prep' | 'rest') {
    setIndex(at);
    if (at >= steps.length) return clock.stop();
    if (wait > 0) clock.start(kind, wait, steps[at].item.id, kind === 'rest' ? 'Pausa' : 'Preparate');
    else work(at);
  }

  function next(from: number) {
    const newRound = steps[from + 1] && steps[from + 1].round !== steps[from].round;
    if (newRound) go(from + 1, routine.restSeconds ?? 60, 'rest');
    else go(from + 1, routine.switchSeconds ?? 10, 'prep');
  }

  function finish(at: number) {
    onDone(steps[at].item, steps[at].round);
    next(at);
  }

  const firstPending = steps.findIndex((s) => !isDone(s.item.id, s.round));
  const started = steps.some((s) => isDone(s.item.id, s.round));

  function close() {
    clock.stop();
    setIndex(null);
  }

  const step = index === null ? undefined : steps[index];
  const resting = clock.timer !== null && clock.timer.kind !== 'work';
  const paused = clock.timer?.pausedAt !== undefined;
  const time = `${Math.floor(clock.remaining / 60)}:${String(clock.remaining % 60).padStart(2, '0')}`;

  return (
    <>
      <div className="circuit-card">
        <p>
          Circuito de {routine.items.length} ejercicios, {rounds} vueltas. {routine.switchSeconds ?? 10} s para
          cambiar y {routine.restSeconds ?? 60} s de pausa entre vueltas.
        </p>
        {firstPending >= 0 && (
          <button
            className="primary"
            disabled={disabled}
            onClick={() => go(firstPending, PREP_SECONDS, 'prep')}
          >
            {started ? 'Seguir el circuito' : 'Empezar el circuito'}
          </button>
        )}
      </div>

      {index !== null && (
        <div
          className={`player ${resting ? 'resting' : ''}`}
          role="dialog"
          aria-modal="true"
          aria-label="Circuito"
        >
          {step ? (
            <>
              <p>
                Vuelta {step.round} de {rounds}
              </p>
              <p className="phase">
                {paused ? 'En pausa' : clock.timer?.kind === 'rest' ? 'Pausa. Después viene' : resting ? 'Preparate para' : 'Ahora'}
              </p>
              <h2>{step.item.name}</h2>
              <strong>{clock.timer ? time : step.item.reps}</strong>
              {!clock.timer && <p>repeticiones</p>}
              {step.item.perSide && <p>Por lado</p>}
              {step.item.note && <p>{step.item.note}</p>}
              <div className="player-actions">
                {!clock.timer ? (
                  <button className="main" onClick={() => finish(index)}>
                    Listo
                  </button>
                ) : (
                  <button className="main" onClick={paused ? clock.resume : clock.pause}>
                    {paused ? 'Seguir' : 'Pausar'}
                  </button>
                )}
                <button onClick={() => (resting ? work(index) : next(index))}>
                  {resting ? 'Empezar ya' : 'Saltear'}
                </button>
                <button onClick={close}>Salir</button>
              </div>
            </>
          ) : (
            <>
              <h2>¡Terminaste el circuito!</h2>
              <p>Contá abajo cómo te sentiste.</p>
              <div className="player-actions">
                <button className="main" onClick={close}>
                  Volver
                </button>
              </div>
            </>
          )}
        </div>
      )}
    </>
  );
}
