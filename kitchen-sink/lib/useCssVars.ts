import { useLayoutEffect, useState } from 'react';

/**
 * Lee los valores computados de variables CSS en <html>. `revision` cambia
 * con el tema o la densidad para forzar una relectura.
 */
export function readCssVar(name: string, el: Element = document.documentElement): string {
  return getComputedStyle(el).getPropertyValue(name).trim();
}

export function useCssVars(names: readonly string[], revision: string): Record<string, string> {
  const [values, setValues] = useState<Record<string, string>>({});
  const key = names.join('|');
  useLayoutEffect(() => {
    const style = getComputedStyle(document.documentElement);
    setValues(Object.fromEntries(names.map((n) => [n, style.getPropertyValue(n).trim()])));
    // `names` se identifica por `key`
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, revision]);
  return values;
}
