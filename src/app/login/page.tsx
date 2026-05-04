'use client';

import { signIn } from 'next-auth/react';
import { useState } from 'react';
import { useRouter } from 'next/navigation';

const projects = ['tex.bostoncrew.ru', 'fuzzyemotions.bostoncrew.ru'];

type Mode = 'login' | 'register';

export default function LoginPage() {
  const router = useRouter();
  const [mode, setMode] = useState<Mode>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setErr(null);
    setLoading(true);

    try {
      if (mode === 'register') {
        const registerResponse = await fetch('/api/auth/register', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ email, password }),
        });

        const registerData = await registerResponse.json().catch(() => ({}));
        if (!registerResponse.ok || !registerData.ok) {
          if (registerData?.error === 'email_taken') {
            setErr('Такой email уже зарегистрирован');
          } else {
            setErr('Не удалось создать аккаунт');
          }
          return;
        }
      }

      const result = await signIn('credentials', {
        redirect: false,
        email,
        password,
      });

      if (!result || result.error) {
        setErr(mode === 'login' ? 'Неверный email или пароль' : 'Аккаунт создан, но вход не удался');
        return;
      }

      router.push('/tracks');
      router.refresh();
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="grid w-full gap-6 lg:grid-cols-[1.15fr_0.85fr]">
      <section className="panel-card flex flex-col justify-between p-8 md:p-10">
        <div>
          <p className="section-kicker">BostonCrew access</p>
          <h1 className="mt-4 text-4xl font-semibold tracking-tight text-white md:text-5xl">
            BOSTONCREW.RU
          </h1>
          <p className="mt-3 max-w-3xl text-lg text-slate-300">
            Творческая тимчика, музыкальный архив и приватные разделы для тех, кому реально нужно
            пользоваться базой, а не просто иметь общий код доступа.
          </p>

          <div className="mt-8 grid gap-4 md:grid-cols-2">
            <div className="panel-card p-5">
              <p className="text-xs uppercase tracking-[0.16em] text-slate-500">Сейчас живут</p>
              <div className="mt-4 space-y-3">
                {projects.map((project) => (
                  <a
                    key={project}
                    href={`https://${project}`}
                    target="_blank"
                    rel="noreferrer"
                    className="block text-sm font-medium text-sky-300 hover:text-white"
                  >
                    {project}
                  </a>
                ))}
              </div>
            </div>

            <div className="panel-card p-5">
              <p className="text-xs uppercase tracking-[0.16em] text-slate-500">Подписка</p>
              <p className="mt-4 text-lg font-medium text-white">300 ₽ / 30 дней</p>
              <p className="mt-3 text-sm leading-6 text-slate-300">
                Бесплатно: поиск, просмотр каталога и предпрослушка. Платно: полное
                прослушивание, скачивание и все дополнительные разделы.
              </p>
            </div>
          </div>
        </div>

        <p className="mt-8 text-sm text-slate-400">
          Вход через личный аккаунт. Общий код `FRIENDS-8247` больше не нужен.
        </p>
      </section>

      <section className="panel-card p-8 md:p-10">
        <div className="flex gap-2 rounded-2xl border border-slate-700 bg-slate-950/70 p-2">
          <button
            type="button"
            onClick={() => setMode('login')}
            className={mode === 'login' ? 'primary-button flex-1' : 'secondary-button flex-1'}
          >
            Вход
          </button>
          <button
            type="button"
            onClick={() => setMode('register')}
            className={mode === 'register' ? 'primary-button flex-1' : 'secondary-button flex-1'}
          >
            Регистрация
          </button>
        </div>

        <h2 className="mt-8 text-3xl font-semibold text-white">
          {mode === 'login' ? 'Войти в кабинет' : 'Создать кабинет'}
        </h2>
        <p className="mt-3 text-sm leading-6 text-slate-300">
          {mode === 'login'
            ? 'Войди в свой аккаунт, чтобы управлять подпиской и видеть свой статус доступа.'
            : 'Создай аккаунт, чтобы оформить подписку и пользоваться сайтом без общего кода.'}
        </p>

        <form onSubmit={handleSubmit} className="mt-8 space-y-4">
          <div>
            <p className="mb-2 text-sm text-slate-400">Email</p>
            <input
              type="email"
              className="field-input"
              placeholder="you@example.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              autoComplete="email"
            />
          </div>

          <div>
            <p className="mb-2 text-sm text-slate-400">Пароль</p>
            <input
              type="password"
              className="field-input"
              placeholder="Минимум 6 символов"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
            />
          </div>

          <button type="submit" className="primary-button w-full justify-center" disabled={loading}>
            {loading
              ? 'Подождите...'
              : mode === 'login'
                ? 'Войти'
                : 'Создать аккаунт и войти'}
          </button>
        </form>

        {err && <p className="mt-4 text-sm text-red-400">{err}</p>}

        <div className="mt-8 rounded-2xl border border-slate-700 bg-slate-950/70 p-4 text-sm text-slate-300">
          <p className="font-medium text-white">Что дальше</p>
          <p className="mt-2">
            1. Заходишь в аккаунт.
          </p>
          <p className="mt-1">
            2. Бесплатно смотришь базу и слушаешь предпрослушки.
          </p>
          <p className="mt-1">
            3. Если нужен полный доступ, оформляешь подписку 300 ₽.
          </p>
        </div>
      </section>
    </div>
  );
}
