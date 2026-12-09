'use client';
import { createContext, useContext, useEffect, useState } from 'react';
import { Download, X, ChevronDown, ChevronUp } from 'lucide-react';
type Entry = { id: string; endpoint: string; title: string };
type Status = {
  status: string;
  progress: number;
  total: number;
  failed?: number;
  previews?: number;
  sourceTotal?: number;
  error?: string;
};
const Context = createContext<{
  start: (endpoint: string, body: unknown, title: string) => Promise<void>;
} | null>(null);
export function useDownloads() {
  const value = useContext(Context);
  if (!value) throw new Error('DownloadProvider missing');
  return value;
}
export default function DownloadProvider({ children }: { children: React.ReactNode }) {
  const [jobs, setJobs] = useState<Entry[]>([]);
  const [statuses, setStatuses] = useState<Record<string, Status>>({});
  const [error, setError] = useState('');
  const [collapsed, setCollapsed] = useState(false);
  const [ready, setReady] = useState(false);
  // Restore browser-only jobs after hydration.
  useEffect(() => {
    try {
      const saved = JSON.parse(localStorage.getItem('bc-downloads-v1') || '[]');
      // eslint-disable-next-line react-hooks/set-state-in-effect
      if (Array.isArray(saved)) setJobs(saved);
    } catch {}
    setReady(true);
  }, []);
  useEffect(() => {
    if (ready)
      try {
        localStorage.setItem('bc-downloads-v1', JSON.stringify(jobs));
      } catch {}
  }, [jobs, ready]);
  useEffect(() => {
    let stopped = false;
    async function poll() {
      await Promise.all(
        jobs.map(async (job) => {
          try {
            const r = await fetch(`${job.endpoint}?action=status&jobId=${job.id}`);
            const data = await r.json();
            if (!stopped)
              setStatuses((prev) => ({
                ...prev,
                [job.id]: r.ok
                  ? data
                  : {
                      status: 'error',
                      progress: 0,
                      total: 0,
                      error: data.error || 'Ошибка статуса',
                    },
              }));
          } catch {
            if (!stopped)
              setStatuses((prev) => ({
                ...prev,
                [job.id]: {
                  ...prev[job.id],
                  status: prev[job.id]?.status || 'starting',
                  error: 'Нет связи. Проверим снова автоматически.',
                },
              }));
          }
        }),
      );
    }
    void poll();
    const timer = setInterval(poll, 2500);
    return () => {
      stopped = true;
      clearInterval(timer);
    };
  }, [jobs]);
  async function start(endpoint: string, body: unknown, title: string) {
    setError('');
    setCollapsed(false);
    try {
      const r = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });
      const data = await r.json();
      if (!r.ok) throw new Error(data.error || 'Не удалось начать скачивание');
      setJobs((prev) => [
        ...prev.filter((j) => j.id !== data.jobId),
        { id: data.jobId, endpoint, title },
      ]);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Нет связи с сервером');
    }
  }
  return (
    <Context.Provider value={{ start }}>
      {children}
      {(jobs.length > 0 || error) && (
        <aside className="download-tray" aria-label="Скачивания">
          <div className="section-heading">
            <h2>Скачивания {jobs.length > 0 && `(${jobs.length})`}</h2>
            <button
              className="icon-button"
              aria-label={collapsed ? 'Развернуть скачивания' : 'Свернуть скачивания'}
              onClick={() => setCollapsed(!collapsed)}
            >
              {collapsed ? <ChevronUp size={17} /> : <ChevronDown size={17} />}
            </button>
          </div>
          {error && (
            <p role="alert">
              {error}
              <button
                className="icon-button"
                aria-label="Закрыть ошибку скачивания"
                onClick={() => setError('')}
              >
                <X size={15} />
              </button>
            </p>
          )}
          {!collapsed &&
            jobs.map((job) => {
              const state = statuses[job.id];
              return (
                <div className="download-job" key={job.id}>
                  <strong>{job.title}</strong>
                  <p aria-live="polite">
                    {state?.error ||
                      (state?.status === 'ready'
                        ? `Готово: ${(state.total || 0) - (state.failed || 0)} из ${state.total} треков`
                        : state?.status === 'zipping'
                          ? 'Собираем ZIP…'
                          : `Загружено ${state?.progress || 0} из ${state?.total || '…'}`)}
                  </p>
                  {state?.sourceTotal && state.sourceTotal > state.total ? (
                    <p>
                      Источник предоставил {state.total} из {state.sourceTotal} треков подборки.
                    </p>
                  ) : null}
                  {Boolean(state?.previews) && (
                    <p>
                      Превью вместо полных версий: {state?.previews}. Источнику нужен действующий
                      доступ.
                    </p>
                  )}
                  {state?.failed ? (
                    <p>Не удалось скачать: {state.failed}. Список ошибок внутри ZIP.</p>
                  ) : null}
                  <progress
                    aria-label={`Сборка ${job.title}`}
                    max={state?.total || 1}
                    value={state?.progress || 0}
                  />
                  <div className="download-job-actions">
                    {state?.status === 'ready' && (
                      <a
                        className="text-button"
                        target="_blank"
                        rel="noreferrer"
                        href={`${job.endpoint}?jobId=${job.id}`}
                      >
                        <Download size={14} />
                        Скачать ZIP
                      </a>
                    )}
                    {state?.status === 'error' && (
                      <button
                        className="text-button"
                        onClick={() => start(job.endpoint, { jobId: job.id }, job.title)}
                      >
                        Продолжить
                      </button>
                    )}
                    <button
                      className="text-button"
                      onClick={() => setJobs((prev) => prev.filter((item) => item.id !== job.id))}
                    >
                      {state?.status === 'ready' ? 'Убрать' : 'Скрыть'}
                    </button>
                  </div>
                </div>
              );
            })}
        </aside>
      )}
    </Context.Provider>
  );
}
