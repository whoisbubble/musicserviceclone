import test, { type TestContext } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { randomUUID } from 'node:crypto';
import { NextRequest } from 'next/server';
import { publishFile } from '../src/app/lib/storage';
import { downloadAudio } from '../src/app/lib/archiveFiles';
import { sameOrigin } from '../src/app/lib/requestOrigin';
import type { Job } from '../src/app/lib/archiveQueue';
import type { Track } from '../src/app/lib/types';

async function temporary(t: TestContext) {
  const directory = await fs.mkdtemp(path.join(os.tmpdir(), 'bc-archive-'));
  t.after(() => fs.rm(directory, { recursive: true, force: true }));
  return directory;
}

test('Windows sharing violations retry before publishing a status file', async () => {
  let calls = 0;
  await publishFile('temp', 'job.json', async () => {
    if (++calls < 3)
      throw Object.assign(new Error('locked'), { code: calls === 1 ? 'EPERM' : 'EBUSY' });
  });
  assert.equal(calls, 3);
  await assert.rejects(
    publishFile('temp', 'job.json', async () => {
      throw Object.assign(new Error('no space'), { code: 'ENOSPC' });
    }),
    /no space/,
  );
});

test('same origin uses the desktop Host including the port', () => {
  function request(origin: string) {
    return new NextRequest('http://127.0.0.1:3001/api/collection/download', {
      headers: { host: 'localhost:3001', origin },
    });
  }
  assert.equal(sameOrigin(request('http://localhost:3001')), true);
  assert.equal(sameOrigin(request('http://localhost:3000')), false);
  assert.equal(sameOrigin(request('http://example.org')), false);
});

test('truncated audio resumes from the validated byte offset without sharing credentials with storage', async (t) => {
  const file = path.join(await temporary(t), 'track.mp3');
  let calls = 0;
  const previous = process.env.MUZVIZOR_TOKEN;
  process.env.MUZVIZOR_TOKEN = 'fake-test-value';
  t.after(() => {
    if (previous === undefined) delete process.env.MUZVIZOR_TOKEN;
    else process.env.MUZVIZOR_TOKEN = previous;
  });
  t.mock.method(globalThis, 'fetch', async (url: string | URL, init: RequestInit) => {
    const headers = new Headers(init.headers);
    if (init.method === 'POST') {
      assert.equal(headers.get('Authorization'), 'Token fake-test-value');
      return Response.json({ url: 'https://files.example.org/1.mp3' });
    }
    assert.equal(headers.has('Authorization'), false);
    assert.equal(String(url), 'https://files.example.org/1.mp3');
    if (++calls === 1)
      return new Response(Buffer.from('abc'), {
        headers: { 'Content-Length': '6', ETag: '"track"' },
      });
    assert.equal(headers.get('Range'), 'bytes=3-');
    assert.equal(headers.get('If-Range'), '"track"');
    return new Response(Buffer.from('def'), {
      status: 206,
      headers: { 'Content-Range': 'bytes 3-5/6', ETag: '"track"' },
    });
  });
  assert.equal(await downloadAudio('test', file), false);
  assert.equal(await fs.readFile(file, 'utf8'), 'abcdef');
  assert.equal(calls, 2);
  assert.deepEqual(await fs.readdir(path.dirname(file)), ['track.mp3']);
});

test('a 200 response replaces the old partial instead of appending to it', async (t) => {
  const file = path.join(await temporary(t), 'track.mp3');
  await fs.writeFile(file + '.part', 'old');
  await fs.writeFile(file + '.part.json', JSON.stringify({ id: 'test', total: 6, preview: true }));
  t.mock.method(globalThis, 'fetch', async (_url: string, init: RequestInit) =>
    init.method === 'POST'
      ? Response.json({ url: '/file' })
      : new Response(Buffer.from('new audio')),
  );
  await downloadAudio('test', file);
  assert.equal(await fs.readFile(file, 'utf8'), 'new audio');
});

