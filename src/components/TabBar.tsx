const ICONS = {
  hoy: 'M3 10v4M6 7v10M18 7v10M21 10v4M6 12h12',
  habitos: 'M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0M8 12.5l3 3 5-6',
  progreso: 'M4 20V4M4 20h16M7 15l4-5 3 3 5-7',
  ficha: 'M16 8a4 4 0 1 1-8 0 4 4 0 0 1 8 0M4.5 20c1-4 4-6 7.5-6s6.5 2 7.5 6',
  alumnos: 'M13 8.5a3.5 3.5 0 1 1-7 0 3.5 3.5 0 0 1 7 0M3 20c.8-3.6 3.3-5.5 6.5-5.5s5.7 1.9 6.5 5.5M16 5.5a3 3 0 0 1 0 6M18 14.8c1.6.8 2.6 2.5 3 5.2',
  rutinas: 'M9 6h11M9 12h11M9 18h11M4 6h.01M4 12h.01M4 18h.01',
  ejercicios: 'M15 5a2 2 0 1 1-4 0 2 2 0 0 1 4 0M5 11l4-2.5 4 1 3 3.5 3 .5M13 9.500l-2 5.500 4 2 .5 4M11 15l-2.500 3-4 1',
};

export type Tab = { key: keyof typeof ICONS; label: string };

/** Menú principal, abajo, al alcance del pulgar. */
export function TabBar({ tabs, current }: { tabs: Tab[]; current: string }) {
  return (
    <nav className="tabbar" aria-label="Secciones">
      {tabs.map((tab) => (
        <a key={tab.key} href={`#/${tab.key}`} aria-current={tab.key === current ? 'page' : undefined}>
          <svg
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <path d={ICONS[tab.key]} />
          </svg>
          {tab.label}
        </a>
      ))}
    </nav>
  );
}
