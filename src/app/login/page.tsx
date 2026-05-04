"use client";

import { useState } from 'react';

const projects = [
  'tex.bostoncrew.ru',
  'fuzzyemotions.bostoncrew.ru',
];

export default function LoginPage() {
  const [code, setCode] = useState('');
  const [loading, setLoading] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setErr(null);
    setLoading(true);

    try {
      const r = await fetch('/api/access/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ code }),
      });

      const data = await r.json().catch(() => ({}));
      if (!r.ok || !data.ok) {
        setErr('Неверный код доступа');
        return;
      }

      window.location.href = '/tracks';
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="mx-auto flex min-h-screen w-full max-w-7xl items-center px-4 py-10 md:px-6">
      <div className="grid w-full gap-6 lg:grid-cols-[1.35fr_0.9fr]">
        <section className="ascii-frame flex flex-col justify-between p-6 md:p-8">
          <div>
            <p className="ascii-kicker">private gateway</p>
            <h1 className="mt-4 max-w-3xl text-3xl font-bold uppercase leading-tight tracking-[0.12em] text-[var(--text-strong)] md:text-5xl">
              BOSTONCREW.RU - ТВОРЧЕСКАЯ ТИМЧИКА
            </h1>

            <div className="ascii-divider my-6" />

            <p className="max-w-3xl text-sm leading-7 text-[var(--text-muted)] md:text-base">
              Закрытая точка входа в музыкальное облако и связанные проекты. Всё собрано в одном
              тёмном каталоге: музыка, плейлисты, архивы и побочные домены команды.
            </p>

            <div className="mt-8 grid gap-4 md:grid-cols-[1fr_auto]">
              <div className="ascii-panel p-5">
                <p className="text-xs uppercase tracking-[0.18em] text-[var(--text-soft)]">/ active projects</p>
                <div className="mt-4 space-y-3">
                  {projects.map((project, index) => (
                    <a
                      key={project}
                      href={`https://${project}`}
                      target="_blank"
                      rel="noreferrer"
                      className="ascii-link block text-sm uppercase tracking-[0.16em] md:text-base"
                    >
                      [{String(index + 1).padStart(2, '0')}] {project}
                    </a>
                  ))}
                </div>
              </div>

              <div className="ascii-panel flex min-h-[180px] flex-col justify-between p-5">
                <div>
                  <p className="text-5xl font-bold leading-none text-[var(--accent)]">?</p>
                  <p className="mt-4 text-xs uppercase tracking-[0.18em] text-[var(--text-soft)]">
                    soon
                  </p>
                </div>
                <p className="text-sm leading-6 text-[var(--text-muted)]">
                  Скоро тут появятся новые проекты. Знак вопроса специально висит как маяк:
                  коллекция будет расширяться.
                </p>
              </div>
            </div>
          </div>

          <p className="mt-8 border-t border-[var(--line-main)] pt-5 text-sm uppercase tracking-[0.16em] text-[var(--text-muted)]">
            введи код и попади на основную страницу скачивания музона
          </p>
        </section>

        <section className="ascii-panel flex items-center p-6 md:p-8">
          <div className="w-full">
            <p className="ascii-kicker">access code</p>
            <h2 className="mt-4 text-2xl font-bold uppercase tracking-[0.12em] text-[var(--text-strong)] md:text-3xl">
              [ unlock bostoncrew ]
            </h2>
            <p className="mt-3 text-sm leading-7 text-[var(--text-muted)]">
              Введи код доступа, чтобы открыть основную музыкальную страницу, прослушивание и
              загрузку треков.
            </p>

            <form onSubmit={onSubmit} className="mt-8 space-y-4">
              <div>
                <p className="mb-2 text-xs uppercase tracking-[0.18em] text-[var(--text-soft)]">
                  input / secret code
                </p>
                <input
                  className="ascii-input"
                  placeholder="вставь код доступа"
                  value={code}
                  onChange={(e) => setCode(e.target.value)}
                  autoComplete="off"
                />
              </div>

              <button className="ascii-button ascii-button--solid w-full justify-center py-4" disabled={loading}>
                {loading ? '[ checking ]' : '[ open archive ]'}
              </button>
            </form>

            {err && <p className="mt-4 text-sm uppercase tracking-[0.1em] text-[var(--danger)]">{err}</p>}

            <div className="mt-8 border-t border-[var(--line-main)] pt-4 text-xs uppercase tracking-[0.16em] text-[var(--text-soft)]">
              auth://bostoncrew/login
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
