import type { Session } from '@supabase/supabase-js';
import { useCallback, useEffect, useState } from 'react';
import { Login } from '../features/auth/Login';
import { ConsentScreen } from '../features/profile/ConsentScreen';
import { loadAccount, type Account } from '../features/profile/account';
import { TrainerHome } from '../features/trainer/TrainerHome';
import { supabase } from '../lib/supabase';
import { StudentArea } from './StudentArea';

export function App() {
  // undefined: todavía no sabemos si hay sesión
  const [session, setSession] = useState<Session | null | undefined>(undefined);

  useEffect(() => {
    const { data } = supabase.auth.onAuthStateChange((_event, next) => setSession(next));
    return () => data.subscription.unsubscribe();
  }, []);

  if (session === undefined) return <p className="center muted">Cargando…</p>;
  if (!session) return <Login />;
  return <SignedIn key={session.user.id} userId={session.user.id} />;
}

const MODE_KEY = 'modo';

/** Pantalla según el rol. Los permisos reales los aplica la base. */
function SignedIn({ userId }: { userId: string }) {
  const [account, setAccount] = useState<Account>();
  const [failed, setFailed] = useState(false);
  // quien es entrenador y también entrena elige qué ver; se recuerda
  const [admin, setAdmin] = useState(() => localStorage.getItem(MODE_KEY) === 'admin');

  const reload = useCallback(() => {
    setFailed(false);
    loadAccount(userId).then(setAccount, () => setFailed(true));
  }, [userId]);

  useEffect(reload, [reload]);

  function switchMode(next: boolean) {
    localStorage.setItem(MODE_KEY, next ? 'admin' : 'training');
    location.hash = '#/';
    setAdmin(next);
  }

  return (
    <div className="screen">
      <header className="topbar">
        <span>{account?.fullName}</span>
        <span className="inline">
          {account?.role === 'trainer' && account.training && (
            <button className="link" onClick={() => switchMode(!admin)}>
              {admin ? 'Entrenar' : 'Administrar'}
            </button>
          )}
          <button className="link" onClick={() => supabase.auth.signOut()}>
            Salir
          </button>
        </span>
      </header>

      {failed && (
        <div className="notice">
          No pudimos cargar tus datos. Revisá la conexión.
          <button className="primary" onClick={reload}>
            Reintentar
          </button>
        </div>
      )}
      {!failed && !account && <p className="center muted">Cargando…</p>}
      {!failed && account && (account.role === 'trainer' && (admin || !account.training) ? (
        <TrainerHome userId={userId} />
      ) : account.training?.hasHealthConsent ? (
        <StudentArea
          userId={userId}
          blockedReason={account.training.blockedReason}
          needsGuardian={account.training.needsGuardian}
          onAccountChanged={reload}
        />
      ) : (
        <ConsentScreen userId={userId} onAccepted={reload} />
      ))}
    </div>
  );
}
