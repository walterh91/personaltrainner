import { useCallback, useEffect, useState } from 'react';

/** Carga datos al montar y permite volver a pedirlos. `load` tiene que ser estable (useCallback). */
export function useLoad<T>(load: () => Promise<T>) {
  const [data, setData] = useState<T>();
  const [failed, setFailed] = useState(false);

  const reload = useCallback(
    () =>
      load().then(
        (next) => {
          setData(next);
          setFailed(false);
        },
        () => setFailed(true),
      ),
    [load],
  );

  useEffect(() => {
    void reload();
  }, [reload]);

  return { data, failed, reload };
}
