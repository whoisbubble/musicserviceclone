import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, rm, readFile, writeFile, stat, utimes } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { createPlaylistStore } from '../src/app/lib/playlistDb';
const item = (id: number) => ({ id, title: `Playlist ${id}`, count: 2 });
async function fixture(fn: (directory: string) => Promise<void>) {
  const dir = await mkdtemp(path.join(os.tmpdir(), 'bc-sync-'));
  try {
    await fn(dir);
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
}
test('scans beyond count through ID gaps and resumes from a durable cursor', () =>
  fixture(async (directory) => {
    const calls: number[] = [];
    const fetcher: typeof fetch = async (input) => {
      const endpoint = String(input);
      const id = Number(endpoint.match(/playlists\/(\d+)\//)?.[1]);
      if (!id) return Response.json({ count: 2 });
      calls.push(id);
      return [1, 8].includes(id) ? Response.json(item(id)) : new Response(null, { status: 404 });
    };
    const first = createPlaylistStore({
      directory,
      fetcher,
      batchSize: 3,
      lookahead: 10,
      delayMs: 0,
    });
    await first.syncPlaylistsInBackground();
    assert.equal((await first.getSyncStatus()).nextId, 4);
    const resumed = createPlaylistStore({
      directory,
      fetcher,
      batchSize: 10,
      lookahead: 10,
      delayMs: 0,
    });
    await resumed.syncPlaylistsInBackground({ force: true });
    assert.deepEqual(
      (await resumed.getLocalPlaylists()).map((p) => p.id),
      [1, 8],
    );
    assert.ok(calls.includes(8));
  }));
test('429 responses never consume the failed ID or erase the catalogue', () =>
  fixture(async (directory) => {
    let fail = true;
    const fetcher: typeof fetch = async (input) => {
      const id = Number(String(input).match(/playlists\/(\d+)\//)?.[1]);
      if (!id) return Response.json({ count: 3 });
      if (id === 2 && fail) return new Response(null, { status: 429 });
      return Response.json(item(id));
    };
    const store = createPlaylistStore({
      directory,
      fetcher,
      batchSize: 3,
      lookahead: 2,
      delayMs: 0,
    });
    await store.syncPlaylistsInBackground();
    assert.equal((await store.getSyncStatus()).nextId, 2);
    assert.equal((await store.getLocalPlaylists()).length, 1);
    assert.match((await store.getSyncStatus()).error!, /Лимит/);
    fail = false;
    await store.syncPlaylistsInBackground({ force: true });
    assert.equal((await store.getSyncStatus()).nextId, 5);
    assert.equal((await store.getSyncStatus()).error, null);
  }));
test('concurrent callers share one lease; corrupt data is preserved', () =>
  fixture(async (directory) => {
    let release!: () => void;
    const wait = new Promise<void>((resolve) => {
      release = resolve;
    });
    const fetcher: typeof fetch = async (input) => {
      if (String(input).endsWith('playlists/')) {
        await wait;
        return Response.json({ count: 1 });
      }
      return new Response(null, { status: 404 });
    };
    const a = createPlaylistStore({ directory, fetcher, batchSize: 1, delayMs: 0 });
    const task = a.syncPlaylistsInBackground();
    await new Promise((r) => setTimeout(r, 30));
    const b = createPlaylistStore({ directory, fetcher, batchSize: 1, delayMs: 0 });
    assert.equal((await b.syncPlaylistsInBackground()).isSyncing, true);
    release();
    await task;
    await writeFile(path.join(directory, 'playlists.json'), 'broken');
    await a.syncPlaylistsInBackground({ force: true });
    assert.equal(await readFile(path.join(directory, 'playlists.json'), 'utf8'), 'broken');
    assert.ok((await a.getSyncStatus()).error);
  }));

test('incremental sweeps stay bounded and catch new IDs, late publications and old holes', () =>
  fixture(async (directory) => {
    const records = new Set([20]);
    const calls: number[] = [];
    const fetcher: typeof fetch = async (input) => {
      const id = Number(String(input).match(/playlists\/(\d+)\//)?.[1]);
      if (!id) return Response.json({ count: 20 });
      calls.push(id);
      return records.has(id) ? Response.json(item(id)) : new Response(null, { status: 404 });
    };
    const options = { directory, fetcher, batchSize: 64, lookahead: 4, delayMs: 0 };
    const store = createPlaylistStore(options);
    const first = await store.syncPlaylistsInBackground();
    assert.ok(first.lastCompletedAt);
    const db = path.join(directory, 'playlists.json');
    await utimes(db, 100, 100);
    const unchanged = await store.syncPlaylistsInBackground({ force: true });
    assert.equal(unchanged.revision, first.revision);
    assert.equal((await stat(db)).mtimeMs, 100_000);
    records.add(21); // Near the catalogue tail, after discovery had passed this ID.
    records.add(2); // An old missing ID, now visible.
    records.add(51); // Several windows beyond the last known ID.
    for (let sweep = 0; sweep < 10; sweep++) {
      calls.length = 0;
      const resumed = createPlaylistStore(options);
      await resumed.syncPlaylistsInBackground({ force: true });
      assert.ok(calls.length <= 15 + 4 + 10, 'recent, discovery and rotation windows stay bounded');
      if (!sweep) assert.ok(calls.includes(21));
    }
    assert.deepEqual(new Set((await store.getLocalPlaylists()).map((p) => p.id)), records);
    assert.ok((await store.getSyncStatus()).revision! > first.revision!);
  }));

test('migrates a long legacy sweep and retries the same recent ID after a rate limit', () =>
  fixture(async (directory) => {
    const calls: number[] = [];
    let fail = false;
    const fetcher: typeof fetch = async (input) => {
      const id = Number(String(input).match(/playlists\/(\d+)\//)?.[1]);
      if (!id) return Response.json({ count: 1 });
      calls.push(id);
      if (id === 2 && fail) return new Response(null, { status: 429 });
      return id === 1 ? Response.json(item(id)) : new Response(null, { status: 404 });
    };
    const options = { directory, fetcher, batchSize: 64, lookahead: 4, delayMs: 0 };
    const store = createPlaylistStore(options);
    const legacy = { ...(await store.syncPlaylistsInBackground()), nextId: 1, horizon: 40_000 };
    delete legacy.recentNextId;
    delete legacy.recentEnd;
    await writeFile(path.join(directory, 'playlist-sync.json'), JSON.stringify(legacy));
    fail = true;
    const interrupted = await store.syncPlaylistsInBackground({ force: true });
    assert.match(interrupted.error!, /Лимит/);
    assert.equal(interrupted.recentNextId, 2);
    fail = false;
    calls.length = 0;
    const resumed = await createPlaylistStore(options).syncPlaylistsInBackground({ force: true });
    assert.equal(calls[0], 2);
    assert.ok(calls.includes(40_000));
    assert.equal(resumed.nextId, 40_001);
    assert.equal(resumed.error, null);
  }));
