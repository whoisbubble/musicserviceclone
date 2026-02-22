import type { Metadata } from 'next';
import { Inter } from 'next/font/google';
import { getServerSession } from 'next-auth';
import Header from '@/app/components/layout/Header';
import Footer from '@/app/components/layout/Footer';
import QueryProvider from '@/app/components/providers/QueryProvider';
import UpdateNotice from './components/ui/UpdateNotice';
import { authOptions } from './api/auth/[...nextauth]/authOptions';
import { getSessionUserId } from './lib/auth';
import './globals.css';

const inter = Inter({ subsets: ['latin', 'cyrillic'] });

export const metadata: Metadata = {
  title: 'BOSTONCREW.RU',
  description: 'Поиск треков, чарты и плейлисты для диджеев',
  keywords: 'поиск музыки, скачать mp3, чарты, плейлисты, треки онлайн',
  openGraph: {
    title: 'BOSTONCREW.RU',
    description: 'Тысячи треков для прослушивания и скачивания',
    type: 'website',
  },
};

export default async function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await getServerSession(authOptions);
  const isAuthenticated = Boolean(getSessionUserId(session));

  return (
    <html lang="ru">
      <body className={inter.className}>
        <QueryProvider>
          <div className="min-h-screen flex flex-col">
            <Header isAuthenticated={isAuthenticated} />
            <main className="flex-1 container mx-auto px-4 py-8">
              <UpdateNotice
                message="Великое обновление - доступны все треки из всех плейлистов"
                storageKey="update-notice-v6"
              />
              {children}
            </main>
            <Footer />
          </div>
        </QueryProvider>
      </body>
    </html>
  );
}

