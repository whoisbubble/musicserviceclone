import { NextResponse } from 'next/server';
import { getOptionalCollectionUser, getOrCreateCollection } from '@/app/lib/collection';
import { prisma } from '@/app/lib/prisma';

export async function GET() {
  const user = await getOptionalCollectionUser();

  if (!user) {
    return NextResponse.json({ ok: true, trackIds: [] });
  }

  const collection = await getOrCreateCollection(user.userId, user.email);
  const items = await prisma.collectionTrack.findMany({
    where: {
      collectionId: collection.id,
    },
    select: {
      trackId: true,
    },
  });

  return NextResponse.json({
    ok: true,
    trackIds: items.map((item) => item.trackId),
  });
}
