import { getServerSession } from 'next-auth';
import { authOptions } from '@/app/api/auth/[...nextauth]/authOptions';
import { getSessionUserId } from '@/app/lib/auth';
import { prisma } from '@/app/lib/prisma';
import type { Track, UserCollection } from '@/app/lib/types';

const FALLBACK_GENRE = {
  id: 0,
  name: 'Unknown',
  slug: 'unknown',
};

function normalizeStage(value?: string | null): Track['stage'] {
  if (value === 'warmup' || value === 'deep') {
    return value;
  }

  return 'prime';
}

export async function getOptionalCollectionUser() {
  const session = await getServerSession(authOptions);
  const userId = getSessionUserId(session);

  if (!userId) {
    return null;
  }

  return {
    userId,
    email: session?.user?.email ?? null,
  };
}

export async function requireCollectionUser() {
  const user = await getOptionalCollectionUser();

  if (!user) {
    throw new Error('UNAUTHORIZED');
  }

  return user;
}

export async function getOrCreateCollection(userId: string, email?: string | null) {
  return prisma.collection.upsert({
    where: { userId },
    update: email
      ? {
          title: buildCollectionTitle(email),
        }
      : {},
    create: {
      userId,
      title: buildCollectionTitle(email ?? null),
    },
  });
}

export async function getCollectionByUser(userId: string, email?: string | null) {
  const collection = await getOrCreateCollection(userId, email);

  return prisma.collection.findUniqueOrThrow({
    where: { id: collection.id },
    include: {
      tracks: {
        orderBy: {
          createdAt: 'desc',
        },
      },
    },
  });
}

export function serializeCollection(collection: Awaited<ReturnType<typeof getCollectionByUser>>): UserCollection {
  return {
    id: collection.id,
    title: collection.title,
    updatedAt: collection.updatedAt.toISOString(),
    trackCount: collection.tracks.length,
    tracks: collection.tracks.map((item) => ({
      id: item.trackId,
      title: item.title,
      artist: item.artist,
      bpm: item.bpm ?? 0,
      key: item.musicalKey ?? '',
      language: item.language ?? 'RUS',
      stage: normalizeStage(item.stage),
      date_published: item.datePublished ?? '',
      hit_year: item.hitYear,
      in_top: item.inTop,
      genre:
        item.genreId || item.genreName
          ? {
              id: item.genreId ?? 0,
              name: item.genreName ?? FALLBACK_GENRE.name,
              slug: FALLBACK_GENRE.slug,
            }
          : FALLBACK_GENRE,
      audios: item.audioId
        ? [
            {
              audio_id: item.audioId,
              version: {
                id: 0,
                name: 'Collection',
                slug: 'collection',
              },
              length: item.audioLength ?? 0,
              download: true,
            },
          ]
        : [],
      savedAt: item.createdAt.toISOString(),
    })),
  };
}

export function buildCollectionTitle(email: string | null) {
  if (!email) {
    return 'Личная коллекция';
  }

  const localPart = email.split('@')[0]?.trim();

  if (!localPart) {
    return 'Личная коллекция';
  }

  return `Коллекция ${localPart}`;
}
