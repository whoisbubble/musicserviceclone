'use client';

import { createContext, useContext, useEffect, useRef, useState } from 'react';
import { queryOptions, useQueries, useQueryClient } from '@tanstack/react-query';
import { ChevronDown, ChevronUp, Download, FolderDown, LoaderCircle, X } from 'lucide-react';
import type { Track } from '@/app/lib/types';
import './downloads.css';

const HISTORY = 'bc-downloads-v1';
const VIEW = 'bc-downloads-collapsed';
const endpoints = ['/api/playlists/download', '/api/charts/download', '/api/collection/download'];
type ArchiveTrack = Pick<Track, 'id' | 'artist' | 'title'> & { audios: { audio_id: string }[] };
type Source = { id: string } | { period: 'month' | 'week' } | { tracks: ArchiveTrack[] };
type RequestInfo = { endpoint: string; title: string; source?: Source };
type Entry = RequestInfo & { id: string };
type Status = {
  status: 'queued' | 'starting' | 'downloading' | 'zipping' | 'ready' | 'error' | 'missing';
  progress: number;
  total: number;
  failed?: number;
  previews?: number;
  sourceTotal?: number;
  error?: string;
};
type Failure = { message: string; retry?: () => void };
const Context = createContext<{
  start: (endpoint: string, body: Source, title: string) => Promise<void>;
} | null>(null);
export function useDownloads() {
  const value = useContext(Context);
  if (!value) throw new Error('DownloadProvider missing');
  return value;
}

// Persist just enough metadata to rebuild an expired ZIP, even if the collection has changed.
function compact(source: Source): Source {
  if ('tracks' in source)
    return {
      tracks: source.tracks.map(({ id, artist, title, audios }) => ({
        id,
        artist,
        title,
        audios: audios?.slice(0, 1).map(({ audio_id }) => ({ audio_id })) ?? [],
      })),
    };
  if ('id' in source) return { id: String(source.id) };
  return { period: source.period };
}

function restore(): Entry[] {
  const saved = JSON.parse(localStorage.getItem(HISTORY) || '[]');
  if (!Array.isArray(saved)) return [];
  const jobs = new Map<string, Entry>();
  for (const entry of saved) {
    if (
      !entry ||
      !endpoints.includes(entry.endpoint) ||
      typeof entry.title !== 'string' ||
      typeof entry.id !== 'string' ||
      !/^[\w-]{1,100}$/.test(entry.id)
    )
      continue;
    // Entries from older versions lack a source but can still be resumed by job ID.
    let source: Source | undefined;
    if (entry.source) {
      try {
        source = compact(entry.source);
      } catch {
        /* Damaged source metadata. */
      }
    }
    jobs.set(entry.id, { id: entry.id, endpoint: entry.endpoint, title: entry.title, source });
  }
  return Array.from(jobs.values());
}

const missing: Status = {
  status: 'missing',
  total: 0,
  progress: 0,
  error: 'Архив больше не хранится на сервере.',
};
function terminal(state?: Status) {
  return state?.status === 'ready' || state?.status === 'missing' || state?.status === 'error';
}
function errorText(code: number, message?: unknown) {
  if (code === 401 || code === 403)
    return 'Нет доступа к архиву. Проверьте авторизацию и повторите попытку.';
  if (code === 429) return 'Слишком много запросов. Повторите попытку чуть позже.';
  return typeof message === 'string' && message ? message : 'Не удалось получить ответ сервера.';
}
function statusQuery(job: Entry) {
  return queryOptions({
    queryKey: ['archive-status', job.endpoint, job.id],
    queryFn: async ({ signal }): Promise<Status> => {
      const response = await fetch(
        `${job.endpoint}?action=status&jobId=${encodeURIComponent(job.id)}`,
        {
          signal: AbortSignal.any([signal, AbortSignal.timeout(15000)]),
          cache: 'no-store',
        },
      );
      if ([404, 410].includes(response.status)) return missing;
      const data = await response.json().catch(() => null);
      if (
        !response.ok &&
        response.status >= 400 &&
        response.status < 500 &&
        response.status !== 429
      ) {
        return {
          status: 'error',
          total: 0,
          progress: 0,
          error: errorText(response.status, data?.error),
        };
      }
      if (
        !response.ok ||
        !['queued', 'starting', 'downloading', 'zipping', 'ready', 'error'].includes(data?.status)
      ) {
        throw new Error(errorText(response.status, data?.error));
      }
      return data;
    },
    staleTime: 0,
    retry: false,
    refetchOnWindowFocus: true,
    refetchInterval: (query) => {
      if (query.state.error) return 10000;
      return terminal(query.state.data) ? false : 2500;
    },
  });
}

function describe(state?: Status) {
  if (!state) return 'Проверяем состояние…';
  const downloaded = Math.max(0, state.progress - (state.failed || 0));
  switch (state.status) {
    case 'starting':
      return 'Получаем список треков…';
    case 'queued':
      return 'В очереди на сборку';
    case 'zipping':
      return 'Упаковываем треки в ZIP…';
    case 'ready':
      return `В архиве ${state.total - (state.failed || 0)} из ${state.total}`;
    case 'error':
    case 'missing':
      return state.error || 'Сборка остановилась. Попробуйте продолжить.';
    default:
      return `Загружено ${downloaded} из ${state.total || '…'}`;
  }
}

