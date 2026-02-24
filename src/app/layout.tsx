import type { Metadata } from 'next';
import { Inter } from 'next/font/google';
import { cookies } from 'next/headers';
import QueryProvider from '@/app/components/providers/QueryProvider';
import AppShell from '@/app/components/layout/AppShell';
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
  const cookieStore = await cookies();
  const hasCodeAccess = cookieStore.get('bc_friend')?.value === '1';

  return (
    <html lang="ru">
      <body className={inter.className}>
        <QueryProvider>
          <AppShell hasCodeAccess={hasCodeAccess}>{children}</AppShell>
        </QueryProvider>
      </body>
    </html>
  );
}
