'use client';

import { usePathname } from 'next/navigation';
import Header from '@/app/components/layout/Header';
import Footer from '@/app/components/layout/Footer';
import DonatePulse from '@/app/components/ui/DonatePulse';

interface AppShellProps {
  children: React.ReactNode;
  hasCodeAccess: boolean;
  hasDonated: boolean;
}

export default function AppShell({ children, hasCodeAccess, hasDonated }: AppShellProps) {
  const pathname = usePathname();
  const isLogin = pathname === '/login';

  if (isLogin) {
    return <main className="ascii-shell min-h-screen">{children}</main>;
  }

  return (
    <div className="ascii-shell min-h-screen flex flex-col">
      <Header hasCodeAccess={hasCodeAccess} />
      <main className="flex-1 px-4 py-6 md:px-6 md:py-8">
        <div className="mx-auto max-w-7xl">{children}</div>
      </main>
      <Footer hasCodeAccess={hasCodeAccess} />
      <DonatePulse enabled={hasCodeAccess && !hasDonated} />
    </div>
  );
}
