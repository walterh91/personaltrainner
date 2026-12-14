import { useState } from 'react';
import { supabase } from '../../lib/supabase';

// Texto provisorio. Si cambia, subir la versión.
const TEXT_VERSION = 'borrador-1';

export function ConsentScreen({ userId, onAccepted }: { userId: string; onAccepted: () => void }) {
  const [checked, setChecked] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  async function accept() {
    setSaving(true);
    setError('');
    const { error } = await supabase
      .from('consents')
      .insert({ student_id: userId, type: 'health_data', text_version: TEXT_VERSION });
    if (error) {
      setError('No se pudo guardar. Probá de nuevo.');
      setSaving(false);
    } else {
      onAccepted();
    }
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
      <button className="primary" disabled={!checked || saving} onClick={accept}>
        Continuar
      </button>
    </main>
  );
}
