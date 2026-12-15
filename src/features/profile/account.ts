import { isMinor } from '../../lib/date';
import { supabase } from '../../lib/supabase';

export type Account =
  | { role: 'trainer'; fullName: string }
  | {
      role: 'student';
      fullName: string;
      hasHealthConsent: boolean;
      /** Menor sin autorización de los padres. */
      needsGuardian: boolean;
      /** Por qué no puede registrar entrenos, o null si puede. */
      blockedReason: string | null;
    };

export async function loadAccount(userId: string): Promise<Account> {
  const { data: profile } = await supabase
    .from('profiles')
    .select('role, full_name')
    .eq('id', userId)
    .single()
    .throwOnError();
  const fullName = profile.full_name;
  if (profile.role === 'trainer') return { role: 'trainer', fullName };

  const [{ data: student }, { data: consents }] = await Promise.all([
    supabase.from('students').select('birth_date, clearance_pending').eq('profile_id', userId).single().throwOnError(),
    supabase.from('consents').select('type').eq('student_id', userId).is('revoked_at', null).throwOnError(),
  ]);
  const granted = new Set(consents.map((c) => c.type));

  const needsGuardian = isMinor(student.birth_date) && !granted.has('guardian');
  let blockedReason: string | null = null;
  if (needsGuardian) {
    blockedReason = 'Falta la autorización de tus padres. Hablalo con tu entrenador.';
  } else if (student.clearance_pending) {
    blockedReason = 'Antes de entrenar necesitás el visto bueno médico. Llevale el certificado a tu entrenador.';
  }

  return { role: 'student', fullName, hasHealthConsent: granted.has('health_data'), needsGuardian, blockedReason };
}
