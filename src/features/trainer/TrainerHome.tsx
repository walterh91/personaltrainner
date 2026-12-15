import { useRoute } from '../../lib/useRoute';
import { HabitList } from './HabitList';
import { RoutineEditor } from './RoutineEditor';
import { RoutineList } from './RoutineList';
import { StudentDetail } from './StudentDetail';
import { StudentList } from './StudentList';

export function TrainerHome({ userId }: { userId: string }) {
  const { section, id } = useRoute();
  const tab = section === 'rutinas' || section === 'habitos' ? section : 'alumnos';

  return (
    <main>
      <nav className="tabs">
        {[
          ['alumnos', 'Alumnos'],
          ['rutinas', 'Rutinas'],
          ['habitos', 'Hábitos'],
        ].map(([key, label]) => (
          <a key={key} href={`#/${key}`} aria-current={tab === key ? 'page' : undefined}>
            {label}
          </a>
        ))}
      </nav>
      {tab === 'habitos' && <HabitList />}
      {tab === 'rutinas' && (id ? <RoutineEditor key={id} id={id} /> : <RoutineList />)}
      {tab === 'alumnos' && (id ? <StudentDetail key={id} id={id} /> : <StudentList trainerId={userId} />)}
    </main>
  );
}
