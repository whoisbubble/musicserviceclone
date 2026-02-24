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
    return <main className="min-h-screen">{children}</main>;
  }

  return (
    <div className="min-h-screen flex flex-col">
      <Header hasCodeAccess={hasCodeAccess} />
      <main className="flex-1 container mx-auto px-4 py-8">{children}</main>
      <Footer hasCodeAccess={hasCodeAccess} />
      <DonatePulse enabled={hasCodeAccess && !hasDonated} />
    </div>
  );
}
