import type { Metadata } from 'next';
import { IBM_Plex_Mono } from 'next/font/google';
import { cookies } from 'next/headers';
import QueryProvider from '@/app/components/providers/QueryProvider';
import AppShell from '@/app/components/layout/AppShell';
import { prisma } from '@/app/lib/prisma';
import './globals.css';

const plexMono = IBM_Plex_Mono({
  subsets: ['latin', 'cyrillic'],
  weight: ['400', '500', '700'],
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
  const cookieStore = await cookies();
  const hasCodeAccess = cookieStore.get('bc_friend')?.value === '1';
  const anonId = cookieStore.get('bc_donate_anon')?.value;
  let hasDonated = false;

  if (anonId) {
    try {
      const donated = await prisma.donation.findFirst({
        where: { anonId, status: 'CONFIRMED', amount: { gte: 10 } },
        select: { id: true },
      });
      hasDonated = Boolean(donated);
    } catch (error) {
      console.error('Donation lookup failed in layout, fallback to hasDonated=false', error);
    }
  }

  return (
    <html lang="ru">
      <body className={plexMono.className}>
        <QueryProvider>
          <AppShell hasCodeAccess={hasCodeAccess} hasDonated={hasDonated}>
            {children}
          </AppShell>
        </QueryProvider>
      </body>
    </html>
  );
}
