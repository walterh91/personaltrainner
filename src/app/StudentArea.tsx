import { Habits } from '../features/habits/Habits';
import { Ficha } from '../features/profile/Ficha';
import { Progress } from '../features/progress/Progress';
import { Today } from '../features/today/Today';
import { useRoute } from '../lib/useRoute';

const TABS = [
  { section: 'hoy', label: 'Hoy' },
  { section: 'habitos', label: 'Hábitos' },
  { section: 'progreso', label: 'Progreso' },
  { section: 'ficha', label: 'Mi ficha' },
];

type Props = {
  userId: string;
  blockedReason: string | null;
  needsGuardian: boolean;
  onAccountChanged: () => void;
};

export function StudentArea({ userId, blockedReason, needsGuardian, onAccountChanged }: Props) {
  const route = useRoute();
  const section = TABS.find((t) => t.section === route.section)?.section ?? 'hoy';

  return (
    <>
      <nav className="tabs">
        {TABS.map((tab) => (
          <a key={tab.section} href={`#/${tab.section}`} aria-current={tab.section === section ? 'page' : undefined}>
            {tab.label}
          </a>
        ))}
      </nav>
      {section === 'hoy' && <Today blockedReason={blockedReason} />}
      {section === 'habitos' && <Habits userId={userId} canStore={!needsGuardian} />}
      {section === 'progreso' && <Progress userId={userId} canStore={!needsGuardian} />}
      {section === 'ficha' && (
        <Ficha userId={userId} canStore={!needsGuardian} onAccountChanged={onAccountChanged} />
      )}
    </>
  );
}
