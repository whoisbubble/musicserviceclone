import { setTimeout as sleep } from 'node:timers/promises';

const origin = 'https://muzvizor.com';
export class SourceError extends Error {
  constructor(
    public status: number,
    message: string,
    public delayMs = 0,
  ) {
    super(message);
  }
}

function auth() {
  const token = process.env.MUZVIZOR_TOKEN;
  return token ? { Authorization: `Token ${token}` } : undefined;
}

async function checkResponse(response: Response) {
  if (response.ok) return;
  await response.body?.cancel().catch(() => undefined);
  const status = response.status;
  const message =
    status === 401 || status === 403
      ? 'Источник отказал в доступе. Проверьте токен и доступ к треку.'
      : status === 429
        ? 'Источник временно ограничил число запросов.'
        : `Ошибка источника (HTTP ${status}).`;
  throw new SourceError(status, message, Number(response.headers.get('retry-after')) * 1000 || 0);
}

export async function getSourceJson(endpoint: string, body?: object, signal?: AbortSignal) {
  const timeout = AbortSignal.timeout(20000);
  const response = await fetch(`${origin}/api/v1/${endpoint}`, {
    method: body ? 'POST' : 'GET',
    headers: { Accept: 'application/json', 'Content-Type': 'application/json', ...auth() },
    body: body && JSON.stringify(body),
    cache: 'no-store',
    signal: signal ? AbortSignal.any([signal, timeout]) : timeout,
  });
  await checkResponse(response);
  return response.json();
}

export async function withRetries<T>(work: () => Promise<T>, signal?: AbortSignal, attempts = 3) {
  for (let n = 1; ; n++) {
    signal?.throwIfAborted();
    try {
      return await work();
    } catch (error) {
      const status = error instanceof SourceError ? error.status : 0;
      const delay = error instanceof SourceError ? error.delayMs : 0;
      const code = (error as NodeJS.ErrnoException)?.code;
      if (
        n >= attempts ||
        (status && status < 500 && ![408, 429].includes(status)) ||
        delay > 30000 ||
        ['ENOSPC', 'EACCES', 'EPERM', 'EROFS'].includes(code || '')
      )
        throw error;
      await sleep(Math.max(delay, 500 * 2 ** (n - 1)), undefined, { signal });
    }
  }
}

export async function openAudio(
  id: string,
  options: { range?: string | null; ifRange?: string | null; signal?: AbortSignal } = {},
) {
  if (!/^[a-zA-Z0-9-]{1,100}$/.test(id)) throw new SourceError(400, 'Некорректный ID аудио');
  const data = await getSourceJson(`audios/${id}/play/`, { audio_id: id }, options.signal);
  if (typeof data?.url !== 'string' || !data.url) throw new SourceError(404, 'Аудио недоступно');
  const url = new URL(data.url, origin);
  if (url.protocol !== 'https:') throw new SourceError(400, 'Неподдерживаемая ссылка');

  // Only time out the connection. A long mix or paused player can stay open indefinitely.
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 30000);
  let stream;
  try {
    stream = await fetch(url, {
      headers: {
        Accept: '*/*',
        'Accept-Encoding': 'identity',
        ...(url.origin === origin ? auth() : undefined),
        ...(options.range ? { Range: options.range } : undefined),
        ...(options.range && options.ifRange ? { 'If-Range': options.ifRange } : undefined),
      },
      cache: 'no-store',
      signal: options.signal
        ? AbortSignal.any([controller.signal, options.signal])
        : controller.signal,
    });
  } finally {
    clearTimeout(timer);
  }
  await checkResponse(stream);
  const mime = stream.headers.get('content-type')?.split(';')[0].trim().toLowerCase();
  if (
    !stream.body ||
    stream.headers.get('content-length') === '0' ||
    (mime &&
      !mime.startsWith('audio/') &&
      !['application/octet-stream', 'binary/octet-stream', 'application/mp3'].includes(mime))
  ) {
    await stream.body?.cancel().catch(() => undefined);
    throw new SourceError(502, 'Источник не вернул аудиофайл.');
  }
  return { stream, preview: Boolean(data.is_cropped) };
}

export function disposition(name: string, extension: string, attachment = true) {
  const clean =
    Array.from(name.replace(/[<>:"/\\|?*\x00-\x1f]/g, '_'))
      .slice(0, 120)
      .join('')
      .trim() || 'music';
  const encoded = encodeURIComponent(clean + extension).replace(
    /['()*]/g,
    (c) => '%' + c.charCodeAt(0).toString(16).toUpperCase(),
  );
  return `${attachment ? 'attachment' : 'inline'}; filename*=UTF-8''${encoded}`;
}
