import { useCallback, useState, type FormEvent } from 'react';
import { appToday } from '../../lib/date';
import { useLoad } from '../../lib/useLoad';
import { beforeAndNow, deleteAllPhotos, loadMeasurements, loadPhotos, saveMeasurement } from '../progress/api';
import { PhotoManager } from '../progress/PhotoManager';
import { grantConsent, loadHealth, loadPhotoConsent, revokeConsent, saveHealth, type Health } from './api';

type Props = {
  userId: string;
  /** false: menor sin autorización de los padres, no se puede guardar nada. */
  canStore: boolean;
  /** Para que "Hoy" se entere del visto bueno pendiente o del permiso retirado. */
  onAccountChanged: () => void;
};

export function Ficha({ userId, canStore, onAccountChanged }: Props) {
  const load = useCallback(async () => {
    const [health, measurements, photos, photoConsent] = await Promise.all([
      loadHealth(userId),
      loadMeasurements(userId),
      loadPhotos(userId),
      loadPhotoConsent(userId),
    ]);
    return { health, measurements, photos, photoConsent };
  }, [userId]);
  const { data, failed, reload } = useLoad(load);

  if (failed) return <p className="notice">No pudimos cargar tu ficha. Revisá la conexión.</p>;
  if (!data) return <p className="center muted">Cargando…</p>;

  return (
    <main>
      <h1>Mi ficha</h1>
      {!canStore && <p className="notice">Falta la autorización de tus padres para guardar datos.</p>}

      <HealthForm
        userId={userId}
        health={data.health}
        weight={beforeAndNow(data.measurements, 'weight_kg').last?.value ?? null}
        waist={beforeAndNow(data.measurements, 'waist_cm').last?.value ?? null}
        disabled={!canStore}
        onSaved={async () => {
          await reload();
          onAccountChanged();
        }}
      />

      <PhotoSection
        userId={userId}
        photos={data.photos}
        consented={data.photoConsent !== null}
        canStore={canStore}
        onChanged={reload}
      />

      <HealthConsent userId={userId} onRevoked={onAccountChanged} />
    </main>
  );
}

type HealthFormProps = {
  userId: string;
  health: Health;
  weight: number | null;
  waist: number | null;
  disabled: boolean;
  onSaved: () => Promise<void>;
};

const text = (value: string) => value.trim() || null;

function HealthForm({ userId, health, weight, waist, disabled, onSaved }: HealthFormProps) {
  const [form, setForm] = useState({
    weight: String(weight ?? ''),
    height: String(health.height_cm ?? ''),
    size: health.clothing_size ?? '',
    waist: String(waist ?? ''),
    goal: health.goal ?? '',
    conditions: health.health_conditions ?? '',
    habits: health.habits ?? '',
  });
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<{ ok: boolean; text: string }>();

  const field = (name: keyof typeof form) => ({
    value: form[name],
    disabled,
    onChange: (e: { target: { value: string } }) => {
      setForm({ ...form, [name]: e.target.value });
      setMessage(undefined);
    },
  });

  async function submit(event: FormEvent) {
    event.preventDefault();
    setBusy(true);
    setMessage(undefined);
    try {
      await saveHealth(userId, {
        height_cm: form.height === '' ? null : Number(form.height),
        clothing_size: text(form.size),
        goal: text(form.goal),
        health_conditions: text(form.conditions),
        habits: text(form.habits),
      });
      // peso y cintura van a las medidas, solo si cambiaron
      const measures = {
        ...(form.weight !== '' && Number(form.weight) !== weight && { weight_kg: Number(form.weight) }),
        ...(form.waist !== '' && Number(form.waist) !== waist && { waist_cm: Number(form.waist) }),
      };
      if (Object.keys(measures).length > 0) await saveMeasurement(appToday(), measures);
      await onSaved();
      setMessage({ ok: true, text: 'Guardado.' });
    } catch {
      setMessage({ ok: false, text: 'No se pudo guardar. Revisá los datos y la conexión.' });
    }
    setBusy(false);
  }

  return (
    <form onSubmit={submit}>
      <p className="muted">Todo es opcional.</p>
      <div className="fields two">
        <label>
          Peso (kg)
          <input type="number" inputMode="decimal" min={20} max={400} step={0.1} {...field('weight')} />
        </label>
        <label>
          Altura (cm)
          <input type="number" inputMode="decimal" min={50} max={250} step={0.5} {...field('height')} />
        </label>
        <label>
          Talle
          <input type="text" maxLength={20} {...field('size')} />
        </label>
        <label>
          Cintura (cm)
          <input type="number" inputMode="decimal" min={30} max={250} step={0.5} {...field('waist')} />
        </label>
      </div>
      <label>
        Objetivo
        <textarea rows={2} {...field('goal')} />
      </label>
      <label>
        Lesiones o enfermedades
        <textarea rows={3} {...field('conditions')} />
      </label>
      <p className="muted">Si anotás algo acá, vas a necesitar el visto bueno médico antes de volver a entrenar.</p>
      <label>
        Hábitos
        <textarea rows={2} placeholder="Sueño, comidas, actividad…" {...field('habits')} />
      </label>
      {message && <p className={message.ok ? 'notice' : 'error'}>{message.text}</p>}
      <button className="primary" disabled={disabled || busy}>
        Guardar ficha
      </button>
    </form>
  );
}

type PhotoSectionProps = {
  userId: string;
  photos: Awaited<ReturnType<typeof loadPhotos>>;
  consented: boolean;
  canStore: boolean;
  onChanged: () => Promise<void>;
};

function PhotoSection({ userId, photos, consented, canStore, onChanged }: PhotoSectionProps) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  async function run(action: () => Promise<void>) {
    setBusy(true);
    setError('');
    try {
      await action();
    } catch {
      setError('No se guardó. Probá de nuevo.');
    }
    await onChanged();
    setBusy(false);
  }

  function withdraw() {
    if (!confirm('Tu entrenador va a dejar de ver tus fotos. ¿Retirar el permiso?')) return;
    const alsoDelete = photos.length > 0 && confirm('¿Querés borrar también las fotos que ya subiste?');
    void run(async () => {
      if (alsoDelete) await deleteAllPhotos(userId);
      await revokeConsent(userId, 'photos');
    });
  }

  return (
    <section>
      <h2>Fotos de progreso</h2>
      <label className="check">
        <input
          type="checkbox"
          checked={consented}
          disabled={busy || (!canStore && !consented)}
          onChange={() => (consented ? withdraw() : run(() => grantConsent(userId, 'photos')))}
        />
        Acepto guardar fotos de mi cuerpo para comparar mi avance. Las ven vos y tu entrenador.
      </label>
      {error && <p className="error">{error}</p>}
      <PhotoManager userId={userId} photos={photos} canUpload={canStore && consented} onChanged={onChanged} />
    </section>
  );
}

function HealthConsent({ userId, onRevoked }: { userId: string; onRevoked: () => void }) {
  const [error, setError] = useState('');

  async function revoke() {
    if (!confirm('No vas a poder registrar entrenos y tu entrenador deja de ver tus datos. ¿Retirar el permiso?')) return;
    try {
      await revokeConsent(userId, 'health_data');
      onRevoked();
    } catch {
      setError('No se guardó. Probá de nuevo.');
    }
  }

  return (
    <section>
      <h2>Datos de salud</h2>
      <p className="muted">Diste permiso para guardarlos.</p>
      {error && <p className="error">{error}</p>}
      <button type="button" className="link" onClick={revoke}>
        Retirar permiso
      </button>
    </section>
  );
}
