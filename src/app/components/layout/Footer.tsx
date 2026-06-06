import Link from 'next/link';

export default function Footer() {
  return (
    <footer className="border-t border-white/6 px-4 pb-8 pt-4 md:px-6 xl:px-8">
      <div className="mx-auto w-full max-w-7xl">
        <div className="panel-card grid gap-6 p-6 lg:grid-cols-[1.3fr_1fr] lg:items-center">
          <div>
            <p className="section-kicker">bostoncrew platform</p>
            <h2 className="mt-3 text-2xl font-semibold text-white">
              Каталог, подборки и личная коллекция без лишнего шума
            </h2>
            <p className="mt-3 max-w-2xl text-sm leading-7 text-[var(--text-muted)]">
              Полностью бесплатный и открытый музыкальный архив для диджеев и селекторов. Слушайте, сохраняйте и скачивайте без ограничений.
            </p>
          </div>

          <div className="grid gap-2 text-sm text-[var(--text-muted)] lg:justify-end">
            <Link href="/collection" className="footer-link">
              Моя коллекция
            </Link>
            <Link href="/privacy" className="footer-link">
              Политика конфиденциальности
            </Link>
            <Link href="/terms" className="footer-link">
              Пользовательское соглашение
            </Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
