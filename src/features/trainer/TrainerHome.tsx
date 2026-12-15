import { useRoute } from '../../lib/useRoute';
import { RoutineEditor } from './RoutineEditor';
import { RoutineList } from './RoutineList';
import { StudentDetail } from './StudentDetail';
import { StudentList } from './StudentList';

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
