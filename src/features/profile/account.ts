import { isMinor } from '../../lib/date';
import { supabase } from '../../lib/supabase';

/** Lo necesario para entrenar. Lo tiene todo alumno y también el entrenador, que es su propio alumno. */
export type Training = {
  hasHealthConsent: boolean;
  /** Menor sin autorización de los padres. */
  needsGuardian: boolean;
  /** Por qué no puede registrar entrenos, o null si puede. */
  blockedReason: string | null;
};

export type Account = { role: 'trainer' | 'student'; fullName: string; training: Training | null };

export async function loadAccount(userId: string): Promise<Account> {
  const [{ data: profile }, { data: student }, { data: consents }] = await Promise.all([
    supabase.from('profiles').select('role, full_name').eq('id', userId).single().throwOnError(),
    supabase.from('students').select('birth_date, clearance_pending').eq('profile_id', userId).maybeSingle().throwOnError(),
    supabase.from('consents').select('type').eq('student_id', userId).is('revoked_at', null).throwOnError(),
  ]);
  const base = { role: profile.role, fullName: profile.full_name };
  if (!student) return { ...base, training: null };

  const granted = new Set(consents.map((c) => c.type));
  const needsGuardian = isMinor(student.birth_date) && !granted.has('guardian');
  let blockedReason: string | null = null;
  if (needsGuardian) {
    blockedReason = 'Falta la autorización de tus padres. Hablalo con tu entrenador.';
  } else if (student.clearance_pending) {
    blockedReason =
      profile.role === 'trainer'
        ? 'Declaraste una lesión o enfermedad: antes de entrenar registrá el visto bueno médico en Alumnos, en tu propia ficha.'
        : 'Antes de entrenar necesitás el visto bueno médico. Llevale el certificado a tu entrenador.';
  }
  return { ...base, training: { hasHealthConsent: granted.has('health_data'), needsGuardian, blockedReason } };
}
