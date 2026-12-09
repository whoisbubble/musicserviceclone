'use client';
import { Heart } from 'lucide-react';
import { useCollectionState, useToggleCollectionTrack } from '@/app/hooks/useCollection';
import type { Track } from '@/app/lib/types';
export default function CollectionToggleButton({
  track,
  compact = false,
}: {
  track: Track;
  compact?: boolean;
}) {
  const { data } = useCollectionState();
  const mutation = useToggleCollectionTrack();
  const saved = data?.trackIds.includes(track.id) ?? false;
  const label = saved ? 'Удалить из коллекции' : 'Сохранить в коллекцию';
  return (
    <>
      <button
        type="button"
        disabled={mutation.isPending}
        onClick={() => mutation.mutate({ track, isSaved: saved })}
        className={compact ? 'icon-button save-button' : 'secondary-button save-button'}
        title={label}
        aria-label={`${label}: ${track.title}`}
        aria-pressed={saved}
      >
        <Heart size={18} fill={saved ? 'currentColor' : 'none'} />
        {!compact && <span>{saved ? 'Сохранено' : 'Сохранить'}</span>}
      </button>
      {mutation.error && (
        <span role="alert" className="field-error">
          Не удалось сохранить
        </span>
      )}
    </>
  );
}
