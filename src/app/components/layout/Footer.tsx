import Link from 'next/link';

interface FooterProps {
  hasCodeAccess: boolean;
}

export default function Footer({ hasCodeAccess }: FooterProps) {
  if (!hasCodeAccess) return null;

  return (
    <footer className="mt-16 border-t border-[var(--line-main)] bg-[rgba(6,6,6,0.92)]">
      <div className="mx-auto max-w-7xl px-4 py-8 md:px-6">
        <div className="ascii-panel grid gap-6 p-6 md:grid-cols-[1.4fr_1fr_auto] md:items-start">
          <div className="space-y-3">
            <p className="ascii-kicker">system footer</p>
            <p className="text-sm uppercase tracking-[0.16em] text-[var(--text-strong)]">
              [ bostoncrew.ru ] держит музыку, чарты и плейлисты в одном месте
            </p>
            <p className="text-sm leading-6 text-[var(--text-muted)]">
              Сервис живёт на ручной сборке, энтузиазме и донатах. Если проект тебе полезен,
              можно помочь ему не исчезнуть.
            </p>
          </div>

          <div className="space-y-3 text-sm uppercase tracking-[0.14em]">
            <Link href="/privacy" className="ascii-link block">
              [ privacy ]
            </Link>
            <Link href="/terms" className="ascii-link block">
              [ terms ]
            </Link>
            <Link href="/pay" className="ascii-link block">
              [ support / donate ]
            </Link>
          </div>

          <div className="flex items-start md:justify-end">
            <Link href="/pay" className="ascii-button ascii-button--solid">
              donate 100 r
            </Link>
          </div>
        </div>

        <p className="mt-4 text-xs uppercase tracking-[0.22em] text-[var(--text-soft)]">
          :: bostoncrew.ru // dark ascii build
        </p>
      </div>
    </footer>
  );
}
