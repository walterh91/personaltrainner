import { supabase } from '../../lib/supabase';

// Texto provisorio de los consentimientos. Si cambia, subir la versión.
export const CONSENT_VERSION = 'borrador-1';

export type Health = {
  height_cm: number | null;
  clothing_size: string | null;
  goal: string | null;
  health_conditions: string | null;
  habits: string | null;
};

export async function loadHealth(studentId: string): Promise<Health> {
  const { data } = await supabase
    .from('student_health')
    .select('height_cm, clothing_size, goal, health_conditions, habits')
    .eq('student_id', studentId)
    .single()
    .throwOnError();
  return data;
}

export async function saveHealth(studentId: string, health: Health) {
  await supabase.from('student_health').update(health).eq('student_id', studentId).throwOnError();
}

/** Id del consentimiento de fotos vigente, o null. */
export async function loadPhotoConsent(studentId: string) {
  const { data } = await supabase
    .from('consents')
    .select('id')
    .eq('student_id', studentId)
    .eq('type', 'photos')
    .is('revoked_at', null)
    .maybeSingle()
    .throwOnError();
  return data?.id ?? null;
}

export async function grantConsent(studentId: string, type: 'health_data' | 'photos') {
  await supabase
    .from('consents')
    .insert({ student_id: studentId, type, text_version: CONSENT_VERSION })
    .throwOnError();
}

export async function revokeConsent(studentId: string, type: 'health_data' | 'photos') {
  // la base pone la fecha y hora reales
  await supabase
    .from('consents')
    .update({ revoked_at: new Date().toISOString() })
    .eq('student_id', studentId)
    .eq('type', type)
    .is('revoked_at', null)
    .throwOnError();
}
