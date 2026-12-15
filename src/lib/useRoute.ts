import { useEffect, useState } from 'react';

/** Ruta en el hash (#/seccion/id), para que el botón "atrás" del celular funcione. */
export function useRoute() {
  const [hash, setHash] = useState(location.hash);
  useEffect(() => {
    const update = () => {
      setHash(location.hash);
      window.scrollTo(0, 0);
    };
    window.addEventListener('hashchange', update);
    return () => window.removeEventListener('hashchange', update);
  }, []);
  const [, section, id] = hash.split('/');
  return { section, id };
}
