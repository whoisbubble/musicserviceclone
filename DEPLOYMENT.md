# Инструкция по деплою (VPS, PM2, NGINX)

Ниже описаны шаги для развертывания веб-приложения на Ubuntu VPS с использованием PM2 для управления процессами Node.js и Nginx в качестве обратного прокси-сервера (reverse proxy) с привязкой поддомена.

## 1. Подготовка сервера

Подключитесь к вашему VPS по SSH:
```bash
ssh user@your_server_ip
```

Обновите пакеты:
```bash
sudo apt update && sudo apt upgrade -y
```

Установите Node.js (рекомендуется версия 20.x или новее) и npm:
```bash
curl -fsSL https://deb.nodesource.com/setup_20.x | sudo -E bash -
sudo apt install -y nodejs
```

Установите PM2 глобально:
```bash
sudo npm install -g pm2
```

Установите Nginx:
```bash
sudo apt install -y nginx
```

## 2. Копирование и сборка приложения

1. Склонируйте репозиторий или скопируйте файлы приложения на сервер, например, в папку `/var/www/bostoncrew-ru`:
   ```bash
   sudo mkdir -p /var/www/bostoncrew-ru
   sudo chown -R $USER:$USER /var/www/bostoncrew-ru
   # ... клонирование или копирование файлов ...
   cd /var/www/bostoncrew-ru
   ```

2. Установите зависимости проекта:
   ```bash
   npm install
   ```

3. Настройте переменные окружения. Создайте файл `.env.local` (или `.env`):
   ```bash
   nano .env.local
   ```
   Впишите туда необходимые токены, например главный токен API:
   ```env
   VK_AUDIO_API_TOKEN=ваш_токен_здесь
   # Любые другие переменные, которые требует ваше приложение
   ```

4. Соберите Next.js приложение для продакшена:
   ```bash
   npm run build
   ```

## 3. Настройка PM2

PM2 будет запускать приложение и следить за тем, чтобы оно работало непрерывно (и перезапускалось при падениях или перезагрузке сервера).

Запустите приложение:
```bash
pm2 start npm --name "bostoncrew-ru" -- run start
```

> **Примечание (если порт 3000 занят):** 
> Если у вас на сервере уже крутятся другие сайты, вы можете запустить Next.js на другом порту, например `3005`. Для этого используйте такую команду запуска:
> ```bash
> pm2 start npm --name "bostoncrew-ru" -- start -- -p 3005
> ```


Настройте автозапуск PM2 при перезагрузке сервера:
```bash
pm2 startup
```
*Выполните команду, которую выдаст PM2 после запуска `pm2 startup` (она будет содержать `sudo env PATH...`).*

Сохраните текущий список процессов:
```bash
pm2 save
```

Приложение теперь работает локально на порту `3000` (или на том порту, который вы указали, например `3005`).

## 4. Настройка NGINX и поддомена

Чтобы сайт был доступен по вашему поддомену (например, `music.bostoncrew.ru`), настройте Nginx.

1. Убедитесь, что A-запись вашего поддомена в настройках DNS (там, где вы покупали домен) указывает на IP-адрес вашего VPS.

2. Создайте файл конфигурации для вашего сайта:
   ```bash
   sudo nano /etc/nginx/sites-available/bostoncrew-ru
   ```

3. Вставьте следующую конфигурацию (замените `music.bostoncrew.ru` на ваш реальный поддомен):
   ```nginx
   server {
       listen 80;
       server_name music.bostoncrew.ru;

       location / {
           # Если вы запустили PM2 на другом порту (например, 3005), 
           # укажите его здесь вместо 3000:
           proxy_pass http://localhost:3000;
           proxy_http_version 1.1;
           proxy_set_header Upgrade $http_upgrade;
           proxy_set_header Connection 'upgrade';
           proxy_set_header Host $host;
           proxy_cache_bypass $http_upgrade;
           proxy_set_header X-Real-IP $remote_addr;
           proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
           proxy_set_header X-Forwarded-Proto $scheme;
       }
   }
   ```

4. Активируйте конфигурацию, создав символическую ссылку:
   ```bash
   sudo ln -s /etc/nginx/sites-available/bostoncrew-ru /etc/nginx/sites-enabled/
   ```

5. Проверьте конфигурацию Nginx на ошибки:
   ```bash
   sudo nginx -t
   ```

6. Если всё `ok` и `successful`, перезапустите Nginx:
   ```bash
   sudo systemctl restart nginx
   ```

## 5. Получение SSL-сертификата (HTTPS)

Чтобы сайт работал по безопасному протоколу `https`, используйте бесплатный сертификат от Let's Encrypt.

1. Установите Certbot:
   ```bash
   sudo apt install -y certbot python3-certbot-nginx
   ```

2. Получите сертификат:
   ```bash
   sudo certbot --nginx -d music.bostoncrew.ru
   ```

3. Следуйте инструкциям (укажите email, согласитесь с правилами). Certbot автоматически обновит конфигурацию Nginx для поддержки HTTPS и настроит перенаправление с HTTP на HTTPS.

---

**Готово!** Ваше приложение теперь должно быть доступно по адресу `https://music.bostoncrew.ru`. 

Для обновления приложения в будущем просто стяните изменения из Git, выполните `npm run build` и перезапустите PM2 командой `pm2 restart bostoncrew-ru`.
