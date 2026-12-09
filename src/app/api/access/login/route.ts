import { NextRequest, NextResponse } from 'next/server';

const ACCESS_COOKIE = 'bc_friend';
const ACCESS_CODE = process.env.SITE_ACCESS_CODE || 'FRIENDS-8247';

export async function POST(request: NextRequest) {
  try {
    const body = (await request.json()) as { code?: string };
    const code = (body?.code || '').trim();

    if (!code || code !== ACCESS_CODE) {
      return NextResponse.json({ ok: false, error: 'invalid_code' }, { status: 401 });
    }

    const response = NextResponse.json({ ok: true });
    response.cookies.set(ACCESS_COOKIE, '1', {
      httpOnly: true,
      sameSite: 'lax',
      secure: process.env.NODE_ENV === 'production',
      path: '/',
      maxAge: 60 * 60 * 12,
    });

    return response;
  } catch {
    return NextResponse.json({ ok: false, error: 'bad_request' }, { status: 400 });
  }
}
