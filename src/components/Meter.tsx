/** Siete tramos. `filled` dice cuáles van pintados. Es un adorno: el número va al lado en texto. */
export function Meter({ filled }: { filled: boolean[] | number }) {
  const days = typeof filled === 'number' ? Array.from({ length: 7 }, (_, i) => i < filled) : filled;
  return (
    <span className="meter" aria-hidden="true">
      {days.map((on, i) => (
        <span key={i} className={on ? 'on' : undefined} />
      ))}
    </span>
  );
}
