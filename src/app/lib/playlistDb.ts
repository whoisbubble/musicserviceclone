import fs from 'node:fs/promises';
import path from 'node:path';
import { writeJsonAtomic } from './storage';
import type { Playlist } from './types';

export interface SyncState {
  version: 1;
  nextId: number;
  horizon: number;
  refreshOffset: number;
  // Optional fields keep pre-existing checkpoints readable.
  refreshEnd?: number;
  recentNextId?: number;
  recentEnd?: number;
  revision?: number;
  total: number;
  checked: number;
  added: number;
  updated: number;
  lastStartedAt: string | null;
  lastCompletedAt: string | null;
  nextRunAt: string | null;
  error: string | null;
}
const initialState = (): SyncState => ({
  version: 1,
  nextId: 1,
  horizon: 0,
  refreshOffset: 0,
  total: 0,
  checked: 0,
  added: 0,
  updated: 0,
  lastStartedAt: null,
  lastCompletedAt: null,
  nextRunAt: null,
  error: null,
});
type Options = {
  directory?: string;
  fetcher?: typeof fetch;
  batchSize?: number;
  lookahead?: number;
  delayMs?: number;
  intervalMs?: number;
};

// A persistent volume shared by the web process and optional worker. Each batch
// holds an exclusive lease and replaces its checkpoint atomically.
export function createPlaylistStore(options: Options = {}) {
  const directory =
    options.directory ?? process.env.PLAYLIST_DATA_DIR ?? path.join(process.cwd(), 'data');
  const fetcher = options.fetcher ?? fetch;
  const batchSize = options.batchSize ?? 60;
  const lookahead = options.lookahead ?? 500;
  const delayMs = options.delayMs ?? 120;
  const intervalMs = options.intervalMs ?? 6 * 60 * 60 * 1000;
  const dbPath = path.join(directory, 'playlists.json');
  const statePath = path.join(directory, 'playlist-sync.json');
  const lockPath = path.join(directory, 'playlist-sync.lock');
  const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));
  async function readJson<T>(file: string, fallback: T): Promise<T> {
    try {
      return JSON.parse(await fs.readFile(file, 'utf8')) as T;
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code === 'ENOENT') return fallback;
      throw error;
    }
  }
  async function getLocalPlaylists(): Promise<Playlist[]> {
    return readJson(dbPath, []);
  }
  async function locked() {
    try {
      return Date.now() - (await fs.stat(lockPath)).mtimeMs < 120_000;
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code === 'ENOENT') return false;
      throw error;
    }
  }
  async function getSyncStatus() {
    return { ...(await readJson(statePath, initialState())), isSyncing: await locked() };
  }
  async function request(endpoint: string): Promise<unknown | null> {
    const token = process.env.MUZVIZOR_TOKEN;
    for (let attempt = 0; attempt < 3; attempt++) {
      let response: Response;
      try {
        response = await fetcher(`https://muzvizor.com/api/v1/${endpoint}`, {
          headers: {
            Accept: 'application/json',
            ...(token ? { Authorization: `Token ${token}` } : {}),
          },
          cache: 'no-store',
          signal: AbortSignal.timeout(12_000),
        });
      } catch {
        if (attempt === 2) throw new Error('Источник не отвечает. Повторим с того же номера.');
        await sleep(500 * (attempt + 1));
        continue;
      }
      if (response.status === 404) return null;
      if (response.status === 401 || response.status === 403)
        throw new Error('Источник ограничил доступ. Проверьте MUZVIZOR_TOKEN на сервере.');
      if (response.status === 429)
        throw new Error('Лимит запросов источника. Повторим позже с того же номера.');
      if (!response.ok) {
        if (response.status >= 500 && attempt < 2) {
          await sleep(500 * (attempt + 1));
          continue;
        }
        throw new Error(`Источник вернул ошибку ${response.status}. Прогресс сохранён.`);
      }
      return response.json();
    }
    throw new Error('Не удалось получить ответ источника.');
  }
  function normalize(value: unknown, expectedId: number): Playlist {
    const data = value as Partial<Playlist> | null;
    if (!data || Number(data.id) !== expectedId || typeof data.title !== 'string')
      throw new Error(`Некорректный ответ для плейлиста ${expectedId}. Прогресс сохранён.`);
    return {
      id: expectedId,
      title: data.title,
      description: typeof data.description === 'string' ? data.description : '',
      thumbnail: typeof data.thumbnail === 'string' ? data.thumbnail : '',
      genres: Array.isArray(data.genres) ? data.genres.map(Number).filter(Number.isFinite) : [],
      count: Number(data.count) || 0,
      founded_tracks: [],
      download: Boolean(data.download),
      date_updated: data.date_updated || '',
      has_mixtape: Boolean(data.has_mixtape),
      user_playlist: Boolean(data.user_playlist),
    };
  }
  async function syncPlaylistsInBackground({
    force = false,
    full = false,
  }: { force?: boolean; full?: boolean } = {}) {
    await fs.mkdir(directory, { recursive: true });
    // Only remove an expired lock. Never unlink a live lock between check and open.
    try {
      const stat = await fs.stat(lockPath);
      if (Date.now() - stat.mtimeMs < 120_000) return getSyncStatus();
      await fs.unlink(lockPath);
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code !== 'ENOENT') throw error;
    }
    let lease;
    try {
      lease = await fs.open(lockPath, 'wx');
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code === 'EEXIST') return getSyncStatus();
      throw error;
    }
    let state: SyncState | undefined;
    let records: Map<number, Playlist> | undefined;
    let catalogueChanged = false;
    const checkpoint = async () => {
      if (!state || !records) return;
      state.total = records.size;
      if (catalogueChanged) {
        await writeJsonAtomic(dbPath, [...records.values()]);
        state.revision = (state.revision ?? 0) + 1;
        catalogueChanged = false;
      }
      await writeJsonAtomic(statePath, state);
      const now = new Date();
      await fs.utimes(lockPath, now, now);
    };
    try {
      state = await readJson(statePath, initialState());
      if (!force && state.nextRunAt && Date.parse(state.nextRunAt) > Date.now())
        return { ...state, isSyncing: false };
      const cached = await getLocalPlaylists();
      records = new Map(cached.map((item) => [item.id, item]));
      catalogueChanged = records.size !== cached.length;
      const maxKnown = Math.max(0, ...records.keys());
      if (full || (state.total > 0 && !records.size)) {
        state.nextId = 1;
        state.horizon = 0;
        state.lastCompletedAt = null;
        state.refreshOffset = 0;
        state.refreshEnd = 0;
        state.recentNextId = 0;
        state.recentEnd = 0;
      }
      // Recheck the latest known IDs first, even if discovery has moved far ahead.
      // Both cursors survive restarts, including an error in the middle of this window.
      const queueRecent = (maxId: number) => {
        state!.recentNextId = Math.max(1, maxId - 10);
        state!.recentEnd = Math.min(maxId + Math.min(50, lookahead), state!.nextId - 1);
      };
      if (state.lastCompletedAt && state.recentNextId === undefined) {
        // Legacy checkpoints rewound the cursor after each sweep. The preceding
        // horizon was already scanned; continue from its first unexamined ID.
        state.nextId = Math.max(state.nextId, state.horizon - lookahead + 1);
        queueRecent(maxKnown);
      }
      if (!state.horizon) {
        const info = (await request('playlists/')) as { count?: number } | null;
        // Count is a lower bound, NEVER the maximum ID. Continue through gaps.
        state.horizon = Math.max(maxKnown, Number(info?.count) || 0, state.nextId) + lookahead;
        state.checked = 0;
        state.added = 0;
        state.updated = 0;
      }
      state.error = null;
      state.lastStartedAt = new Date().toISOString();
      await checkpoint();
      const visit = async (id: number) => {
        const value = await request(`playlists/${id}/`);
        if (value !== null) {
          const item = normalize(value, id);
          const previous = records!.get(id);
          if (!previous || JSON.stringify(previous) !== JSON.stringify(item)) {
            if (!previous) state!.added++;
            else state!.updated++;
            records!.set(id, item);
            catalogueChanged = true;
          }
          if (!state!.lastCompletedAt) state!.horizon = Math.max(state!.horizon, id + lookahead);
        }
        // 404 is a hole, not proof that the catalogue ends. Retain cached records.
        const now = new Date();
        await fs.utimes(lockPath, now, now);
        await sleep(delayMs);
      };
      const firstRecent = state.recentNextId ?? 0;
      const firstNew = state.nextId;
      for (let processed = 0; processed < batchSize; processed++) {
        if (state.recentNextId && state.recentNextId <= (state.recentEnd ?? 0)) {
          await visit(state.recentNextId);
          state.recentNextId++;
        } else if (state.nextId <= state.horizon) {
          await visit(state.nextId);
          state.nextId++;
        } else break;
        state.checked++;
        if (processed % 10 === 9) await checkpoint();
      }
      // Revisit old records AND holes. Freeze the end of each rotation so this
      // cursor eventually wraps even as the frontier grows faster than it moves.
      if (state.lastCompletedAt) {
        if (!state.refreshEnd || state.refreshOffset >= state.refreshEnd) {
          state.refreshEnd = firstNew - 1;
          state.refreshOffset = 0;
        }
        for (let i = 0; i < 10 && state.refreshOffset < state.refreshEnd; i++) {
          const id = state.refreshOffset + 1;
          if (id < firstRecent || id > (state.recentEnd ?? 0)) await visit(id);
          state.refreshOffset = id;
        }
      }
      if (state.nextId > state.horizon) {
        state.lastCompletedAt = new Date().toISOString();
        state.nextRunAt = new Date(Date.now() + intervalMs).toISOString();
        // Advance only the far frontier. The next sweep checks a fixed number
        // of new numbers, never all previously empty windows again.
        queueRecent(Math.max(0, ...records.keys()));
        state.horizon += lookahead;
      } else state.nextRunAt = new Date(Date.now() + 1500).toISOString();
      await checkpoint();
    } catch (error) {
      if (state) {
        state.error = error instanceof Error ? error.message : 'Ошибка обновления каталога.';
        state.nextRunAt = new Date(Date.now() + 5 * 60 * 1000).toISOString();
        // Never replace an unreadable database with an empty catalogue.
        if (records) await checkpoint();
        else await writeJsonAtomic(statePath, state);
      } else throw error;
    } finally {
      await lease.close();
      await fs.unlink(lockPath).catch(() => undefined);
    }
    return getSyncStatus();
  }
  return { getLocalPlaylists, getSyncStatus, syncPlaylistsInBackground };
}
const store = createPlaylistStore();
export const { getLocalPlaylists, getSyncStatus, syncPlaylistsInBackground } = store;
