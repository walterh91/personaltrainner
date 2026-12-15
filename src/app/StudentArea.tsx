import { TabBar, type Tab } from '../components/TabBar';
import { Habits } from '../features/habits/Habits';
import { Ficha } from '../features/profile/Ficha';
import { Progress } from '../features/progress/Progress';
import { Today } from '../features/today/Today';
import { useRoute } from '../lib/useRoute';

const TABS: Tab[] = [
  { key: 'hoy', label: 'Hoy' },
  { key: 'habitos', label: 'Hábitos' },
  { key: 'progreso', label: 'Progreso' },
  { key: 'ficha', label: 'Mi ficha' },
];

type Props = {
  userId: string;
  blockedReason: string | null;
  needsGuardian: boolean;
  onAccountChanged: () => void;
};

export function StudentArea({ userId, blockedReason, needsGuardian, onAccountChanged }: Props) {
  const route = useRoute();
  const section = TABS.find((t) => t.key === route.section)?.key ?? 'hoy';

  return (
    <>
      <TabBar tabs={TABS} current={section} />
      {section === 'hoy' && <Today blockedReason={blockedReason} />}
      {section === 'habitos' && <Habits userId={userId} canStore={!needsGuardian} />}
      {section === 'progreso' && <Progress userId={userId} canStore={!needsGuardian} />}
      {section === 'ficha' && (
        <Ficha userId={userId} canStore={!needsGuardian} onAccountChanged={onAccountChanged} />
      )}
    </>
  );
}
