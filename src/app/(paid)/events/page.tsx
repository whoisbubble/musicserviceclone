// app/events/page.tsx
'use client';

import { Download } from 'lucide-react';
import PremiumNotice from '@/app/components/ui/PremiumNotice';
import { useAccessState } from '@/app/components/providers/AccessProvider';

// Список твоих плейлистов
const PLAYLISTS = [
  {
    id: '442',
    title: 'Музыка 90-х (зарубежная)',
    url: 'https://storage.yandexcloud.net/muzvizor-storage/442-muzyka-90-kh-zarubezhnaia.zip',
    category: '90-е'
  },
  {
    id: '443',
    title: 'Музыка 90-х (русская)',
    url: 'https://storage.yandexcloud.net/muzvizor-storage/443-muzyka-90-kh-rus.zip',
    category: '90-е'
  },
  {
    id: '476',
    title: 'Зарубежная музыка 2010-2014',
    url: 'https://storage.yandexcloud.net/muzvizor-storage/476-zarubezhnaia-muzyka-2010-2014.zip',
    category: '2010-е'
  },
  {
    id: '478',
    title: 'Зарубежная музыка 2015-2019',
    url: 'https://storage.yandexcloud.net/muzvizor-storage/478-zarubezhnaia-muzyka-2015-2019.zip',
    category: '2010-е'
  },
  {
    id: '477',
    title: 'Отечественная музыка 2010-2014',
    url: 'https://storage.yandexcloud.net/muzvizor-storage/477-otechestvennaia-muzyka-2010-2014.zip',
    category: '2010-е'
  },
  {
    id: '479',
    title: 'Отечественная музыка 2015-2019',
    url: 'https://storage.yandexcloud.net/muzvizor-storage/479-otechestvennaia-muzyka-2015-2019.zip',
    category: '2010-е'
  },
  {
    id: '458',
    title: 'Зарубежная музыка 00-х',
    url: 'https://storage.yandexcloud.net/muzvizor-storage/458-zarubezhnaia-muzyka-00-kh.zip',
    category: '2000-е'
  },
  {
    id: '459',
    title: 'Русская музыка 00-х',
    url: 'https://storage.yandexcloud.net/muzvizor-storage/459-russkaia-muzyka-00-kh.zip',
    category: '2000-е'
  },
  {
    id: '618',
    title: 'Warm Up 45-55 лет',
    url: 'https://storage.yandexcloud.net/muzvizor-storage/618-warm-up-45-55-let.zip',
    category: 'По возрастам'
  },
  {
    id: '554',
    title: 'Warm Up 35-45 лет',
    url: 'https://storage.yandexcloud.net/muzvizor-storage/554-warm-up-35-45-let.zip',
    category: 'По возрастам'
  },
  {
    id: '566',
    title: 'Медляки 35-45 лет',
    url: 'https://storage.yandexcloud.net/muzvizor-storage/566-medliaki-35-45-let.zip',
    category: 'По возрастам'
  },
  {
    id: '553',
    title: 'Prime Time 35-45 лет',
    url: 'https://storage.yandexcloud.net/muzvizor-storage/553-prime-time-35-45-let.zip',
    category: 'По возрастам'
  },
  {
    id: '619',
    title: 'Prime Time 45-55 лет',
    url: 'https://storage.yandexcloud.net/muzvizor-storage/619-prime-time-45-55-let.zip',
    category: 'По возрастам'
  },
  {
    id: '620',
    title: 'Душевные песни и медляки 45-55 лет',
    url: 'https://storage.yandexcloud.net/muzvizor-storage/620-dushevnye-pesni-i-medliaki-45-55-let.zip',
    category: 'По возрастам'
  },
  {
    id: '660',
    title: 'Prime Time 55-65 лет',
    url: 'https://storage.yandexcloud.net/muzvizor-storage/660-prime-time-55-65-let.zip',
    category: 'По возрастам'
  },
  {
    id: '659',
    title: 'Warm Up 55-65 лет',
    url: 'https://storage.yandexcloud.net/muzvizor-storage/659-warm-up-55-65-let.zip',
    category: 'По возрастам'
  },
  {
    id: '661',
    title: 'Душевные песни и медляки 55-65 лет',
    url: 'https://storage.yandexcloud.net/muzvizor-storage/661-dushevnye-pesni-i-medliaki-55-65-let.zip',
    category: 'По возрастам'
  },
  {
    id: '247',
    title: 'Пацанский Prime Time',
    url: 'https://storage.yandexcloud.net/muzvizor-storage/247-patsanskii-prime-time.zip',
    category: 'Пацанское'
  },
  {
    id: '244',
    title: 'Пацанские отбивки',
    url: 'https://storage.yandexcloud.net/muzvizor-storage/244-patsanskie-otbivki.zip',
    category: 'Пацанское'
  },
  {
    id: '246',
    title: 'Пацанские медляки',
    url: 'https://storage.yandexcloud.net/muzvizor-storage/246-patsanskie-medliaki.zip',
    category: 'Пацанское'
  },
  {
    id: '1495',
    title: 'Музыка из советского кино',
    url: 'https://storage.yandexcloud.net/muzvizor-storage/1495-muzyka-iz-sovetskogo-kino.zip',
    category: 'Кино'
  },
  {
    id: '203',
    title: 'Популярные саундтреки',
    url: 'https://storage.yandexcloud.net/muzvizor-storage/203-populiarnye-saundtreki.zip',
    category: 'Кино'
  },
  {
    id: '375',
    title: '12 июня — День России',
    url: 'https://storage.yandexcloud.net/muzvizor-storage/375-12-iiunia-den-rossii.zip',
    category: 'Праздники'
  },
    {
    id: '192',
    title: 'Детские зарубежные',
    url: 'https://storage.yandexcloud.net/muzvizor-storage/192-detskie-zarubezhnye.zip',
    category: 'Детские'
  }, //
    {
    id: '1451',
    title: 'Рок, Хесоям Прайм',
    url: 'https://storage.yandexcloud.net/muzvizor-storage/1451-h3s0yam-rock-prime-time.zip',
    category: 'Рок'
  },
    {
    id: '706',
    title: 'MTV: Rock',
    url: 'https://storage.yandexcloud.net/muzvizor-storage/706-mtv-rock.zip',
    category: 'Рок'
  },
    {
    id: "ricky-mix-1",
    title: "Ricky Stark - ФОРС-МАЖОРНЫЙ МИКС №1 (Hip-Hop)",
    url: "https://storage.yandexcloud.net/muzvizor-storage/Ricky%20Stark%20-%20%D0%A4%D0%9E%D0%A0%D0%A1-%D0%9C%D0%90%D0%96%D0%9E%D0%A0%D0%9D%D0%AB%D0%99%20%D0%9C%D0%98%D0%9A%D0%A1%20%E2%84%961%20%28Hip-Hop%29.mp3",
    category: "MIX"
  },
  {
    id: "ricky-mix-2",
    title: "Ricky Stark - ФОРС-МАЖОРНЫЙ МИКС №2 (Open Format)",
    url: "https://storage.yandexcloud.net/muzvizor-storage/Ricky%20Stark%20-%20%D0%A4%D0%9E%D0%A0%D0%A1-%D0%9C%D0%90%D0%96%D0%9E%D0%A0%D0%9D%D0%AB%D0%99%20%D0%9C%D0%98%D0%9A%D0%A1%20%E2%84%962%20%28Open%20Format%29.mp3",
    category: "MIX"
  },
  {
    id: "ricky-mix-3",
    title: "Ricky Stark - ФОРС-МАЖОРНЫЙ МИКС №3 (Rus Pop)",
    url: "https://storage.yandexcloud.net/muzvizor-storage/Ricky%20Stark%20-%20%D0%A4%D0%9E%D0%A0%D0%A1-%D0%9C%D0%90%D0%96%D0%9E%D0%A0%D0%9D%D0%AB%D0%99%20%D0%9C%D0%98%D0%9A%D0%A1%20%E2%84%963%20%28Rus%20Pop%29.mp3",
    category: "MIX"
  },
  {
    id: "ricky-mix-11",
    title: "Ricky Stark - ФОРС-МАЖОРНЫЙ МИКС №11 (Hype Pop)",
    url: "https://storage.yandexcloud.net/muzvizor-storage/Ricky%20Stark%20-%20%D0%A4%D0%9E%D0%A0%D0%A1-%D0%9C%D0%90%D0%96%D0%9E%D0%A0%D0%9D%D0%AB%D0%99%20%D0%9C%D0%98%D0%9A%D0%A1%20%E2%84%9611%20%28Hype%20Pop%29.mp3",
    category: "MIX"
  },
  {
    id: "ricky-mix-17",
    title: "Ricky Stark - ФОРС-МАЖОРНЫЙ МИКС №17 (Rus POP Prime)",
    url: "https://storage.yandexcloud.net/muzvizor-storage/Ricky%20Stark%20-%20%D0%A4%D0%9E%D0%A0%D0%A1-%D0%9C%D0%90%D0%96%D0%9E%D0%A0%D0%9D%D0%AB%D0%99%20%D0%9C%D0%98%D0%9A%D0%A1%20%E2%84%9617%20%28Rus%20POP%20Prime%29.mp3",
    category: "MIX"
  },
  {
    id: "ricky-mix-18",
    title: "Ricky Stark - ФОРС-МАЖОРНЫЙ МИКС №18 (Rus POP Prime)",
    url: "https://storage.yandexcloud.net/muzvizor-storage/Ricky%20Stark%20-%20%D0%A4%D0%9E%D0%A0%D0%A1-%D0%9C%D0%90%D0%96%D0%9E%D0%A0%D0%9D%D0%AB%D0%99%20%D0%9C%D0%98%D0%9A%D0%A1%20%E2%84%9618%20%28Rus%20POP%20Prime%29.mp3",
    category: "MIX"
  },
  {
    id: "1680",
    title: "MTV: Pop Russia",
    url: "https://storage.yandexcloud.net/muzvizor-storage/1680-mtv-pop-russia.zip",
    category: "Pop"
  },
  {
    id: "705",
    title: "MTV: Pop Dance",
    url: "https://storage.yandexcloud.net/muzvizor-storage/705-mtv-pop-dance.zip",
    category: "Dance"
  },
  {
    id: "702",
    title: "MTV: Hip-Hop & RNB",
    url: "https://storage.yandexcloud.net/muzvizor-storage/702-mtv-hip-hop-rb.zip",
    category: "Hip-Hop"
  },
  {
    id: "704",
    title: "MTV: Oldschool Big Beat",
    url: "https://storage.yandexcloud.net/muzvizor-storage/704-mtv-oldschool-big-beat.zip",
    category: "Electronic"
  },
  {
    id: "143",
    title: "MuzVizor: Клубные хиты эпохи нулевых (compiled by Ricky Stark)",
    url: "https://storage.yandexcloud.net/muzvizor-storage/143-muzvizor-klubnye-khity-epokhi-nulevykh-compiled-by-ricky-stark.zip",
    category: "Dance"
  },
  {
    id: "708",
    title: "MTV: Медляки",
    url: "https://storage.yandexcloud.net/muzvizor-storage/708-mtv-medliaki.zip",
    category: "Pop"
  }
];

