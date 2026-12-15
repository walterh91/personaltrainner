import { useCallback, useState, type FormEvent } from 'react';
import { appToday } from '../../lib/date';
import { useLoad } from '../../lib/useLoad';
import { loadPhotoConsent } from '../profile/api';
import { loadMeasurements, loadPhotos, METRICS, saveMeasurement, type MetricKey } from './api';
import { MetricsComparison, PhotoComparison } from './Comparison';
import { PhotoManager } from './PhotoManager';

export function Progress({ userId, canStore }: { userId: string; canStore: boolean }) {
  const load = useCallback(async () => {
    const [measurements, photos, photoConsent] = await Promise.all([
      loadMeasurements(userId),
      loadPhotos(userId),
      loadPhotoConsent(userId),
    ]);
    return { measurements, photos, photoConsent };
  }, [userId]);
  const { data, failed, reload } = useLoad(load);

  if (failed) return <p className="notice">No pudimos cargar tu progreso. Revisá la conexión.</p>;
  if (!data) return <p className="center muted">Cargando…</p>;

  return (
    <main>
      <h1>Progreso</h1>

      <section>
        <h2>Fotos</h2>
        <PhotoComparison photos={data.photos} />
        {!data.photoConsent && (
          <p className="muted">
            Para subir fotos, primero dá el permiso en <a href="#/ficha">Mi ficha</a>.
          </p>
        )}
        <PhotoManager
          userId={userId}
          photos={data.photos}
          canUpload={canStore && data.photoConsent !== null}
          onChanged={reload}
        />
      </section>

      <section>
        <h2>Medidas</h2>
        <MetricsComparison measurements={data.measurements} />
      </section>

      {canStore && <MeasurementForm onSaved={reload} />}
    </main>
  );
}

const EMPTY: Record<MetricKey, string> = { weight_kg: '', waist_cm: '', pushups: '' };

function MeasurementForm({ onSaved }: { onSaved: () => Promise<void> }) {
  const [values, setValues] = useState(EMPTY);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<{ ok: boolean; text: string }>();

  const filled = Object.fromEntries(
    Object.entries(values).flatMap(([key, value]) => (value === '' ? [] : [[key, Number(value)]])),
  );

  async function submit(event: FormEvent) {
    event.preventDefault();
    setBusy(true);
    setMessage(undefined);
    try {
      await saveMeasurement(appToday(), filled);
      setValues(EMPTY);
      await onSaved();
      setMessage({ ok: true, text: 'Guardado.' });
    } catch {
      setMessage({ ok: false, text: 'No se pudo guardar. Probá de nuevo.' });
    }
    setBusy(false);
  }

  return (
    <section>
      <h2>Cargar medidas de hoy</h2>
      <form onSubmit={submit}>
        <div className="fields even">
          {METRICS.map((metric) => (
            <label key={metric.key}>
              {metric.label}
              {metric.unit && ` (${metric.unit})`}
              <input
                type="number"
                inputMode="decimal"
                min={metric.min}
                max={metric.max}
                step={metric.step}
                value={values[metric.key]}
                onChange={(e) => setValues({ ...values, [metric.key]: e.target.value })}
              />
            </label>
          ))}
        </div>
        {message && <p className={message.ok ? 'notice' : 'error'}>{message.text}</p>}
        <button className="primary" disabled={busy || Object.keys(filled).length === 0}>
          Guardar medidas
        </button>
      </form>
    </section>
  );
}
