import { shortDate } from '../../lib/date';
import { beforeAndNow, METRICS, type Measurement, type Photo } from './api';

/** Foto inicial y actual lado a lado. La usan el alumno y el entrenador. */
export function PhotoComparison({ photos }: { photos: Photo[] }) {
  if (photos.length === 0) return <p className="muted">Sin fotos.</p>;
  const shown = [{ title: 'Inicial', photo: photos[0] }];
  if (photos.length > 1) shown.push({ title: 'Actual', photo: photos[photos.length - 1] });

  return (
    <div className="compare">
      {shown.map(({ title, photo }) => (
        <figure key={title}>
          <img src={photo.url ?? undefined} alt={`Foto ${title.toLowerCase()}`} />
          <figcaption>
            {title} <span className="muted">{shortDate(photo.takenOn)}</span>
          </figcaption>
        </figure>
      ))}
    </div>
  );
}

/** Peso, cintura y flexiones: antes y ahora. */
export function MetricsComparison({ measurements }: { measurements: Measurement[] }) {
  return (
    <ul className="list">
      {METRICS.map((metric) => {
        const { first, last, changed } = beforeAndNow(measurements, metric.key);
        return (
          <li key={metric.key} className="card inline">
            <strong>{metric.label}</strong>
            {!last ? (
              <span className="muted">Sin datos</span>
            ) : (
              <span className="values">
                {changed && first && (
                  <span className="muted">
                    Antes {first.value} {metric.unit} →{' '}
                  </span>
                )}
                <strong>
                  {last.value} {metric.unit}
                </strong>
              </span>
            )}
          </li>
        );
      })}
    </ul>
  );
}
