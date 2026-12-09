import fs from 'fs';
import path from 'path';
import { Playlist } from './types';

const DB_PATH = path.join(process.cwd(), 'data', 'playlists.json');
const MUZVIZOR_API = 'https://muzvizor.com/api/v1';

let isSyncing = false;
const syncProgress = {
  currentId: 1,
  maxId: 5000,
  consecutiveErrors: 0,
  addedOrUpdated: 0,
};

export function getSyncStatus() {
  return {
    isSyncing,
    ...syncProgress
  };
}

// Проверяем, есть ли папка data
function ensureDbDir() {
  const dir = path.dirname(DB_PATH);
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
}

export function getLocalPlaylists(): Playlist[] | null {
  try {
    if (!fs.existsSync(DB_PATH)) {
      return null;
    }
    const data = fs.readFileSync(DB_PATH, 'utf-8');
    return JSON.parse(data) as Playlist[];
  } catch (err) {
    console.error('Error reading playlists DB:', err);
    return null;
  }
}

function saveLocalPlaylists(playlists: Playlist[]) {
  try {
    ensureDbDir();
    fs.writeFileSync(DB_PATH, JSON.stringify(playlists, null, 2), 'utf-8');
  } catch (err) {
    console.error('Error saving playlists DB:', err);
  }
}

export async function syncPlaylistsInBackground(options: { full?: boolean } = {}) {
  if (isSyncing) return;
  isSyncing = true;

  try {
    const existing = getLocalPlaylists() || [];
    const maxExistingId = existing.length > 0 ? Math.max(...existing.map((p) => p.id)) : 0;
    
    const isFullSync = options.full || existing.length === 0;
    let startId = isFullSync ? 1 : Math.max(1, maxExistingId - 5);

    let addedOrUpdated = 0;
    syncProgress.addedOrUpdated = 0;
    syncProgress.consecutiveErrors = 0;
    syncProgress.currentId = startId;

    const token = process.env.MUZVIZOR_TOKEN || '';

    const headers: HeadersInit = {
      'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko)',
      Accept: 'application/json, text/plain, */*',
    };

    if (token) {
      headers.Authorization = `Token ${token}`;
      headers.Cookie = `token=${token}`;
    }

    console.log(`[PlaylistDB] Starting sync (mode: ${isFullSync ? 'full' : 'incremental'}, startId: ${startId}, maxExistingId: ${maxExistingId})...`);

    let maxCount = isFullSync ? 5000 : maxExistingId + 200;
    try {
      const countRes = await fetch(`${MUZVIZOR_API}/playlists/`, { headers, cache: 'no-store' });
      if (countRes.ok) {
        const countData = await countRes.json();
        if (countData.count) {
          maxCount = isFullSync ? Math.max(countData.count, 3000) : Math.max(maxExistingId + 100, countData.count);
          console.log(`[PlaylistDB] Fetched total count from API: ${countData.count}, target max: ${maxCount}`);
        }
      }
    } catch (err) {
      console.error('[PlaylistDB] Error fetching total count:', err);
    }

    syncProgress.maxId = maxCount;

    const MAX_CONSECUTIVE_ERRORS = isFullSync ? 100 : 40;

    while (startId <= maxCount) {
      try {
        const response = await fetch(`${MUZVIZOR_API}/playlists/${startId}/`, {
          headers,
          cache: 'no-store',
        });

        if (response.ok) {
          const data = await response.json();
          // Собираем объект Playlist, отбрасывая tracks
          const playlist: Playlist = {
            id: data.id,
            title: data.title || '',
            description: data.description || '',
            thumbnail: data.thumbnail || '',
            genres: data.genres || [],
            count: data.count || 0,
            founded_tracks: data.founded_tracks || [],
            download: data.download || false,
            date_updated: data.date_updated || new Date().toISOString(),
            has_mixtape: data.has_mixtape || false,
            user_playlist: data.user_playlist || false,
          };

          const idx = existing.findIndex((p) => p.id === playlist.id);
          if (idx !== -1) {
            existing[idx] = playlist;
          } else {
            existing.push(playlist);
          }
          addedOrUpdated++;
          syncProgress.addedOrUpdated = addedOrUpdated;
          syncProgress.consecutiveErrors = 0;
        } else if (response.status === 404) {
          syncProgress.consecutiveErrors++;
        } else {
          console.warn(`[PlaylistDB] Failed to fetch ${startId}: ${response.status}`);
          // Может быть rate limit, небольшая пауза
          await new Promise((r) => setTimeout(r, 1000));
        }
      } catch (err) {
        console.error(`[PlaylistDB] Error fetching ${startId}:`, err);
        syncProgress.consecutiveErrors++;
      }

      // Если в инкрементальном режиме мы вышли за пределы известного максимального ID
      // и получили много 404 подряд — значит, новых плейлистов больше нет
      if (!isFullSync && startId > maxExistingId && syncProgress.consecutiveErrors >= MAX_CONSECUTIVE_ERRORS) {
        console.log(`[PlaylistDB] Reached ${syncProgress.consecutiveErrors} consecutive 404s after maxExistingId (${maxExistingId}). Ending incremental sync at ID ${startId}.`);
        break;
      }

      startId++;
      syncProgress.currentId = startId;
      
      // Каждые 20 обработанных записей сохраняем промежуточный результат при наличии изменений
      if (startId % 20 === 0 && addedOrUpdated > 0) {
        saveLocalPlaylists(existing);
        console.log(`[PlaylistDB] Synced up to ID ${startId}, saved state.`);
      }

      // Небольшая задержка, чтобы не положить API
      await new Promise((r) => setTimeout(r, 80));
    }

    // Финальное сохранение
    if (addedOrUpdated > 0 || existing.length === 0) {
      saveLocalPlaylists(existing);
    }
    console.log(`[PlaylistDB] Sync complete. Added/Updated: ${addedOrUpdated} playlists.`);
  } catch (err) {
    console.error('[PlaylistDB] Critical error in sync task:', err);
  } finally {
    isSyncing = false;
    syncProgress.consecutiveErrors = 0;
  }
}
