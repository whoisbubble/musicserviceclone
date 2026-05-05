'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { LogIn, Radio, ShieldCheck, Sparkles } from 'lucide-react';
import { signIn } from 'next-auth/react';

const projects = ['tex.bostoncrew.ru', 'fuzzyemotions.bostoncrew.ru'];

type Mode = 'login' | 'register';

export default function LoginPage() {
  const router = useRouter();
  const [mode, setMode] = useState<Mode>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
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
    <div className="grid w-full gap-6 xl:grid-cols-[1.08fr_0.92fr]">
      <section className="hero-panel flex flex-col justify-between p-8 md:p-10">
        <div>
          <p className="section-kicker">bostoncrew access</p>
          <h1 className="mt-4 text-4xl font-semibold tracking-[-0.04em] text-white md:text-6xl">
            Музыкальная база, привязанная к вашему аккаунту
          </h1>
          <p className="mt-4 max-w-3xl text-sm leading-7 text-[var(--text-muted)] md:text-base">
            Вход нужен не только для подписки, но и для личной коллекции. Сохраняйте рабочие треки, возвращайтесь к ним позже и держите весь материал под рукой.
          </p>

          <div className="mt-8 grid gap-4 md:grid-cols-2">
            <div className="stat-card">
              <div className="flex items-center gap-3">
                <Radio className="h-5 w-5 text-[var(--accent-strong)]" />
                <span className="text-xs uppercase tracking-[0.2em] text-[var(--text-soft)]">проекты</span>
              </div>
              <div className="mt-4 space-y-2">
                {projects.map((project) => (
                  <a
                    key={project}
                    href={`https://${project}`}
                    target="_blank"
                    rel="noreferrer"
                    className="block text-sm font-medium text-white/86 transition hover:text-white"
                  >
                    {project}
                  </a>
                ))}
              </div>
            </div>

            <div className="stat-card">
              <div className="flex items-center gap-3">
                <ShieldCheck className="h-5 w-5 text-[var(--accent-strong)]" />
                <span className="text-xs uppercase tracking-[0.2em] text-[var(--text-soft)]">подписка</span>
              </div>
              <div className="mt-4 text-3xl font-semibold text-white">300 ₽ / 30 дней</div>
              <p className="mt-2 text-sm leading-6 text-[var(--text-muted)]">
                Бесплатно доступны каталог и предпрослушка. Полный доступ открывает скачивание, чарты и плейлисты.
              </p>
            </div>
          </div>
        </div>

        <div className="mt-8 rounded-[1.7rem] border border-white/10 bg-black/15 p-5 text-sm leading-7 text-[var(--text-muted)]">
          Общий код доступа больше не нужен. Теперь у каждого может быть свой личный кабинет, свой статус подписки и своя коллекция.
        </div>
      </section>

      <section className="panel-card p-8 md:p-10">
        <div className="grid grid-cols-2 gap-2 rounded-[1.35rem] border border-white/8 bg-black/15 p-2">
          <button
            type="button"
            onClick={() => setMode('login')}
            className={mode === 'login' ? 'primary-button w-full' : 'secondary-button w-full'}
          >
            Вход
          </button>
          <button
            type="button"
            onClick={() => setMode('register')}
            className={mode === 'register' ? 'primary-button w-full' : 'secondary-button w-full'}
          >
            Регистрация
          </button>
        </div>

        <div className="mt-8">
          <p className="section-kicker">{mode === 'login' ? 'sign in' : 'create account'}</p>
          <h2 className="mt-3 text-3xl font-semibold text-white">
            {mode === 'login' ? 'Войти в кабинет' : 'Создать личный кабинет'}
          </h2>
          <p className="mt-3 text-sm leading-6 text-[var(--text-muted)]">
            {mode === 'login'
              ? 'Войдите, чтобы управлять подпиской и работать со своей коллекцией.'
              : 'Создайте аккаунт и сразу получите личный профиль для доступа и сохранений.'}
          </p>
        </div>

        <form onSubmit={handleSubmit} className="mt-8 space-y-4">
          <div>
            <p className="mb-2 text-sm text-[var(--text-soft)]">Email</p>
            <input
              type="email"
              className="field-input"
              placeholder="you@example.com"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              autoComplete="email"
            />
          </div>

          <div>
            <p className="mb-2 text-sm text-[var(--text-soft)]">Пароль</p>
            <input
              type="password"
              className="field-input"
              placeholder="Минимум 6 символов"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
            />
          </div>

          <button type="submit" className="primary-button w-full justify-center" disabled={loading}>
            <LogIn className="h-4 w-4" />
            {loading ? 'Подождите...' : mode === 'login' ? 'Войти' : 'Создать аккаунт и войти'}
          </button>
        </form>

        {err && <p className="mt-4 text-sm text-[var(--danger)]">{err}</p>}

        <div className="mt-8 rounded-[1.7rem] border border-white/8 bg-black/15 p-5 text-sm leading-7 text-[var(--text-muted)]">
          <p className="font-semibold text-white">Как это работает</p>
          <p className="mt-2">1. Входите в аккаунт или создаёте новый.</p>
          <p className="mt-1">2. Сразу получаете доступ к каталогу и личной коллекции.</p>
          <p className="mt-1">3. Если нужен полный режим, включаете подписку на 30 дней.</p>
          <p className="mt-1">4. Сохраняете лучшие треки в своей коллекции и быстро находите их позже.</p>
        </div>

        <div className="mt-6 flex items-center gap-3 rounded-[1.35rem] border border-white/8 bg-white/5 px-4 py-3 text-sm text-[var(--text-muted)]">
          <Sparkles className="h-4 w-4 text-[var(--accent-strong)]" />
          После входа кнопки сохранения на карточках треков заработают автоматически.
        </div>
      </section>
    </div>
  );
}
