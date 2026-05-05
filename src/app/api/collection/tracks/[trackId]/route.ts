import { NextResponse } from 'next/server';
import { getOrCreateCollection, requireCollectionUser } from '@/app/lib/collection';
import { prisma } from '@/app/lib/prisma';

interface RouteContext {
  params: Promise<{
    trackId: string;
  }>;
}

export async function DELETE(_request: Request, context: RouteContext) {
  const user = await requireCollectionUser().catch(() => null);

  if (!user) {
    return NextResponse.json({ ok: false, error: 'unauthorized' }, { status: 401 });
  }

  const { trackId } = await context.params;
  const collection = await getOrCreateCollection(user.userId, user.email);

  await prisma.collectionTrack.deleteMany({
    where: {
      collectionId: collection.id,
      trackId,
    },
  });

  return NextResponse.json({ ok: true });
}