test('restart drains a queue, skips cached MP3s, isolates refusals, excludes partial files and serves byte ranges', async (t) => {
  const directory = await temporary(t);
  const old = process.env.PLAYLIST_DATA_DIR;
  process.env.PLAYLIST_DATA_DIR = directory;
  t.after(() => {
    if (old === undefined) delete process.env.PLAYLIST_DATA_DIR;
    else process.env.PLAYLIST_DATA_DIR = old;
  });
  const { readJob, saveJob, runArchiveQueue, archivePath } =
    await import('../src/app/lib/archiveQueue');
  const { archiveGet, archivePost } = await import('../src/app/lib/archiveJobs');
  function job(ids: string[]): Job {
    const tracks = ids.map((id) => ({
      id,
      artist: 'DJ',
      title: id,
      audios: [{ audio_id: id }],
    })) as Track[];
    return {
      id: randomUUID(),
      title: 'Микс',
      source: { kind: 'collection', tracks },
      status: 'queued',
      updatedAt: 0,
      progress: 0,
      total: 0,
      failed: 0,
    };
  }
  const first = job(['cached', 'denied', 'ok']);
  first.status = 'downloading';
  const second = job(['denied']);
  await saveJob(first);
  await saveJob(second);
  const audio = path.join(directory, 'archives', first.id, 'audio');
  await fs.mkdir(audio);
  await fs.writeFile(path.join(audio, '001 - DJ - cached.mp3'), 'from cache');
  await fs.writeFile(path.join(audio, 'unrelated.part'), 'unfinished');
  const requested: string[] = [];
  let retry = false;
  t.mock.method(globalThis, 'fetch', async (url: URL | string, init: RequestInit) => {
    if (init.method === 'POST') {
      const id = JSON.parse(String(init.body)).audio_id;
      requested.push(id);
      if (id === 'denied' && !retry) return new Response(null, { status: 403 });
      return Response.json({ url: '/file', is_cropped: id === 'ok' });
    }
    return new Response(Buffer.from('audio'));
  });
  await Promise.all([runArchiveQueue(), runArchiveQueue()]);
  const completed = await readJob(first.id);
  assert.equal(completed?.status, 'ready');
  assert.equal(completed.failed, 1);
  assert.deepEqual(completed.previews, ['ok']);
  assert.equal((await readJob(second.id))?.status, 'error');
  assert.deepEqual(requested.sort(), ['denied', 'denied', 'ok']);
  const zip = await fs.readFile(archivePath(first.id));
  assert.ok(zip.includes('from cache'));
  assert.ok(zip.includes('FAILED.txt'));
  assert.ok(zip.includes('PREVIEWS.txt'));
  assert.ok(!zip.includes('unfinished'));
  const link = `http://localhost/api/collection/download?jobId=${first.id}`;
  const get = (range: string, validator?: string) =>
    archiveGet(
      new NextRequest(link, {
        headers: { range, ...(validator ? { 'if-range': validator } : {}) },
      }),
    );
  const start = await get('bytes=0-5');
  assert.equal(start.status, 206);
  assert.equal(start.headers.get('content-range'), `bytes 0-5/${zip.length}`);
  assert.deepEqual(Buffer.from(await start.arrayBuffer()), zip.subarray(0, 6));
  const tail = await get('bytes=-4', start.headers.get('etag')!);
  assert.deepEqual(Buffer.from(await tail.arrayBuffer()), zip.subarray(-4));
  assert.equal((await get('bytes=500000-')).status, 416);
  const changed = await get('bytes=3-', '"changed"');
  assert.equal(changed.status, 200);
  assert.deepEqual(Buffer.from(await changed.arrayBuffer()), zip);
  retry = true;
  requested.length = 0;
  await saveJob({ ...completed, status: 'queued' });
  await runArchiveQueue();
  assert.deepEqual(requested, ['denied']);
  assert.equal((await readJob(first.id))?.failed, 0);
  assert.ok(!(await fs.readFile(archivePath(first.id))).includes('FAILED.txt'));
  await fs.unlink(archivePath(first.id));
  assert.equal((await archiveGet(new NextRequest(link + '&action=status'))).status, 410);
  assert.equal(
    (
      await archivePost(
        new NextRequest(link, { method: 'POST', body: '{"tracks":[null]}' }),
        'collection',
      )
    ).status,
    400,
  );
});
