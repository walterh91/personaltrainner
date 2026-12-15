import { useState, type ChangeEvent } from 'react';
import { shortDate } from '../../lib/date';
import { deletePhoto, uploadPhoto, type Photo } from './api';

type Props = {
  userId: string;
  photos: Photo[];
  /** Con consentimiento de fotos se puede subir; borrar se puede siempre. */
  canUpload: boolean;
  onChanged: () => Promise<void>;
};

export function PhotoManager({ userId, photos, canUpload, onChanged }: Props) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  async function run(action: () => Promise<void>, failure: string) {
    setBusy(true);
    setError('');
    try {
      await action();
      await onChanged();
    } catch {
      setError(failure);
    }
    setBusy(false);
  }

  function pick(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (file) void run(() => uploadPhoto(userId, file), 'No se pudo subir la foto. Probá de nuevo.');
  }

  return (
    <>
      {canUpload && (
        <label className="file">
          {busy ? 'Un momento…' : photos.length === 0 ? 'Subir foto inicial' : 'Agregar foto'}
          <input type="file" accept="image/*" disabled={busy} onChange={pick} />
        </label>
      )}
      {error && (
        <p className="error" role="alert">
          {error}
        </p>
      )}
      {photos.length > 0 && (
        <ul className="list">
          {photos.map((photo) => (
            <li key={photo.id} className="card inline">
              <img className="thumb" src={photo.url ?? undefined} alt="" />
              <span>{shortDate(photo.takenOn)}</span>
              <button
                type="button"
                className="link"
                disabled={busy}
                onClick={() =>
                  confirm('¿Borrar esta foto? No se puede deshacer.') &&
                  run(() => deletePhoto(photo), 'No se pudo borrar. Probá de nuevo.')
                }
              >
                Borrar
              </button>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
