import { useEffect, useState } from 'react';
import { RoutineEditor } from './RoutineEditor';
import { RoutineList } from './RoutineList';
import { StudentDetail } from './StudentDetail';
import { StudentList } from './StudentList';

/** Ruta en el hash, para que el botón "atrás" del celular funcione. */
function useRoute() {
  const [hash, setHash] = useState(location.hash);
  useEffect(() => {
    const update = () => {
      setHash(location.hash);
      window.scrollTo(0, 0);
    };
    window.addEventListener('hashchange', update);
    return () => window.removeEventListener('hashchange', update);
  }, []);
  const [, section = 'alumnos', id] = hash.split('/');
  return { section, id };
}

export function TrainerHome({ userId }: { userId: string }) {
  const { section, id } = useRoute();
  const routines = section === 'rutinas';

  return (
    <main>
      <nav className="tabs">
        <a href="#/alumnos" aria-current={!routines ? 'page' : undefined}>
          Alumnos
        </a>
        <a href="#/rutinas" aria-current={routines ? 'page' : undefined}>
          Rutinas
        </a>
      </nav>
      {routines ? (
        id ? <RoutineEditor key={id} id={id} /> : <RoutineList />
      ) : id ? (
        <StudentDetail key={id} id={id} />
      ) : (
        <StudentList trainerId={userId} />
      )}
    </main>
  );
}
