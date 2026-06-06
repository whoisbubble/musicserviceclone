'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type { CollectionState, Track, UserCollection } from '@/app/lib/types';

const STORAGE_KEY = 'bostoncrew_collection';

function getLocalCollection(): Track[] {
  if (typeof window === 'undefined') return [];
  try {
    const item = localStorage.getItem(STORAGE_KEY);
    return item ? JSON.parse(item) : [];
  } catch (error) {
    console.error('Error reading collection from local storage', error);
    return [];
  }
}

function saveLocalCollection(tracks: Track[]) {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(tracks));
  } catch (error) {
    console.error('Error saving collection to local storage', error);
  }
}

export function useCollectionState() {
  return useQuery<CollectionState>({
    queryKey: ['collection-state'],
    queryFn: async () => {
      const tracks = getLocalCollection();
      return {
        trackIds: tracks.map((t) => t.id),
      };
    },
  });
}

export function useCollection() {
  return useQuery<UserCollection>({
    queryKey: ['collection'],
    queryFn: async () => {
      const tracks = getLocalCollection();
      return {
        id: 'local-collection',
        title: 'Личная коллекция',
        userId: 'local-user',
        createdAt: new Date().toISOString(),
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
      let newTracks: Track[];
      
      if (isSaved) {
        newTracks = tracks.filter((t) => t.id !== track.id);
      } else {
        newTracks = [{ ...track, savedAt: new Date().toISOString() }, ...tracks];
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
        userId: 'local-user',
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        trackCount: data.newTracks.length,
        tracks: data.newTracks,
      });
    },
  });
}
