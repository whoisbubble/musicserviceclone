'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useAccessState } from '@/app/components/providers/AccessProvider';
import type { CollectionState, Track, UserCollection } from '@/app/lib/types';

type CollectionResponse = {
  ok: boolean;
  collection: UserCollection;
};

type CollectionStateResponse = {
  ok: boolean;
  trackIds: string[];
};

type TogglePayload = {
  track: Track;
  isSaved: boolean;
};

async function readJson<T>(input: RequestInfo, init?: RequestInit) {
  const response = await fetch(input, init);
  const data = (await response.json().catch(() => null)) as T | null;

  if (!response.ok || !data) {
    throw new Error('collection_request_failed');
  }

  return data;
}

export function useCollectionState() {
  const access = useAccessState();

  return useQuery<CollectionState>({
    queryKey: ['collection-state', access.userId],
    enabled: access.isAuthenticated,
    staleTime: 30_000,
    queryFn: async () => {
      const data = await readJson<CollectionStateResponse>('/api/collection/state');
      return {
        trackIds: data.trackIds ?? [],
      };
    },
  });
}

export function useCollection() {
  const access = useAccessState();

  return useQuery<UserCollection>({
    queryKey: ['collection', access.userId],
    enabled: access.isAuthenticated,
    queryFn: async () => {
      const data = await readJson<CollectionResponse>('/api/collection');
      return data.collection;
    },
  });
}

export function useToggleCollectionTrack() {
  const access = useAccessState();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ track, isSaved }: TogglePayload) => {
      if (!access.isAuthenticated) {
        throw new Error('unauthorized');
      }

      if (isSaved) {
        await readJson(`/api/collection/tracks/${encodeURIComponent(track.id)}`, {
          method: 'DELETE',
        });
        return { track, saved: false };
      }

      await readJson('/api/collection/tracks', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(track),
      });

      return { track, saved: true };
    },
    onMutate: async ({ track, isSaved }) => {
      const stateKey = ['collection-state', access.userId];
      const collectionKey = ['collection', access.userId];

      await queryClient.cancelQueries({ queryKey: stateKey });
      await queryClient.cancelQueries({ queryKey: collectionKey });

      const previousState = queryClient.getQueryData<CollectionState>(stateKey);
      const previousCollection = queryClient.getQueryData<UserCollection>(collectionKey);

      queryClient.setQueryData<CollectionState>(stateKey, (current) => {
        const currentIds = current?.trackIds ?? [];

        return {
          trackIds: isSaved
            ? currentIds.filter((id) => id !== track.id)
            : currentIds.includes(track.id)
              ? currentIds
              : [track.id, ...currentIds],
        };
      });

      queryClient.setQueryData<UserCollection | undefined>(collectionKey, (current) => {
        if (!current) {
          return current;
        }

        if (isSaved) {
          const nextTracks = current.tracks.filter((item) => item.id !== track.id);

          return {
            ...current,
            trackCount: nextTracks.length,
            tracks: nextTracks,
          };
        }

        const existing = current.tracks.find((item) => item.id === track.id);
        const nextTrack = existing ?? { ...track, savedAt: new Date().toISOString() };

        return {
          ...current,
          trackCount: existing ? current.tracks.length : current.tracks.length + 1,
          tracks: existing
            ? current.tracks.map((item) => (item.id === track.id ? nextTrack : item))
            : [nextTrack, ...current.tracks],
        };
      });

      return {
        previousState,
        previousCollection,
      };
    },
    onError: (_error, _variables, context) => {
      if (context?.previousState) {
        queryClient.setQueryData(['collection-state', access.userId], context.previousState);
      }

      if (context?.previousCollection) {
        queryClient.setQueryData(['collection', access.userId], context.previousCollection);
      }
    },
    onSettled: async () => {
      await queryClient.invalidateQueries({ queryKey: ['collection-state', access.userId] });
      await queryClient.invalidateQueries({ queryKey: ['collection', access.userId] });
    },
  });
}
