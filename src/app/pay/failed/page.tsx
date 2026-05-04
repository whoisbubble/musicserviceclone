import Link from 'next/link';

export default function Failed() {
  return (
    <div className="mx-auto max-w-3xl">
      <div className="panel-card p-8 text-center">
        <p className="section-kicker">Оплата не завершена</p>
        <h1 className="mt-3 text-3xl font-semibold text-white">Подписка не активирована</h1>
        <p className="mt-4 text-sm leading-7 text-slate-300">
          Ничего страшного. Можно попробовать ещё раз, когда будет удобно.
        </p>

        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <Link className="primary-button" href="/pay">
            Вернуться к оплате
          </Link>
          <Link className="secondary-button" href="/tracks">
            К трекам
          </Link>
        </div>
      </div>
    </div>
  );
}
