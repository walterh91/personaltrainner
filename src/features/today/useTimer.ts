import { useEffect, useRef, useState } from 'react';

export type Timer = {
  /** prep: cuenta antes de arrancar; work: ejercicio por tiempo; rest: descanso. */
  kind: 'prep' | 'work' | 'rest';
  itemId: string;
  label: string;
  endsAt: number;
  pausedAt?: number;
};

let audio: AudioContext | undefined;

// El navegador solo deja sonar si el audio se habilitó con un toque.
function unlockAudio() {
  audio ??= new AudioContext();
  void audio.resume();
}

function alertUser(beeps: number) {
  navigator.vibrate?.(Array(beeps).fill([200, 100]).flat()); // iPhone no vibra
  if (!audio) return;
  for (let i = 0; i < beeps; i++) {
    const tone = audio.createOscillator();
    const gain = audio.createGain();
    tone.frequency.value = 880;
    gain.gain.value = 0.3;
    tone.connect(gain).connect(audio.destination);
    tone.start(audio.currentTime + i * 0.3);
    tone.stop(audio.currentTime + i * 0.3 + 0.18);
  }
}

/** Una sola cuenta regresiva a la vez. Cuenta contra el reloj, no por ticks. */
export function useTimer(onDone: (timer: Timer) => void) {
  const [timer, setTimer] = useState<Timer | null>(null);
  const [now, setNow] = useState(() => Date.now());
  const done = useRef(onDone);
  done.current = onDone;

  const active = timer !== null && timer.pausedAt === undefined;

  useEffect(() => {
    if (!active) return;
    const tick = setInterval(() => setNow(Date.now()), 200);
    // que no se apague la pantalla mientras cuenta
    const lock = navigator.wakeLock?.request('screen').catch(() => null);
    return () => {
      clearInterval(tick);
      void lock?.then((l) => l?.release());
    };
  }, [active]);

  useEffect(() => {
    if (!timer || timer.pausedAt !== undefined || now < timer.endsAt) return;
    setTimer(null);
    alertUser(timer.kind === 'prep' ? 1 : 3);
    done.current(timer);
  }, [timer, now]);

  function start(kind: Timer['kind'], seconds: number, itemId: string, label: string) {
    unlockAudio();
    const from = Date.now();
    setNow(from);
    setTimer({ kind, itemId, label, endsAt: from + seconds * 1000 });
  }

  return {
    timer,
    remaining: timer ? Math.max(0, Math.ceil((timer.endsAt - (timer.pausedAt ?? now)) / 1000)) : 0,
    start,
    extend: (seconds: number) => setTimer((t) => t && { ...t, endsAt: t.endsAt + seconds * 1000 }),
    pause: () => setTimer((t) => t && { ...t, pausedAt: Date.now() }),
    resume: () => {
      const at = Date.now();
      setNow(at);
      setTimer((t) => t && { ...t, endsAt: t.endsAt + at - (t.pausedAt ?? at), pausedAt: undefined });
    },
    stop: () => setTimer(null),
  };
}
