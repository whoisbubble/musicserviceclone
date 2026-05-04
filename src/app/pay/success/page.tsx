import Link from 'next/link';

export default function Success() {
  return (
    <div className="mx-auto max-w-3xl">
      <div className="panel-card p-8 text-center">
        <p className="section-kicker">Оплата отправлена</p>
        <h1 className="mt-3 text-3xl font-semibold text-white">Платёж почти готов</h1>
        <p className="mt-4 text-sm leading-7 text-slate-300">
          Как только вебхук подтвердит транзакцию, подписка автоматически привяжется к аккаунту.
          После этого откроются полное прослушивание, скачивание и закрытые разделы.
        </p>

        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <Link className="primary-button" href="/account">
            Проверить кабинет
          </Link>
          <Link className="secondary-button" href="/tracks">
            Вернуться к трекам
          </Link>
        </div>
      </div>
    </div>
  );
}
