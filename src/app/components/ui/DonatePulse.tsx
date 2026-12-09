'use client';

import { useEffect, useState } from 'react';

interface DonatePulseProps {
  enabled: boolean;
}

const DONATE_MESSAGES = [
  'Сервер, домен и поддержка API оплачиваются из моего кармана. Донат 100 ₽ помогает проекту не отключиться.',
  'Я поддерживаю сайт в одиночку: обновления, фиксы и стабильность. Любой донат — это реальная помощь в работе сервиса.',
  'Этот сервис не монетизируется подпиской. Если вам полезно — поддержите 100 ₽, это напрямую продлевает жизнь проекта.',
  'Каждый донат закрывает часть расходов на инфраструктуру. Без вашей поддержки сайт физически не сможет работать долго.',
  'Если вы уже донатили от 100 ₽ хотя бы один раз, эти напоминания для вас отключаются автоматически.',
];

const DONATE_PULSE_INTERVAL_MS = 50_000;
const DONATE_CLOSE_DELAY_MS = 10_000;

export default function DonatePulse({ enabled }: DonatePulseProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [canClose, setCanClose] = useState(false);
  const [message, setMessage] = useState(DONATE_MESSAGES[0]);

  useEffect(() => {
    if (!enabled) return;

    let isCancelled = false;
    let pulseTimer: number | undefined;
    let unlockTimer: number | undefined;

    const showPulse = () => {
      const randomIndex = Math.floor(Math.random() * DONATE_MESSAGES.length);
      setMessage(DONATE_MESSAGES[randomIndex]);
      setIsOpen(true);
      setCanClose(false);

      if (unlockTimer) window.clearTimeout(unlockTimer);
      unlockTimer = window.setTimeout(() => {
        if (!isCancelled) setCanClose(true);
      }, DONATE_CLOSE_DELAY_MS);

      pulseTimer = window.setTimeout(() => {
        if (!isCancelled) showPulse();
      }, DONATE_PULSE_INTERVAL_MS);
    };

    pulseTimer = window.setTimeout(showPulse, DONATE_PULSE_INTERVAL_MS);

    return () => {
      isCancelled = true;
      if (pulseTimer) window.clearTimeout(pulseTimer);
      if (unlockTimer) window.clearTimeout(unlockTimer);
    };
  }, [enabled]);

  if (!enabled || !isOpen) return null;

  return (
    <div className="fixed inset-0 z-[70] flex items-end justify-center bg-black/45 p-4 md:items-center">
      <div className="relative w-full max-w-xl rounded-2xl border border-slate-700 bg-slate-900 p-5 shadow-2xl">
        <button
          onClick={() => canClose && setIsOpen(false)}
          disabled={!canClose}
          className="absolute right-3 top-3 rounded-md border border-slate-600 px-2 py-1 text-xs text-slate-300 disabled:opacity-40"
          aria-label="Закрыть"
        >
          ×
        </button>

        <h3 className="pr-10 text-2xl font-bold text-slate-100 md:text-3xl">Поддержка проекта</h3>
        <p className="mt-3 text-base font-semibold leading-7 text-red-300 md:text-lg">
          Без поддержки проект перестанет работать через 10 дней.
        </p>
        <p className="mt-2 text-sm leading-6 text-emerald-300 md:text-base">
          После доната от 100 ₽ хотя бы один раз это уведомление больше не показывается.
        </p>
        <p className="mt-3 text-base leading-7 text-slate-200 md:text-lg">{message}</p>

        <a
          href="/pay"
          className="mt-6 inline-flex rounded-xl bg-purple-600 px-5 py-3 text-base font-semibold text-white transition hover:bg-purple-700"
        >
          Задонатить 100 ₽
        </a>
      </div>
    </div>
  );
}
