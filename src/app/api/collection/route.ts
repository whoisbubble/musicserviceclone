import { NextResponse } from 'next/server';
import {
  getCollectionByUser,
  getOptionalCollectionUser,
  serializeCollection,
} from '@/app/lib/collection';

export async function GET() {
  const user = await getOptionalCollectionUser();

  if (!user) {
    return NextResponse.json({ ok: false, error: 'unauthorized' }, { status: 401 });
  }

  const collection = await getCollectionByUser(user.userId, user.email);

  return NextResponse.json({
    ok: true,
    collection: serializeCollection(collection),
  });
}
