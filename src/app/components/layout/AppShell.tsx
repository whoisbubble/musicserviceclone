'use client';

import { usePathname } from 'next/navigation';
import Header from '@/app/components/layout/Header';
import Footer from '@/app/components/layout/Footer';
import Sidebar from '@/app/components/layout/Sidebar';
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
      <div className="min-h-screen xl:grid xl:grid-cols-[290px_minmax(0,1fr)]">
        {!isLogin && <Sidebar />}
        <div className="flex min-h-screen flex-col">
          {!isLogin && <Header />}
          <main
            className={`flex-1 px-4 pb-10 pt-5 md:px-6 md:pb-12 md:pt-6 xl:px-8 ${isLogin ? 'flex items-center' : ''}`}
          >
            <div className={`mx-auto w-full ${isLogin ? 'max-w-6xl' : 'max-w-7xl'}`}>{children}</div>
          </main>
          {!isLogin && <Footer />}
        </div>
      </div>
    </AccessProvider>
  );
}
