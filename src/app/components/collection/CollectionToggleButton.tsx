'use client';

import { Heart } from 'lucide-react';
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
  const { data } = useCollectionState();
  const mutation = useToggleCollectionTrack();

  const isSaved = data?.trackIds.includes(track.id) ?? false;
  const isPending = mutation.isPending && mutation.variables?.track.id === track.id;
  return (
    <button
      type="button"
      disabled={isPending}
      onClick={() => mutation.mutate({ track, isSaved })}
      className={compact ? 'collection-button collection-button--ghost className="secondary-button !px-3 !py-1.5 !text-xs !rounded-lg"' : 'collection-button className="secondary-button !px-3 !py-1.5 !text-xs !rounded-lg"'}
      aria-pressed={isSaved}
    >
      <Heart className={`h-4 w-4 ${isSaved ? 'fill-current' : ''}`} />
      <span>{isPending ? 'Сохраняем...' : isSaved ? 'В коллекции' : 'Сохранить'}</span>
    </button>
  );
}
