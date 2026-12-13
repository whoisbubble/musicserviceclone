'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type {
  CollectionState,
  Track,
  UserCollection,
  CollectionTrackRecord,
} from '@/app/lib/types';

const STORAGE_KEY = 'bostoncrew_collection';

function getLocalCollection(): CollectionTrackRecord[] {
  if (typeof window === 'undefined') return [];
  try {
    const item = localStorage.getItem(STORAGE_KEY);
    const parsed = item ? JSON.parse(item) : [];
    return Array.isArray(parsed)
      ? parsed.filter((t) => t && typeof t.id === 'string' && Array.isArray(t.audios))
      : [];
  } catch (error) {
    console.error('Error reading collection from local storage', error);
    return [];
  }
}

function saveLocalCollection(tracks: CollectionTrackRecord[]) {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(tracks));
  } catch (error) {
    throw new Error(
      'Не удалось сохранить коллекцию: хранилище браузера недоступно или заполнено.',
      { cause: error },
    );
  }
}

export function useCollectionState() {
  return useQuery({
    queryKey: ['collection-state'],
    queryFn: async (): Promise<CollectionState> => {
      const tracks = getLocalCollection();
      return {
        trackIds: tracks.map((t) => t.id),
      };
    },
  });
}

export function useCollection() {
  return useQuery({
    queryKey: ['collection'],
    queryFn: async (): Promise<UserCollection> => {
      const tracks = getLocalCollection();
      return {
        id: 'local-collection',
        title: 'Личная коллекция',
        updatedAt: new Date().toISOString(),
        trackCount: tracks.length,
        tracks: tracks,
      };
    },
  });
}

export function useToggleCollectionTrack() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ track, isSaved }: { track: Track; isSaved: boolean }) => {
      const tracks = getLocalCollection();
      let newTracks: CollectionTrackRecord[];

      if (isSaved) {
        newTracks = tracks.filter((t) => t.id !== track.id);
      } else {
        newTracks = [
          { ...track, savedAt: new Date().toISOString() } as CollectionTrackRecord,
          ...tracks,
        ];
      }

      saveLocalCollection(newTracks);
      return { track, saved: !isSaved, newTracks };
    },
    onSuccess: (data) => {
      queryClient.setQueryData<CollectionState>(['collection-state'], {
        trackIds: data.newTracks.map((t) => t.id),
      });
      queryClient.setQueryData<UserCollection>(['collection'], {
        id: 'local-collection',
        title: 'Личная коллекция',
        updatedAt: new Date().toISOString(),
        trackCount: data.newTracks.length,
        tracks: data.newTracks,
      });
    },
  });
}
