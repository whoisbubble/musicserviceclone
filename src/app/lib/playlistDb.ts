import fs from 'fs';
import path from 'path';
import { Playlist } from './types';

const DB_PATH = path.join(process.cwd(), 'data', 'playlists.json');
const MUZVIZOR_API = 'https://muzvizor.com/api/v1';

let isSyncing = false;
let syncProgress = {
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

export async function syncPlaylistsInBackground() {
  if (isSyncing) return;
  isSyncing = true;

  try {
    const existing = getLocalPlaylists() || [];
    // Для оптимизации можем сделать мапу существующих id
    const existingIds = new Set(existing.map((p) => p.id));
    
    // Находим максимальный ID, чтобы от него отталкиваться, или начинаем с 1
    let startId = existing.length > 0 ? Math.max(...Array.from(existingIds)) : 1;
    
    // Если мы хотим полностью проверить с 1:
    // startId = 1;

    let addedOrUpdated = 0;
    
    syncProgress.addedOrUpdated = 0;
    const token = process.env.MUZVIZOR_TOKEN || '';

    const headers: HeadersInit = {
      'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko)',
      Accept: 'application/json, text/plain, */*',
    };

    if (token) {
      headers.Authorization = `Token ${token}`;
      headers.Cookie = `token=${token}`;
    }

    console.log('[PlaylistDB] Starting sync...');

    // Запрашиваем актуальный count с токеном
    let maxCount = 5000;
    try {
      const countRes = await fetch(`${MUZVIZOR_API}/playlists/`, { headers, cache: 'no-store' });
      if (countRes.ok) {
        const countData = await countRes.json();
        if (countData.count) {
          // Пользователь попросил проверять до 3000, так как реальных id больше, чем api отдает в count
          maxCount = Math.max(countData.count, 3000);
          syncProgress.maxId = maxCount;
          console.log(`[PlaylistDB] Fetched total count from API: ${countData.count}, but using maxCount: ${maxCount}`);
        }
      }
    } catch (err) {
      console.error('[PlaylistDB] Error fetching total count:', err);
    }

    // startId уже был объявлен выше (let startId = existing.length > 0 ? ...)
    // Поэтому просто переназначаем его, чтобы начать с 1 для полного обхода, как вы просили.
    startId = 1;
    syncProgress.currentId = startId;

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

      startId++;
      syncProgress.currentId = startId;
      
      // Каждые 50 успешных/обработанных записей сохраняем промежуточный результат
      if (startId % 50 === 0 && addedOrUpdated > 0) {
        saveLocalPlaylists(existing);
        console.log(`[PlaylistDB] Synced up to ID ${startId}, saved state.`);
      }

      // Небольшая задержка, чтобы не положить API
      await new Promise((r) => setTimeout(r, 100));
    }

    // Финальное сохранение
    saveLocalPlaylists(existing);
    console.log('[PlaylistDB] Sync complete.');
  } catch (err) {
    console.error('[PlaylistDB] Critical error in sync task:', err);
  } finally {
    isSyncing = false;
    syncProgress.consecutiveErrors = 0;
  }
}
