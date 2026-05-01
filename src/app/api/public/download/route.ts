import { NextRequest, NextResponse } from 'next/server';

export async function GET(request: NextRequest) {
  const audioId = request.nextUrl.searchParams.get('audioId');
  if (!audioId) {
    return NextResponse.json({ error: 'audioId is required' }, { status: 400 });
  }

  const redirectUrl = new URL('/api/public/play', request.nextUrl.origin);
  redirectUrl.searchParams.set('audioId', audioId);
  redirectUrl.searchParams.set('download', '1');

  return NextResponse.redirect(redirectUrl);
}
