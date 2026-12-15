import type { AuthError } from '@supabase/supabase-js';
import { useState, type FormEvent } from 'react';
import { supabase } from '../../lib/supabase';

function message(error: AuthError) {
  if (error.status === 429) return 'Pediste muchos códigos. Esperá un rato y probá de nuevo.';
  // El alta de un email sin invitación la rechaza un trigger de la base.
  if (error.status === 500) return 'No pudimos darte acceso. Pedile a tu entrenador que te invite con este email.';
  if (error.code === 'otp_expired') return 'El código no es correcto o ya venció.';
  return 'Algo falló. Revisá la conexión y probá de nuevo.';
}

export function Login() {
  const [email, setEmail] = useState('');
  const [code, setCode] = useState('');
  const [sent, setSent] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  async function run(action: () => Promise<{ error: AuthError | null }>, onOk?: () => void) {
    setBusy(true);
    setError('');
    const { error } = await action();
    setBusy(false);
    if (error) setError(message(error));
    else onOk?.();
  }

  const address = email.trim().toLowerCase();
  const sendCode = () => run(() => supabase.auth.signInWithOtp({ email: address }), () => setSent(true));

  function submit(event: FormEvent) {
    event.preventDefault();
    if (sent) run(() => supabase.auth.verifyOtp({ email: address, token: code, type: 'email' }));
    else sendCode();
  }

  return (
    <main className="screen login">
      <header className="hero">
        <div className="discs" aria-hidden="true">
          <span className="on" />
          <span className="on" />
          <span />
        </div>
        <h1>Entrenamiento</h1>
        <p>Tu rutina, serie por serie.</p>
      </header>
      <form onSubmit={submit}>
        {!sent ? (
          <label>
            Tu email
            <input
              type="email"
              autoComplete="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </label>
        ) : (
          <label>
            Ingresá el código que te mandamos a {address}
            <input
              className="code"
              inputMode="numeric"
              autoComplete="one-time-code"
              pattern="[0-9]{6}"
              maxLength={6}
              required
              autoFocus
              value={code}
              onChange={(e) => setCode(e.target.value.replace(/\D/g, ''))}
            />
          </label>
        )}
        {error && <p className="error">{error}</p>}
        <button className="primary" disabled={busy}>
          {sent ? 'Entrar' : 'Mandame el código'}
        </button>
      </form>
      {sent && (
        <p className="row">
          <button className="link" disabled={busy} onClick={sendCode}>
            Reenviar código
          </button>
          <button
            className="link"
            onClick={() => {
              setSent(false);
              setCode('');
              setError('');
            }}
          >
            Cambiar email
          </button>
        </p>
      )}
    </main>
  );
}
