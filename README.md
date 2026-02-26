# BOSTONCREW.RU

Next.js 16 сервис с закрытым доступом по коду, поиском треков, чартами, плейлистами, прокси-слоем к внешнему API и донатами через Platega.

## Что это

Проект состоит из нескольких частей:
- фронтенд на Next.js App Router;
- закрытый доступ по коду через cookie `bc_friend`;
- серверный proxy к внешнему музыкальному API;
- страницы `tracks`, `chart`, `playlists`, `events`, `mussearch`;
- донаты через Platega;
- SQLite + Prisma для пользователей, доступа и донатов.

## Основная логика

- Пользователь сначала вводит код доступа на `/login`.
- Сервер ставит cookie `bc_friend` на 12 часов.
- `src/middleware.ts` не пускает на закрытые страницы без этой cookie.
- Основные данные по трекам и плейлистам идут через `src/app/api/proxy/route.ts`.
- Донат создается через `src/app/api/platega/checkout/route.ts`.
- Подтверждение доната приходит в `src/app/api/platega/webhook/route.ts`.
- После подтвержденного доната от 10 RUB popup `DonatePulse` отключается для данного браузера по `anonId`.

## Технологии

- Next.js 16
- React 19
- TypeScript
- Prisma 7
- SQLite
- NextAuth
- React Query
- Tailwind CSS

## Структура

- `src/app` - страницы и API routes
- `src/app/api/proxy/route.ts` - основной proxy к внешнему API
- `src/app/api/platega/*` - донаты и webhook
- `src/app/components` - UI и layout
- `src/app/lib` - константы, prisma, API helper'ы
- `prisma/schema.prisma` - схема БД
- `scripts` - утилиты обслуживания

## Переменные окружения

Нужны `.env` или `.env.local`.

Минимум:

```env
DATABASE_URL="file:./prisma/dev.db"
NEXTAUTH_SECRET="change-me"
APP_URL="http://localhost:3000"
SITE_ACCESS_CODE="FRIENDS-8247"
MUZVIZOR_TOKEN=""
PLATEGA_BASE_URL=""
PLATEGA_MERCHANT_ID=""
PLATEGA_SECRET=""
PLATEGA_PAYMENT_METHOD="2"
SUBSCRIPTION_DAYS="30"
```

Комментарии:
- `DATABASE_URL`: локально и на VPS может отличаться, это нормально.
- `APP_URL`: должен совпадать с реальным доменом в проде.
- `SITE_ACCESS_CODE`: код входа на сайт.
- `MUZVIZOR_TOKEN`: токен внешнего API.
- `PLATEGA_*`: данные для создания платежей и webhook.

## Установка

```bash
npm install
npx prisma generate
npx prisma db push
```

## Локальный запуск

```bash
npm run dev
```

Дополнительно:

```bash
npm run lint
npm run build
npm run start
```

## Деплой на VPS

Базовая последовательность:

```bash
git pull
npm install
npx prisma generate
npx prisma db push
npm run build
npm run start
```

Если используется process manager, перезапусти сервис после `build`.

## Обслуживание БД

Схема Prisma: `prisma/schema.prisma`

Модели:
- `User`
- `Entitlement`
- `Payment`
- `Donation`

После любого изменения схемы обязательно:

```bash
npx prisma generate
npx prisma db push
```

Важно:
- локальная БД и VPS БД могут быть в разных путях;
- главное, чтобы в каждой среде был корректный `DATABASE_URL`.

## Доступ на сайт

Файл: `src/app/api/access/login/route.ts`

Как работает:
- код доступа сравнивается с `SITE_ACCESS_CODE`;
- при успехе ставится `bc_friend`;
- срок жизни cookie: 12 часов.

Файл: `src/middleware.ts`

Что делает:
- без `bc_friend` закрытые страницы редиректят на `/login`;
- публично доступны только логин, webhook Platega, системные Next routes и favicon.

## Proxy и кэш

Файл: `src/app/api/proxy/route.ts`

Что делает:
- проксирует GET/POST к внешнему API;
- использует вашу текущую систему заголовков и маскировки;
- добавляет кэш и схлопывание одинаковых одновременных запросов.

Текущие TTL:
- `chart/*` -> 45 секунд
- `playlists/*` -> 3 минуты
- `genres/*` -> 6 часов
- `tracks?query=...` -> 20 секунд
- `tracks` без query -> 15 секунд

Request collapsing:
- если несколько пользователей одновременно делают одинаковый GET, наружу уходит один `fetch`;
- остальные ждут тот же `Promise`.

Это снижает пиковую нагрузку на внешний API.

## Донаты через Platega

Файлы:
- `src/app/api/platega/checkout/route.ts`
- `src/app/api/platega/webhook/route.ts`
- `src/app/components/ui/DonatePulse.tsx`

Схема:
1. пользователь нажимает donate;
2. сервер создает платеж в Platega;
3. браузеру выдается redirect URL;
4. Platega шлет callback на webhook;
5. в таблице `Donation` обновляется статус;
6. если донат подтвержден и сумма >= 10 RUB, popup DonatePulse отключается.

### Важно для продакшена

Webhook должен быть доступен снаружи по адресу:

```text
POST /api/platega/webhook
```

Если webhook не приходит:
- донат пройдет у провайдера;
- но сайт не узнает о подтверждении;
- popup о донате не отключится.

## Скрипты обслуживания

В `package.json` есть утилиты:

```bash
npm run grant
npm run add-donation
npm run stats
npm run users
npm run find-user
```

Перед использованием проверь содержимое `scripts/*.ts` и нужные env-переменные.

## Типовые проблемы

### 1. Сайт падает после изменений Prisma

Причина:
- изменили `schema.prisma`, но не применили схему на сервере.

Решение:

```bash
npx prisma generate
npx prisma db push
```

### 2. Не создается оплата

Проверь:
- `PLATEGA_BASE_URL`
- `PLATEGA_MERCHANT_ID`
- `PLATEGA_SECRET`
- `APP_URL`

Также проверь серверные логи route:
- `src/app/api/platega/checkout/route.ts`

### 3. Донат прошел, но popup не исчез

Проверь:
- дошел ли callback на `/api/platega/webhook`;
- есть ли запись в таблице `Donation` со статусом `CONFIRMED`;
- сумма доната не меньше 10 RUB.

### 4. Появляются ошибки доступа к страницам

Проверь:
- cookie `bc_friend`;
- корректность `SITE_ACCESS_CODE`;
- `src/middleware.ts`.

### 5. Внешний API начинает жаловаться на частоту

Что уже есть:
- кэш по типам запросов;
- request collapsing одинаковых одновременных GET.

Что делать дальше при росте нагрузки:
- увеличивать TTL на менее критичных данных;
- не тянуть лишние страницы/фильтры одновременно;
- следить за логами и частотой конкретных путей.

## Полезные проверки перед релизом

```bash
npm run lint
npm run build
```

Если обе команды проходят, проект в базовом смысле готов к деплою.

## Замечания

- В проекте есть предупреждение Next.js: `middleware` file convention is deprecated. Позже стоит перенести это на новый `proxy` convention Next 16.
- В некоторых файлах еще могут оставаться lint warnings по неиспользуемым переменным. Они не ломают работу, но лучше их подчистить.

## Быстрый чек-лист после обновления на сервере

```bash
git pull
npm install
npx prisma generate
npx prisma db push
npm run build
```

После этого:
- перезапусти приложение;
- проверь `/login`;
- проверь `/tracks`;
- проверь создание donate-платежа;
- проверь webhook.
