import Link from 'next/link';

export default function Footer() {
  return (
    <footer className="mt-16 border-t border-slate-700 bg-slate-950/70">
      <div className="mx-auto max-w-7xl px-4 py-8 md:px-6">
        <div className="panel-card grid gap-6 p-6 md:grid-cols-[1.4fr_1fr_auto]">
          <div>
            <p className="section-kicker">BostonCrew</p>
            <p className="mt-3 text-lg font-medium text-white">
              Бесплатно можно искать и смотреть каталог, подписка открывает скачивание и все закрытые разделы.
            </p>
            <p className="mt-3 text-sm leading-6 text-slate-300">
              Логика больше не завязана на общий код доступа. У каждого может быть свой аккаунт и
              своя подписка.
            </p>
          </div>

          <div className="space-y-3 text-sm text-slate-300">
            <Link href="/account" className="block hover:text-white">
              Личный кабинет
            </Link>
            <Link href="/pay" className="block hover:text-white">
              Оформить подписку
            </Link>
            <Link href="/privacy" className="block hover:text-white">
              Политика конфиденциальности
            </Link>
            <Link href="/terms" className="block hover:text-white">
              Пользовательское соглашение
            </Link>
          </div>

          <div className="flex items-start md:justify-end">
            <Link href="/pay" className="primary-button">
              Оплатить 300 ₽
            </Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