// Группируем по категориям
const groupedPlaylists = PLAYLISTS.reduce((acc, playlist) => {
  if (!acc[playlist.category]) {
    acc[playlist.category] = [];
  }
  acc[playlist.category].push(playlist);
  return acc;
}, {} as Record<string, typeof PLAYLISTS>);

export default function EventsPage() {
  const access = useAccessState();

  if (!access.hasAccess) {
    return (
      <PremiumNotice
        title="Архивы доступны по подписке"
        description="Здесь лежат прямые архивы, тематические подборки и дополнительные материалы. Бесплатный режим сюда не открывает доступ."
      />
    );
  }

  return (
    <div className="space-y-8">
      {/* Шапка */}
      <div>
        <h1 className="text-3xl font-bold mb-2">Ссылки на некоторые плейлисты</h1>
        <p className="text-gray-600">
          Здесь собраны некоторые плейлисты, которые скорее всего могут скачаться(не гарантированно)
        </p>
      </div>

      {/* Список по категориям */}
      <div className="space-y-8">
        {Object.entries(groupedPlaylists).map(([category, playlists]) => (
          <div key={category} className="space-y-4">
            <h2 className="text-xl font-semibold border-b pb-2">{category}</h2>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {playlists.map((playlist) => (
                <a
                  key={playlist.id}
                  href={playlist.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="block p-4 bg-white rounded-xl border hover:shadow-lg transition group"
                >
                  <div className="flex items-start justify-between">
                    <div className="flex-1">
                      <h3 className="font-medium group-hover:text-purple-600 transition">
                        {playlist.title}
                      </h3>
                      <p className="text-sm text-gray-500 mt-1">
                        ID: {playlist.id}
                      </p>
                    </div>
                    <Download className="w-5 h-5 text-gray-400 group-hover:text-purple-600 transition" />
                  </div>
                </a>
              ))}
            </div>
          </div>
        ))}
      </div>

      {/* Общее количество */}
      <div className="text-sm text-gray-500 border-t pt-4">
        Всего плейлистов: {PLAYLISTS.length}
      </div>
    </div>
  );
}
