import { supabase } from '../../lib/supabase';

// ---------- Medidas ----------

export const METRICS = [
  { key: 'weight_kg', label: 'Peso', unit: 'kg', min: 20, max: 400, step: 0.1 },
  { key: 'waist_cm', label: 'Cintura', unit: 'cm', min: 30, max: 250, step: 0.5 },
  { key: 'pushups', label: 'Flexiones', unit: '', min: 0, max: 500, step: 1 },
] as const;

export type MetricKey = (typeof METRICS)[number]['key'];
export type Measurement = { measured_on: string } & Record<MetricKey, number | null>;

export async function loadMeasurements(studentId: string): Promise<Measurement[]> {
  const { data } = await supabase
    .from('measurements')
    .select('measured_on, weight_kg, waist_cm, pushups')
    .eq('student_id', studentId)
    .order('measured_on')
    .throwOnError();
  return data;
}

/** Primer y último valor cargado de una medida. */
export function beforeAndNow(measurements: Measurement[], key: MetricKey) {
  const values = measurements.flatMap((m) => (m[key] === null ? [] : [{ value: m[key], date: m.measured_on }]));
  return { first: values[0], last: values.at(-1), changed: values.length > 1 };
}

/** Carga o corrige las medidas de un día. Solo pisa los valores que se mandan. */
export async function saveMeasurement(date: string, values: Partial<Record<MetricKey, number>>) {
  await supabase
    .from('measurements')
    .upsert({ measured_on: date, ...values }, { onConflict: 'student_id,measured_on' })
    .throwOnError();
}

// ---------- Fotos ----------

const BUCKET = 'student-photos';

export type Photo = { id: string; path: string; takenOn: string; url: string | null };

/** La primera es la inicial. Las URLs firmadas vencen a los 10 minutos. */
export async function loadPhotos(studentId: string): Promise<Photo[]> {
  const { data } = await supabase
    .from('photos')
    .select('id, storage_path, taken_on')
    .eq('student_id', studentId)
    .order('taken_on')
    .order('storage_path')
    .throwOnError();
  if (data.length === 0) return [];

  const signed = await supabase.storage.from(BUCKET).createSignedUrls(
    data.map((p) => p.storage_path),
    600,
  );
  if (signed.error) throw signed.error;

  return data.map((p, i) => ({ id: p.id, path: p.storage_path, takenOn: p.taken_on, url: signed.data[i].signedUrl }));
}

/**
 * Achica la foto y la vuelve a generar como JPEG. Además de pesar menos, así se
 * van los datos ocultos del archivo (por ejemplo, dónde se sacó).
 */
async function toJpeg(file: File): Promise<Blob> {
  const image = await createImageBitmap(file, { imageOrientation: 'from-image' });
  const scale = Math.min(1, 1600 / Math.max(image.width, image.height));
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(image.width * scale);
  canvas.height = Math.round(image.height * scale);
  canvas.getContext('2d')!.drawImage(image, 0, 0, canvas.width, canvas.height);
  return new Promise((resolve, reject) =>
    canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error('No se pudo leer la foto'))), 'image/jpeg', 0.85),
  );
}

export async function uploadPhoto(studentId: string, file: File) {
  const path = `${studentId}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.jpg`;
  const upload = await supabase.storage.from(BUCKET).upload(path, await toJpeg(file), { contentType: 'image/jpeg' });
  if (upload.error) throw upload.error;

  const { error } = await supabase.from('photos').insert({ storage_path: path });
  if (error) {
    await supabase.storage.from(BUCKET).remove([path]);
    throw error;
  }
}

/** Primero el archivo y después la fila, para no dejar fotos sueltas. */
export async function deletePhoto(photo: Pick<Photo, 'id' | 'path'>) {
  const { error } = await supabase.storage.from(BUCKET).remove([photo.path]);
  if (error) throw error;
  await supabase.from('photos').delete().eq('id', photo.id).throwOnError();
}

export async function deleteAllPhotos(studentId: string) {
  for (const photo of await loadPhotos(studentId)) await deletePhoto(photo);
}
