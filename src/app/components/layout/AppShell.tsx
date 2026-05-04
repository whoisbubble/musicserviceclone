'use client';

import { usePathname } from 'next/navigation';
import Header from '@/app/components/layout/Header';
import Footer from '@/app/components/layout/Footer';
import { AccessProvider, type AccessState } from '@/app/components/providers/AccessProvider';

interface AppShellProps {
  children: React.ReactNode;
  accessState: AccessState;
}

export default function AppShell({ children, accessState }: AppShellProps) {
  const pathname = usePathname();
  const isLogin = pathname === '/login';

  return (
    <AccessProvider value={accessState}>
      <div className="min-h-screen flex flex-col">
        {!isLogin && <Header />}
        <main className={`flex-1 px-4 py-6 md:px-6 md:py-8 ${isLogin ? 'flex items-center' : ''}`}>
          <div className="mx-auto w-full max-w-7xl">{children}</div>
        </main>
        {!isLogin && <Footer />}
      </div>
    </AccessProvider>
  );
}
