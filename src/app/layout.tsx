import type { Metadata } from 'next';
import QueryProvider from '@/app/components/providers/QueryProvider';
import AppShell from '@/app/components/layout/AppShell';
import { getUserAccess } from '@/app/lib/access';
import '@fontsource/manrope/latin-400.css';
import '@fontsource/manrope/latin-600.css';
import '@fontsource/manrope/latin-800.css';
import '@fontsource/manrope/cyrillic-400.css';
import '@fontsource/manrope/cyrillic-600.css';
import '@fontsource/manrope/cyrillic-800.css';
import './globals.css';

export const metadata: Metadata = {
  title: 'Boston Crew — музыкальная библиотека',
  icons: { icon: '/icon.svg' },
  description:
    'Музыкальный архив с треками, чартами, плейлистами и личной коллекцией для диджеев и селекторов.',
  keywords: 'музыкальный архив, треки, чарты, плейлисты, коллекция, dj, mp3',
  openGraph: {
    title: 'BOSTONCREW.RU',
    description: 'Треки, чарты, плейлисты и личная коллекция в одном музыкальном интерфейсе.',
    type: 'website',
  },
};

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const access = await getUserAccess();
  const accessState = {
    hasAccess: access.hasAccess,
    isAuthenticated: access.isAuthenticated,
  };

  return (
    <html lang="ru">
      <body>
        <QueryProvider>
          <AppShell accessState={accessState}>{children}</AppShell>
        </QueryProvider>
      </body>
    </html>
  );
}
