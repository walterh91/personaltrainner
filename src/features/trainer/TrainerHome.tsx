import { TabBar, type Tab } from '../../components/TabBar';
import { useRoute } from '../../lib/useRoute';
import { ExerciseList } from './ExerciseList';
import { HabitList } from './HabitList';
import { RoutineEditor } from './RoutineEditor';
import { RoutineList } from './RoutineList';
import { StudentDetail } from './StudentDetail';
import { StudentList } from './StudentList';

const TABS: Tab[] = [
  { key: 'alumnos', label: 'Alumnos' },
  { key: 'rutinas', label: 'Rutinas' },
  { key: 'ejercicios', label: 'Ejercicios' },
  { key: 'habitos', label: 'Hábitos' },
];

export function TrainerHome({ userId }: { userId: string }) {
  const { section, id } = useRoute();
  const tab = section === 'rutinas' || section === 'ejercicios' || section === 'habitos' ? section : 'alumnos';

  return (
    <main>
      <TabBar tabs={TABS} current={tab} />
      {tab === 'habitos' && <HabitList />}
      {tab === 'ejercicios' && <ExerciseList />}
      {tab === 'rutinas' && (id ? <RoutineEditor key={id} id={id} /> : <RoutineList />)}
      {tab === 'alumnos' && (id ? <StudentDetail key={id} id={id} selfId={userId} /> : <StudentList trainerId={userId} />)}
    </main>
  );
}
