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

/** Pantalla según el rol. Los permisos reales los aplica la base. */
function SignedIn({ userId }: { userId: string }) {
  const [account, setAccount] = useState<Account>();
  const [failed, setFailed] = useState(false);

  const reload = useCallback(() => {
    setFailed(false);
    loadAccount(userId).then(setAccount, () => setFailed(true));
  }, [userId]);

  useEffect(reload, [reload]);

  return (
    <div className="screen">
      <header className="topbar">
        <span>{account?.fullName}</span>
        <button className="link" onClick={() => supabase.auth.signOut()}>
          Salir
        </button>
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
      {!failed && account?.role === 'trainer' && <TrainerHome userId={userId} />}
      {!failed && account?.role === 'student' &&
        (account.hasHealthConsent ? (
          <StudentArea
            userId={userId}
            blockedReason={account.blockedReason}
            needsGuardian={account.needsGuardian}
            onAccountChanged={reload}
          />
        ) : (
          <ConsentScreen userId={userId} onAccepted={reload} />
        ))}
    </div>
  );
}
