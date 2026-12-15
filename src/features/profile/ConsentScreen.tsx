import { useCallback, useState } from 'react';
import { useLoad } from '../../lib/useLoad';
import { deleteAllPhotos, loadPhotos } from '../progress/api';
import { grantConsent } from './api';

export function ConsentScreen({ userId, onAccepted }: { userId: string; onAccepted: () => void }) {
  const [checked, setChecked] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  // Si retiró el permiso y tenía fotos, las tiene que poder borrar sin volver a aceptar.
  const load = useCallback(() => loadPhotos(userId), [userId]);
  const { data: photos, reload } = useLoad(load);

  async function run(action: () => Promise<unknown>, failure: string) {
    setSaving(true);
    setError('');
    try {
      await action();
    } catch {
      setError(failure);
    }
    setSaving(false);
  }

  return (
    <main>
      <h1>Antes de empezar</h1>
      <p>
        Para registrar tus entrenos vamos a guardar datos sobre tu salud: las series que hacés, cómo te sentís, tus
        medidas y las lesiones o enfermedades que declares.
      </p>
      <p>Los ven vos y tu entrenador. Podés retirar este permiso cuando quieras.</p>
      <label className="check">
        <input type="checkbox" checked={checked} onChange={(e) => setChecked(e.target.checked)} />
        Acepto que se guarden mis datos de salud.
      </label>
      {error && <p className="error">{error}</p>}
      <button
        className="primary"
        disabled={!checked || saving}
        onClick={() =>
          run(async () => {
            await grantConsent(userId, 'health_data');
            onAccepted();
          }, 'No se pudo guardar. Probá de nuevo.')
        }
      >
        Continuar
      </button>

      {photos && photos.length > 0 && (
        <p>
          <button
            className="link"
            disabled={saving}
            onClick={() =>
              confirm('¿Borrar todas tus fotos? No se puede deshacer.') &&
              run(async () => {
                await deleteAllPhotos(userId);
                await reload();
              }, 'No se pudieron borrar. Probá de nuevo.')
            }
          >
            Borrar mis fotos guardadas ({photos.length})
          </button>
        </p>
      )}
    </main>
  );
}
