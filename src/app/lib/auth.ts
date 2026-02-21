import type { Session } from 'next-auth';

export function getSessionUserId(session: Session | null): string | null {
  const maybeId = (session?.user as { id?: unknown } | undefined)?.id;

  if (typeof maybeId !== 'string' || maybeId.length === 0) {
    return null;
  }

  return maybeId;
}

