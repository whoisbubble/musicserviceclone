import type { NextRequest } from 'next/server';

export function sameOrigin(request: NextRequest) {
  const origin = request.headers.get('origin');
  if (!origin) return true;
  // Next can normalize localhost to 127.0.0.1 in nextUrl. Preserve the actual Host and port.
  const host = request.headers.get('host') || request.nextUrl.host;
  const protocol =
    request.headers.get('x-forwarded-proto')?.split(',')[0] ||
    request.nextUrl.protocol.slice(0, -1);
  return ['http', 'https'].includes(protocol) && origin === `${protocol}://${host}`;
}
