import { NextRequest, NextResponse } from 'next/server';
const api = 'https://muzvizor.com/api/v1/';
export async function GET(request: NextRequest) {
  const id = request.nextUrl.searchParams.get('audioId');
  if (!id || !/^[a-zA-Z0-9-]{1,100}$/.test(id))
    return NextResponse.json({ error: 'Некорректный ID аудио' }, { status: 400 });
  const download = request.nextUrl.searchParams.get('download') === '1';
  try {
    const token = process.env.MUZVIZOR_TOKEN;
    const resolution = await fetch(`${api}audios/${id}/play/`, {
      method: 'POST',
      headers: {
        Accept: 'application/json',
        'Content-Type': 'application/json',
        ...(token ? { Authorization: `Token ${token}` } : {}),
      },
      body: JSON.stringify({ audio_id: id }),
      cache: 'no-store',
      signal: AbortSignal.timeout(20000),
    });
    if (!resolution.ok)
      return NextResponse.json(
        { error: 'Источник не отдал ссылку на аудио' },
        { status: resolution.status },
      );
    const data = await resolution.json();
    if (typeof data.url !== 'string')
      return NextResponse.json({ error: 'Аудио недоступно' }, { status: 404 });
    const url = new URL(data.url, 'https://muzvizor.com');
    if (url.protocol !== 'https:') throw new Error('Unsupported stream protocol');
    const range = request.headers.get('range');
    // API credentials never go to storage hosts. Signed source URLs authorize the stream.
    const stream = await fetch(url, {
      headers: {
        Accept: '*/*',
        ...(token && url.origin === 'https://muzvizor.com'
          ? { Authorization: `Token ${token}` }
          : {}),
        ...(range ? { Range: range } : {}),
      },
      cache: 'no-store',
      signal: AbortSignal.timeout(60000),
    });
    if (!stream.ok || !stream.body)
      return NextResponse.json({ error: 'Источник не отдал аудиофайл' }, { status: stream.status });
    const headers = new Headers({
      'Cache-Control': 'no-store',
      'X-Audio-Preview': String(Boolean(data.is_cropped)),
    });
    for (const name of ['Content-Type', 'Content-Length', 'Content-Range', 'Accept-Ranges']) {
      const value = stream.headers.get(name);
      if (value) headers.set(name, value);
    }
    const name = (request.nextUrl.searchParams.get('name') || id)
      .replace(/[<>:"/\\|?*\x00-\x1f]/g, '_')
      .slice(0, 160);
    headers.set(
      'Content-Disposition',
      `${download ? 'attachment' : 'inline'}; filename*=UTF-8''${encodeURIComponent(name + (data.is_cropped ? ' (preview)' : '') + '.mp3')}`,
    );
    return new NextResponse(stream.body, { status: stream.status, headers });
  } catch {
    return NextResponse.json(
      { error: 'Не удалось загрузить аудио. Повторите попытку.' },
      { status: 502 },
    );
  }
}
