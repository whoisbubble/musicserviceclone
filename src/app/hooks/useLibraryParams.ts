'use client';
import { useEffect } from 'react';
import { usePathname, useSearchParams } from 'next/navigation';
export function useLibraryParams() {
  const params = useSearchParams();
  const pathname = usePathname();
  useEffect(() => {
    try {
      sessionStorage.setItem(
        `bc-route:${pathname}`,
        `${pathname}${params.size ? '?' + params.toString() : ''}`,
      );
    } catch {}
  }, [pathname, params]);
  function update(values: Record<string, string | number | boolean | undefined>) {
    const next = new URLSearchParams(params.toString());
    for (const [key, value] of Object.entries(values)) {
      if (value === undefined || value === '' || value === false) next.delete(key);
      else next.set(key, String(value));
    }
    window.history.pushState(null, '', `${pathname}${next.size ? '?' + next.toString() : ''}`);
  }
  return { params, update };
}
