import type { Metadata } from 'next';
import { Inter } from 'next/font/google';
import QueryProvider from '@/app/components/providers/QueryProvider';
import AppShell from '@/app/components/layout/AppShell';
import { getUserAccess } from '@/app/lib/access';
import './globals.css';

const inter = Inter({
  subsets: ['latin', 'cyrillic'],
  variable: '--font-sans',
});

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
  const access = await getUserAccess();
  const accessState = {
    userId: access.userId,
    email: access.email,
    hasAccess: access.hasAccess,
    accessUntil: access.accessUntil ? access.accessUntil.toISOString() : null,
    isAuthenticated: access.isAuthenticated,
  };

  return (
    <html lang="ru">
      <body className={inter.className}>
        <QueryProvider>
          <AppShell accessState={accessState}>{children}</AppShell>
        </QueryProvider>
      </body>
    </html>
  );
}
