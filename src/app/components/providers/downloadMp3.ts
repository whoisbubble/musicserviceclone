import { api } from '@/app/lib/api';
import type { Track } from '@/app/lib/types';

export function downloadMp3(track: Track, audioId: string, onError: (message: string) => void) {
  const version = track.audios?.find((item) => item.audio_id === audioId)?.version?.name;
  const suffix = track.audios?.length > 1 && version ? ` (${version})` : '';
  const url = api.getTrackDownloadUrl(audioId, `${track.artist} - ${track.title}${suffix}`);
  // getRandomValues is also available on local network addresses served over HTTP.
  const requestId = Array.from(crypto.getRandomValues(new Uint8Array(18)), (byte) =>
    byte.toString(16).padStart(2, '0'),
  ).join('');
  const cookie = `bc-file-${requestId}`;

  // Each response is either a native attachment or a small JSON error. Separate frames
  // keep rapid clicks from cancelling requests that are still waiting for headers.
  const frame = document.createElement('iframe');
  frame.hidden = true;
  frame.title = 'Передача MP3';
  frame.src = `${url}&requestId=${requestId}`;
  let checks = 0;
  const timer = window.setInterval(() => {
    // Only retire a frame once the server has handed off the attachment. If cookies
    // are blocked stop polling, but never abort an unconfirmed download on a timer.
    if (document.cookie.split('; ').includes(`${cookie}=1`)) {
      document.cookie = `${cookie}=; Path=/; Max-Age=0`;
      clearInterval(timer);
      frame.remove();
    } else if (++checks >= 240) clearInterval(timer);
  }, 500);
  frame.onload = () => {
    const doc = frame.contentDocument;
    if (doc?.URL === 'about:blank') return;
    clearInterval(timer);
    let message = 'Проверьте соединение и повторите попытку.';
    try {
      const data = JSON.parse(doc?.body?.textContent || '');
      if (typeof data.error === 'string' && data.error) message = data.error;
    } catch {
      /* The browser may have received a network error instead of JSON. */
    }
    frame.remove();
    onError(`Не удалось скачать «${track.title}». ${message}`);
  };
  document.body.append(frame);
}
