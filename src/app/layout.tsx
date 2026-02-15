import type { Metadata } from 'next';
import { Inter } from 'next/font/google';
import './globals.css';
import Header from '@/app/components/layout/Header';
import Footer from '@/app/components/layout/Footer';
import QueryProvider from '@/app/components/providers/QueryProvider';
import UpdateNotice from './components/ui/UpdateNotice';

const inter = Inter({ subsets: ['latin', 'cyrillic'] });

export const metadata: Metadata = {
  title: 'BOSTONCREW.RU',
  description: 'Поиск треков, чарты, плейлисты',
  keywords: 'поиск музыки, muzvizor ,скачать mp3, музыка по жанрам, треки онлайн, музыкальная библиотека',
  openGraph: {
    title: 'Поиск музыки - скачать MP3 бесплатно',
    description: 'Тысячи треков для прослушивания и скачивания',
    type: 'website',
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="ru">
      <body className={inter.className}>
        <QueryProvider>
          <div className="min-h-screen flex flex-col">
            <Header />
            <main className="flex-1 container mx-auto px-4 py-8">
              

            {/* Уведомление об обновлениях */}
            <UpdateNotice 
              message="🎉 Добавлена возможность скачивать плейлисты архивом! Нажимай «Попробовать скачать» на странице плейлиста."
              storageKey="update-notice-v2" // Новая версия = покажется снова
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