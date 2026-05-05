import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { getOrCreateCollection, requireCollectionUser } from '@/app/lib/collection';
import { prisma } from '@/app/lib/prisma';

const trackSchema = z.object({
  id: z.string().min(1),
  title: z.string().min(1),
  artist: z.string().min(1),
  bpm: z.number().int().nullable().optional(),
  key: z.string().nullable().optional(),
  language: z.string().nullable().optional(),
  stage: z.string().nullable().optional(),
  date_published: z.string().nullable().optional(),
  hit_year: z.number().int().nullable().optional(),
  in_top: z.boolean().optional(),
  genre: z
    .object({
      id: z.number().int(),
      name: z.string(),
      slug: z.string().optional(),
    })
    .nullable()
    .optional(),
  audios: z
    .array(
      z.object({
        audio_id: z.string(),
        length: z.number().int().nullable().optional(),
      })
    )
    .optional(),
});

export async function POST(request: NextRequest) {
  const user = await requireCollectionUser().catch(() => null);

  if (!user) {
    return NextResponse.json({ ok: false, error: 'unauthorized' }, { status: 401 });
  }

  const parsed = trackSchema.safeParse(await request.json().catch(() => null));

  if (!parsed.success) {
    return NextResponse.json({ ok: false, error: 'invalid_payload' }, { status: 400 });
  }

  const collection = await getOrCreateCollection(user.userId, user.email);
  const firstAudio = parsed.data.audios?.[0];

  await prisma.collectionTrack.upsert({
    where: {
      collectionId_trackId: {
        collectionId: collection.id,
        trackId: parsed.data.id,
      },
    },
    update: {
      title: parsed.data.title,
      artist: parsed.data.artist,
      bpm: parsed.data.bpm ?? null,
      musicalKey: parsed.data.key ?? null,
      language: parsed.data.language ?? null,
      stage: parsed.data.stage ?? null,
      datePublished: parsed.data.date_published ?? null,
      hitYear: parsed.data.hit_year ?? null,
      inTop: parsed.data.in_top ?? false,
      genreId: parsed.data.genre?.id ?? null,
      genreName: parsed.data.genre?.name ?? null,
      audioId: firstAudio?.audio_id ?? null,
      audioLength: firstAudio?.length ?? null,
    },
    create: {
      collectionId: collection.id,
      trackId: parsed.data.id,
      title: parsed.data.title,
      artist: parsed.data.artist,
      bpm: parsed.data.bpm ?? null,
      musicalKey: parsed.data.key ?? null,
      language: parsed.data.language ?? null,
      stage: parsed.data.stage ?? null,
      datePublished: parsed.data.date_published ?? null,
      hitYear: parsed.data.hit_year ?? null,
      inTop: parsed.data.in_top ?? false,
      genreId: parsed.data.genre?.id ?? null,
      genreName: parsed.data.genre?.name ?? null,
      audioId: firstAudio?.audio_id ?? null,
      audioLength: firstAudio?.length ?? null,
    },
  });

  return NextResponse.json({ ok: true });
}
