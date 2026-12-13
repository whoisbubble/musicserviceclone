import fs from 'node:fs/promises';
import { createWriteStream } from 'node:fs';
import { Readable } from 'node:stream';
import { pipeline } from 'node:stream/promises';
import { randomUUID } from 'node:crypto';
import { ZipFile } from 'yazl';
import { openAudio, SourceError, withRetries } from './audioSource';
import { publishFile, writeJsonAtomic } from './storage';

export async function fileSize(file: string) {
  try {
    return (await fs.stat(file)).size;
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === 'ENOENT') return 0;
    throw error;
  }
}

type PartialInfo = { id: string; preview: boolean; total: number; validator: string | null };

export async function downloadAudio(id: string, file: string) {
  const part = file + '.part';
  const infoPath = part + '.json';
  async function reset() {
    await fs.rm(part, { force: true });
    await fs.rm(infoPath, { force: true });
  }
  return withRetries(async () => {
    let offset = await fileSize(part);
    let meta: PartialInfo | undefined;
    if (offset) {
      try {
        meta = JSON.parse(await fs.readFile(infoPath, 'utf8'));
      } catch (error) {
        if (!(error instanceof SyntaxError) && (error as NodeJS.ErrnoException).code !== 'ENOENT')
          throw error;
        // Old partials lack a source and size. They cannot be safely appended to.
      }
      if (!meta || meta.id !== id || !meta.total || offset > meta.total) {
        await reset();
        offset = 0;
      } else if (offset === meta.total) {
        await publishFile(part, file);
        await fs.rm(infoPath, { force: true });
        return meta.preview;
      }
    }
    const controller = new AbortController();
    const { stream, preview } = await openAudio(id, {
      range: offset ? `bytes=${offset}-` : undefined,
      ifRange: meta?.validator,
      signal: controller.signal,
    }).catch(async (error) => {
      if (offset && error instanceof SourceError && error.status === 416) {
        await reset();
        throw new Error('Range rejected');
      }
      throw error;
    });
    let timer: ReturnType<typeof setTimeout> | undefined;
    try {
      const validator = stream.headers.get('etag') || stream.headers.get('last-modified');
      const length = Number(stream.headers.get('content-length')) || 0;
      let total = length;
      if (stream.status === 206) {
        const match = /^bytes (\d+)-(\d+)\/(\d+)$/.exec(stream.headers.get('content-range') || '');
        if (
          !match ||
          +match[1] !== offset ||
          +match[2] < offset ||
          +match[2] >= +match[3] ||
          (length && +match[2] + 1 - offset !== length) ||
          (offset &&
            (meta?.total !== +match[3] ||
              meta.preview !== preview ||
              (meta.validator && meta.validator !== validator)))
        ) {
          await reset();
          throw new Error('Source changed');
        }
        total = +match[3];
      } else if (offset) {
        // Source ignored Range or the validator changed. Replace, never append, a 200.
        await reset();
        offset = 0;
      }
      await writeJsonAtomic(infoPath, { id, preview, total, validator });
      const refresh = () => {
        if (timer) timer.refresh();
        else timer = setTimeout(() => controller.abort(), 45000);
      };
      refresh();
      const input = Readable.fromWeb(stream.body! as import('node:stream/web').ReadableStream);
      const transfer = pipeline(input, createWriteStream(part, { flags: offset ? 'a' : 'w' }), {
        signal: controller.signal,
      });
      input.on('data', refresh);
      await transfer;
      const size = await fileSize(part);
      if (!size || (total && size !== total)) throw new Error('Incomplete audio');
      await publishFile(part, file);
      await fs.rm(infoPath, { force: true });
      return preview;
    } finally {
      clearTimeout(timer);
      controller.abort();
    }
  });
}

export type ArchiveFile = { path: string; name: string };
export async function writeZip(
  target: string,
  files: ArchiveFile[],
  notes: Record<string, string>,
) {
  const temp = `${target}.${randomUUID()}.tmp`;
  const zip = new ZipFile();
  const stream = zip.outputStream as Readable;
  zip.on('error', (error) => stream.destroy(error));
  try {
    // MP3 files are already compressed. Keep at most one audio stream open.
    for (const file of files) zip.addFile(file.path, file.name, { compress: false });
    for (const [name, text] of Object.entries(notes)) zip.addBuffer(Buffer.from(text), name);
    const output = pipeline(stream, createWriteStream(temp, { flags: 'wx' }));
    zip.end();
    await output;
    await publishFile(temp, target);
  } finally {
    await fs.unlink(temp).catch(() => undefined);
  }
}