export default function DownloadProvider({ children }: { children: React.ReactNode }) {
  const [jobs, setJobs] = useState<Entry[]>([]);
  const [collapsed, setCollapsed] = useState(false);
  const [hydrated, setHydrated] = useState(false);
  const [failure, setFailure] = useState<Failure | null>(null);
  const [busy, setBusy] = useState<string[]>([]);
  const active = useRef(new Set<string>());
  const transferFrame = useRef<HTMLIFrameElement>(null);
  const client = useQueryClient();
  const results = useQueries({ queries: jobs.map(statusQuery) });

  useEffect(() => {
    try {
      // Browser storage is only available after hydration.
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setJobs(restore());
      setCollapsed(localStorage.getItem(VIEW) === '1');
    } catch {
      /* Storage is optional. */
    }
    setHydrated(true);
  }, []);
  useEffect(() => {
    if (!hydrated) return;
    try {
      localStorage.setItem(VIEW, collapsed ? '1' : '0');
      localStorage.setItem(HISTORY, JSON.stringify(jobs));
    } catch {
      // Preserve server job IDs even when large collections exceed the storage quota.
      try {
        localStorage.setItem(
          HISTORY,
          JSON.stringify(jobs.map(({ id, endpoint, title }) => ({ id, endpoint, title }))),
        );
      } catch {}
    }
  }, [jobs, collapsed, hydrated]);

  async function submit(
    request: RequestInfo,
    previous?: Entry,
    retryFailed = false,
    rebuild = false,
  ) {
    const { endpoint, source, title } = request;
    const payload =
      previous && !rebuild
        ? { jobId: previous.id, ...(retryFailed ? { retryFailed: true } : {}) }
        : source;
    if (!payload) return;
    const key = endpoint + JSON.stringify(source || payload);
    if (active.current.has(key)) return;
    setCollapsed(false);
    setFailure(null);
    if (!previous) {
      const existing = jobs.find(
        (job) => job.source && job.endpoint + JSON.stringify(job.source) === key,
      );
      if (existing) {
        // A second click reveals the existing download; it never spends a second quota.
        setJobs((items) => [existing, ...items.filter((job) => job.id !== existing.id)]);
        return;
      }
    }
    active.current.add(key);
    const pending = previous?.id || key;
    setBusy((items) => [...items, pending]);
    try {
      const response = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
        signal: AbortSignal.timeout(20000),
      });
      const data = await response.json().catch(() => null);
      if (previous && !rebuild && [404, 410].includes(response.status)) {
        client.setQueryData(statusQuery(previous).queryKey, missing);
        return;
      }
      if (!response.ok || !data?.jobId) {
        setFailure({
          message: errorText(response.status, data?.error),
          retry: () => void submit(request, previous, retryFailed, rebuild),
        });
        return;
      }
      const entry: Entry = { id: data.jobId, endpoint, source, title };
      const { queryKey } = statusQuery(entry);
      await client.cancelQueries({ queryKey });
      client.setQueryData<Status>(queryKey, { status: 'queued', progress: 0, total: 0 });
      setJobs((items) => [
        entry,
        ...items.filter((job) => job.id !== entry.id && job.id !== previous?.id),
      ]);
      void client.invalidateQueries({ queryKey });
    } catch {
      setFailure({
        message: 'Сервер не подтвердил запуск. Проверьте соединение и повторите попытку.',
        retry: () => void submit(request, previous, retryFailed, rebuild),
      });
    } finally {
      active.current.delete(key);
      setBusy((items) => items.filter((item) => item !== pending));
    }
  }

  async function download(job: Entry) {
    // Re-check the file before handing a potentially multi-GB transfer to the browser.
    // The response body must never be buffered in JS memory.
    const { data, isError } = await results[jobs.indexOf(job)].refetch();
    if (isError || data?.status !== 'ready') return;
    if (transferFrame.current) {
      setFailure(null);
      transferFrame.current.src = `${job.endpoint}?jobId=${encodeURIComponent(job.id)}`;
    }
  }

  const pendingCount = results.filter((result) => !terminal(result.data)).length;
  const attention =
    failure ||
    results.some(
      ({ data, isError }) =>
        isError || data?.status === 'missing' || data?.status === 'error' || data?.failed,
    );
  const newRequests = busy.some((key) => !jobs.some((job) => job.id === key));
  return (
    <Context.Provider
      value={{
        start: (endpoint, body, title) => submit({ endpoint, title, source: compact(body) }),
      }}
    >
      {children}
      {/* Attachment responses go straight to the browser. A JSON error loads here
          instead of replacing the page, interrupting playback or saving a .json file. */}
      <iframe
        ref={transferFrame}
        title="Передача ZIP-архива"
        hidden
        onLoad={(event) => {
          const doc = event.currentTarget.contentDocument;
          if (!doc || doc.URL === 'about:blank') return;
          const id = new URL(doc.URL).searchParams.get('jobId');
          const job = jobs.find((item) => item.id === id);
          if (!job) return;
          setFailure({
            message:
              'Не удалось передать ZIP. Проверьте доступность архива и повторите скачивание.',
          });
          void client.invalidateQueries({ queryKey: statusQuery(job).queryKey });
        }}
      />
      {(jobs.length > 0 || failure || newRequests) && (
        <aside
          className="download-tray archive-panel"
          data-collapsed={collapsed}
          aria-label="Скачивания"
        >
          <button
            type="button"
            className="archive-heading"
            aria-expanded={!collapsed}
            aria-controls="archive-list"
            aria-label={collapsed ? 'Развернуть скачивания' : 'Свернуть скачивания'}
            onClick={() => setCollapsed(!collapsed)}
          >
            <FolderDown size={18} />
            <span>Скачивания{jobs.length ? ` (${jobs.length})` : ''}</span>
            {collapsed && (
              <small className={attention ? 'archive-problem' : ''}>
                {attention ? 'Проверьте' : pendingCount || newRequests ? 'В работе' : 'Готово'}
              </small>
            )}
            {collapsed ? <ChevronUp size={17} /> : <ChevronDown size={17} />}
          </button>
          <div id="archive-list" hidden={collapsed}>
            {failure && (
              <div role="alert" className="archive-error">
                <span>{failure.message}</span>
                {failure.retry && (
                  <button className="text-button" onClick={failure.retry}>
                    Повторить
                  </button>
                )}
                <button
                  className="icon-button"
                  aria-label="Закрыть ошибку скачивания"
                  onClick={() => setFailure(null)}
                >
                  <X size={15} />
                </button>
              </div>
            )}
            {newRequests && (
              <p className="archive-submitting" role="status">
                <LoaderCircle size={16} className="animate-spin" /> Запрашиваем архив…
              </p>
            )}
            {jobs.map((job, index) => {
              const query = results[index];
              const state = query.data;
              const retrying = busy.includes(job.id);
              const ready = state?.status === 'ready';
              const failed = state?.failed || 0;
              const rebuilding = state?.status === 'missing' || ready;
              return (
                <article className="archive-entry" key={job.id} aria-label={job.title}>
                  <strong>{job.title}</strong>
                  <p
                    className={
                      state?.status === 'error' || state?.status === 'missing'
                        ? 'archive-problem'
                        : ''
                    }
                    aria-live="polite"
                  >
                    {retrying ? 'Запускаем повторно…' : describe(state)}
                  </p>
                  {!terminal(state) && (
                    <progress
                      aria-label={`Сборка ${job.title}`}
                      max={state?.total || 1}
                      value={
                        state?.status === 'downloading' && state.total ? state.progress : undefined
                      }
                    />
                  )}
                  {query.isError && (
                    <p className="archive-problem">
                      Не удалось проверить архив. Повторим автоматически.
                    </p>
                  )}
                  {state?.sourceTotal && state.sourceTotal > state.total ? (
                    <p>
                      Источник открыл {state.total} из {state.sourceTotal} треков.
                    </p>
                  ) : null}
                  {state?.previews ? (
                    <p>Коротких превью вместо полных треков — {state.previews}.</p>
                  ) : null}
                  {failed > 0 && (
                    <p className="archive-problem">
                      Пропущено {failed}.{ready ? ' Причины в FAILED.txt.' : ''}
                    </p>
                  )}
                  {ready && state.error && <p className="archive-problem">{state.error}</p>}
                  {state?.status === 'missing' && !job.source && (
                    <p>Откройте подборку и запустите скачивание заново.</p>
                  )}
                  <div className="archive-actions">
                    {ready && (
                      <button
                        className="text-button"
                        disabled={retrying || query.isFetching}
                        onClick={() => void download(job)}
                      >
                        <Download size={15} /> Скачать ZIP
                      </button>
                    )}
                    {ready && failed > 0 && (
                      <button
                        className="text-button"
                        disabled={retrying}
                        onClick={() => void submit(job, job, true)}
                      >
                        Догрузить пропущенные
                      </button>
                    )}
                    {state?.status === 'error' && (
                      <button
                        className="text-button"
                        disabled={retrying}
                        onClick={() => void submit(job, job)}
                      >
                        Продолжить
                      </button>
                    )}
                    {rebuilding && !failed && job.source && (
                      <button
                        className="text-button"
                        disabled={retrying}
                        onClick={() => void submit(job, job, false, true)}
                      >
                        Собрать заново
                      </button>
                    )}
                    {query.isError && (
                      <button
                        className="text-button"
                        disabled={query.isFetching}
                        onClick={() => void query.refetch()}
                      >
                        Проверить
                      </button>
                    )}
                    {terminal(state) && (
                      <button
                        className="text-button archive-remove"
                        disabled={retrying}
                        onClick={() =>
                          setJobs((items) => items.filter((item) => item.id !== job.id))
                        }
                      >
                        Убрать
                      </button>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        </aside>
      )}
    </Context.Provider>
  );
}
