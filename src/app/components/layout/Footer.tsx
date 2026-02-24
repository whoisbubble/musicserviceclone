import Link from 'next/link';

interface FooterProps {
  hasCodeAccess: boolean;
}

export default function Footer({ hasCodeAccess }: FooterProps) {
  if (!hasCodeAccess) return null;

  return (
    <footer className="mt-16 border-t border-slate-700 bg-slate-950/90">
      <div className="container mx-auto px-4 py-8">
        <div className="mx-auto max-w-3xl space-y-6 text-center">
          <Link
            href="/pay"
            className="inline-flex items-center justify-center rounded-xl bg-purple-600 px-5 py-3 text-sm font-medium text-white transition hover:bg-purple-700"
          >
            Donate 100 ₽
          </Link>

          <div className="flex flex-wrap justify-center gap-4 text-sm text-slate-400">
            <Link href="/privacy" className="transition hover:text-slate-200">
              Политика конфиденциальности
            </Link>
            <span>•</span>
            <Link href="/terms" className="transition hover:text-slate-200">
              Пользовательское соглашение
            </Link>
          </div>

          <p className="text-sm text-slate-400">
            Сервис работает на энтузиазме. Поддержка помогает держать его в онлайне.
          </p>

          <p className="pt-2 text-xs text-slate-500">© BOSTONCREW.RU</p>
        </div>
      </div>
    </footer>
  );
}
