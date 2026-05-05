'use client';

import Link from 'next/link';
import { Heart } from 'lucide-react';
import { useAccessState } from '@/app/components/providers/AccessProvider';
import { useCollectionState, useToggleCollectionTrack } from '@/app/hooks/useCollection';
import type { Track } from '@/app/lib/types';

interface CollectionToggleButtonProps {
  track: Track;
  compact?: boolean;
}

export default function CollectionToggleButton({
  track,
  compact = false,
}: CollectionToggleButtonProps) {
  const access = useAccessState();
  const { data } = useCollectionState();
  const mutation = useToggleCollectionTrack();

  if (!access.isAuthenticated) {
    return (
      <Link
        href="/login"
        className={compact ? 'collection-button collection-button--ghost' : 'collection-button'}
      >
        <Heart className="h-4 w-4" />
        <span>Войти, чтобы сохранить</span>
      </Link>
    );
  }

  const isSaved = data?.trackIds.includes(track.id) ?? false;
  const isPending = mutation.isPending && mutation.variables?.track.id === track.id;

  return (
    <button
      type="button"
      disabled={isPending}
      onClick={() => mutation.mutate({ track, isSaved })}
      className={compact ? 'collection-button collection-button--ghost' : 'collection-button'}
      aria-pressed={isSaved}
    >
      <Heart className={`h-4 w-4 ${isSaved ? 'fill-current' : ''}`} />
      <span>{isPending ? 'Сохраняем...' : isSaved ? 'В коллекции' : 'Сохранить'}</span>
    </button>
  );
}
