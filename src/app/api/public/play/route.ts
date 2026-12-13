import { NextRequest, NextResponse } from 'next/server';
import { disposition, openAudio, SourceError, withRetries } from '@/app/lib/audioSource';

export async function GET(request: NextRequest) {
  const params = request.nextUrl.searchParams;
  const id = params.get('audioId') || '';
  try {
    const { stream, preview } = await withRetries(
      () =>
        openAudio(id, {
          range: request.headers.get('range'),
          ifRange: request.headers.get('if-range'),
          signal: request.signal,
        }),
      request.signal,
      2,
    );
    const headers = new Headers({
      'Cache-Control': 'private, no-store',
      'X-Audio-Preview': String(preview),
      'Content-Disposition': disposition(
        params.get('name') || id,
        preview ? ' (preview).mp3' : '.mp3',
        params.get('download') === '1',
      ),
    });
    for (const name of [
      'Content-Type',
      'Content-Length',
      'Content-Range',
      'Accept-Ranges',
      'ETag',
      'Last-Modified',
    ]) {
      const value = stream.headers.get(name);
      if (value) headers.set(name, value);
    }
    const response = new NextResponse(stream.body, { status: stream.status, headers });
    const requestId = params.get('requestId');
    if (params.get('download') === '1' && requestId && /^[a-f0-9-]{36}$/.test(requestId)) {
      response.cookies.set('bc-file-' + requestId, '1', {
        sameSite: 'strict',
        maxAge: 120,
        path: '/',
      });
    }
    return response;
  } catch (error) {
    if (error instanceof SourceError)
      return NextResponse.json({ error: error.message }, { status: error.status });
    return NextResponse.json(
      { error: 'Не удалось загрузить аудио. Повторите попытку.' },
      { status: 502 },
    );
  }
}
