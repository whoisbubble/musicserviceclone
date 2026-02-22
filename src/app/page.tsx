import Link from 'next/link';
import { redirect } from 'next/navigation';
import { getServerSession } from 'next-auth';
import TrackCard from '@/app/components/tracks/TrackCard';
import { authOptions } from './api/auth/[...nextauth]/authOptions';
import { getSessionUserId } from './lib/auth';
import type { Track } from './lib/types';

const MUZVIZOR_API = 'https://muzvizor.com/api/v1';
const PLAYLIST_ID = 202;
const SAMPLE_LIMIT = 15;

type RawTrack = {
  id?: unknown;
  title?: unknown;
  artist?: unknown;
  bpm?: unknown;
  key?: unknown;
  language?: unknown;
  stage?: unknown;
  hit_year?: unknown;
  in_top?: unknown;
  genre?: { id?: unknown; name?: unknown; slug?: unknown };
  audios?: Array<{ audio_id?: unknown; length?: unknown }>;
};

type RawPlaylist = {
  title?: unknown;
  tracks?: unknown;
};

function getHeaders(): HeadersInit {
  const token = process.env.MUZVIZOR_TOKEN;

  const headers: HeadersInit = {
    Accept: 'application/json, text/plain, */*',
    'Accept-Language': 'ru-RU,ru;q=0.9,en-US;q=0.8,en;q=0.7',
    'User-Agent':
      'Mozilla/5.0 (Windows NT 10.0; Win64; x64; rv:147.0) Gecko/20100101 Firefox/147.0',
    Connection: 'keep-alive',
  };

  if (token) {
    headers.Authorization = `Token ${token}`;
    headers.Cookie = `token=${token}`;
  }

  return headers;
}

function mapTrack(raw: RawTrack, index: number): Track {
  const firstAudio = Array.isArray(raw.audios) ? raw.audios[0] : undefined;
  const stage = raw.stage === 'warmup' || raw.stage === 'deep' ? raw.stage : 'prime';

  return {
    id: typeof raw.id === 'string' ? raw.id : `sample-${index}`,
    title: typeof raw.title === 'string' ? raw.title : 'Без названия',
    artist: typeof raw.artist === 'string' ? raw.artist : 'Неизвестный артист',
    bpm: typeof raw.bpm === 'number' ? raw.bpm : 0,
    key: typeof raw.key === 'string' ? raw.key : '-',
    language: raw.language === 'ENG' ? 'ENG' : 'RUS',
    stage,
    date_published: '',
    hit_year: typeof raw.hit_year === 'number' ? raw.hit_year : null,
    in_top: Boolean(raw.in_top),
    genre: {
      id: typeof raw.genre?.id === 'number' ? raw.genre.id : 0,
      name: typeof raw.genre?.name === 'string' ? raw.genre.name : 'Жанр не указан',
      slug: typeof raw.genre?.slug === 'string' ? raw.genre.slug : 'unknown',
    },
    audios:
      typeof firstAudio?.audio_id === 'string'
        ? [
            {
              audio_id: firstAudio.audio_id,
              length: typeof firstAudio.length === 'number' ? firstAudio.length : 0,
              download: true,
              version: {
                id: 0,
                name: 'Original',
                slug: 'original',
              },
            },
          ]
        : [],
  };
}

async function getPlaylistSamples(): Promise<{ playlistTitle: string; tracks: Track[] }> {
  try {
    const response = await fetch(`${MUZVIZOR_API}/playlists/${PLAYLIST_ID}/`, {
      headers: getHeaders(),
      cache: 'no-store',
    });

    if (!response.ok) {
      return { playlistTitle: `Плейлист ${PLAYLIST_ID}`, tracks: [] };
    }

    const data = (await response.json()) as RawPlaylist;
    const title = typeof data.title === 'string' ? data.title : `Плейлист ${PLAYLIST_ID}`;
    const rawTracks = Array.isArray(data.tracks) ? (data.tracks as RawTrack[]) : [];

    return {
      playlistTitle: title,
      tracks: rawTracks.slice(0, SAMPLE_LIMIT).map(mapTrack),
    };
  } catch {
    return { playlistTitle: `Плейлист ${PLAYLIST_ID}`, tracks: [] };
  }
}

export default async function Home() {
  const session = await getServerSession(authOptions);
  const userId = getSessionUserId(session);

  if (userId) {
    redirect('/tracks');
  }

  const { playlistTitle, tracks } = await getPlaylistSamples();

  return (
    <div className="mx-auto max-w-5xl space-y-8">
      <section className="rounded-3xl border border-slate-700 bg-slate-900/85 p-8 md:p-12">
        <h1 className="text-center text-2xl font-bold text-gray-900 md:text-4xl">
          Привет, вот, что ты можешь получить.
        </h1>

        <p className="mx-auto mt-4 max-w-2xl text-center text-sm text-gray-600 md:text-base">
          Ниже {SAMPLE_LIMIT} образцов из плейлиста #{PLAYLIST_ID}: {playlistTitle} (это уже платное :/)
        </p>

        <div className="mt-8 space-y-4">
          {tracks.map((track) => (
            <TrackCard key={track.id} track={track} />
          ))}

          {tracks.length === 0 && (
            <div className="rounded-xl border border-slate-700 bg-slate-800 p-6 text-center text-gray-300">
              Не удалось загрузить образцы треков. Попробуйте чуть позже.
            </div>
          )}
        </div>

        <div className="mt-8 text-center">
          <p className="text-base font-medium text-gray-900">
            и это не всё - получай полный доступ к базе треков
          </p>
        <h1 className="text-center text-2xl mt-4 font-bold text-gray-900 md:text-3xl">
          БЕЗ ЛИМИТОВ!
        </h1>
          <Link
            href="/register"
            className="mt-4 inline-flex rounded-xl bg-pink-600 px-5 py-3 text-sm font-semibold text-white shadow hover:bg-pink-700"
          >
            Регистрация
          </Link>
        </div>
      </section>
    </div>
  );
}
