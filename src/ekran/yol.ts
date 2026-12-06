// Hash routing (GitHub Pages cannot rewrite paths): #/ and #/oda/KOD.
import { useEffect, useState } from 'preact/hooks';

export function git(yol: string) {
  location.hash = `#${yol}`;
}

export function useYol(): string {
  const oku = () => location.hash.replace(/^#/, '') || '/';
  const [y, setY] = useState(oku);
  useEffect(() => {
    const f = () => setY(oku());
    addEventListener('hashchange', f);
    return () => removeEventListener('hashchange', f);
  }, []);
  return y;
}
