'use client';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import type { ComponentProps } from 'react';
export default function LibraryLink(props: ComponentProps<typeof Link>) {
  const router = useRouter();
  return (
    <Link
      {...props}
      onClick={(event) => {
        props.onClick?.(event);
        if (
          event.defaultPrevented ||
          event.ctrlKey ||
          event.metaKey ||
          event.shiftKey ||
          event.altKey
        )
          return;
        try {
          const href = String(props.href);
          const saved = sessionStorage.getItem(`bc-route:${href}`);
          if (saved && saved.startsWith(href + '?')) {
            event.preventDefault();
            router.push(saved);
          }
        } catch {}
      }}
    />
  );
}
