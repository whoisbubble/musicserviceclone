import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
const track = (n: number) => ({
  id: `track-${n}`,
  title: `Test track ${n}`,
  artist: 'Test artist',
  bpm: 124,
  key: '8A',
  genre: { id: 1, name: 'House', slug: 'house' },
  stage: 'prime',
  language: 'ENG',
  audios: [
    {
      audio_id: `audio-${n}`,
      version: { id: 1, name: 'Main', slug: 'main' },
      length: 30,
      download: true,
    },
  ],
});
function wav() {
  const samples = 8000 * 30;
  const b = Buffer.alloc(44 + samples * 2);
  b.write('RIFF');
  b.writeUInt32LE(36 + samples * 2, 4);
  b.write('WAVEfmt ', 8);
  b.writeUInt32LE(16, 16);
  b.writeUInt16LE(1, 20);
  b.writeUInt16LE(1, 22);
  b.writeUInt32LE(8000, 24);
  b.writeUInt32LE(16000, 28);
  b.writeUInt16LE(2, 32);
  b.writeUInt16LE(16, 34);
  b.write('data', 36);
  b.writeUInt32LE(samples * 2, 40);
  return b;
}
test.beforeEach(async ({ page }) => {
  await page.route('**/api/proxy?**', async (route) => {
    const u = new URL(route.request().url());
    const p = u.searchParams.get('path');
    await route.fulfill({
      json: p?.startsWith('genres')
        ? { genres: [{ id: 1, name: 'House', slug: 'house' }] }
        : p?.startsWith('chart')
          ? [{ id: 1, position: 1, position_changed: 2, track: track(1) }]
          : {
              count: 100,
              next: 'page2',
              previous: null,
              tracks: Array.from({ length: 5 }, (_, i) =>
                track(i + 1 + (Number(u.searchParams.get('page') || 1) - 1) * 5),
              ),
            },
    });
  });
  const audio = wav();
  await page.route('**/api/public/play?**', (route) => {
    // Chromium can request more bytes after preloading metadata or seeking.
    // Serve those offsets just like the streaming endpoint.
    const match = /^bytes=(\d+)-(\d*)$/.exec(route.request().headers().range || '');
    const start = match ? Number(match[1]) : 0;
    const end = match?.[2] ? Math.min(Number(match[2]), audio.length - 1) : audio.length - 1;
    if (start > end) {
      return route.fulfill({
        status: 416,
        headers: { 'Content-Range': `bytes */${audio.length}` },
      });
    }
    return route.fulfill({
      status: match ? 206 : 200,
      contentType: 'audio/wav',
      body: audio.subarray(start, end + 1),
      headers: {
        'Accept-Ranges': 'bytes',
        'Content-Length': String(end - start + 1),
        ...(match ? { 'Content-Range': `bytes ${start}-${end}/${audio.length}` } : {}),
      },
    });
  });
});
test('inverted BPM can be corrected without resetting the search', async ({ page }) => {
  await page.goto('/tracks?q=artist&min=140&max=95');
  await expect(page.getByText('Минимальный BPM выше максимального.')).toBeVisible();
  await page.getByRole('button', { name: 'Поменять местами' }).click();
  await expect(page).toHaveURL(/q=artist&min=95&max=140/);
  await expect(page.locator('.track-row').first()).toBeVisible();
});

test('the last part of a large collection can be downloaded separately', async ({ page }) => {
  await page.addInitScript(
    (tracks) => localStorage.setItem('bostoncrew_collection', JSON.stringify(tracks)),
    Array.from({ length: 501 }, (_, i) => track(i + 1)),
  );
  await page.route('**/api/collection/download**', (route) =>
    route.fulfill({
      json:
        route.request().method() === 'POST'
          ? { jobId: 'last-part' }
          : { status: 'queued', total: 1, progress: 0 },
    }),
  );
  await page.goto('/collection');
  await page.getByRole('combobox', { name: 'Диапазон треков для ZIP' }).selectOption('2');
  const request = page.waitForRequest(
    (r) => r.method() === 'POST' && r.url().endsWith('/api/collection/download'),
  );
  await page.getByRole('button', { name: 'Скачать ZIP', exact: true }).click();
  expect((await request).postDataJSON().tracks.map((item: { id: string }) => item.id)).toEqual([
    'track-501',
  ]);
});

test('audio survives pagination, navigation, reload and restores volume/position', async ({
  page,
}) => {
  await page.goto('/tracks');
  await page.getByRole('button', { name: 'Слушать: Test track 1', exact: true }).click();
  await expect
    .poll(() => page.locator('audio').evaluate((a: HTMLAudioElement) => !a.paused))
    .toBe(true);
  await page.locator('audio').evaluate((a: HTMLAudioElement) => {
    a.currentTime = 7;
  });
  await page.getByRole('slider', { name: 'Громкость' }).fill('0.4');
  await page.getByRole('button', { name: 'Следующая страница', exact: true }).click();
  await expect(page).toHaveURL(/page=2/);
  await expect(page.locator('.track-row').first()).toContainText('Test track 6');
  await expect(page.locator('.player-track')).toContainText('Test track 1');
  await page.locator('.sidebar').getByRole('link', { name: 'Моя коллекция' }).click();
  await expect(page).toHaveURL(/collection/);
  await expect
    .poll(() => page.locator('audio').evaluate((a: HTMLAudioElement) => !a.paused))
    .toBe(true);
  await page.locator('.sidebar').getByRole('link', { name: 'Обзор музыки' }).click();
  await expect(page).toHaveURL(/page=2/);
  await page.waitForTimeout(1200);
  await page.reload();
  await expect(page.locator('.player-track')).toContainText('Test track 1');
  await expect(page.getByRole('slider', { name: 'Громкость' })).toHaveValue('0.4');
  await expect
    .poll(() => page.locator('audio').evaluate((a: HTMLAudioElement) => a.currentTime))
    .toBeGreaterThan(6);
  await expect(page.getByRole('button', { name: 'Воспроизвести', exact: true })).toBeVisible();
});
test('mute preserves the last volume across reload, even before selecting a track', async ({
  page,
}) => {
  await page.goto('/tracks');
  await expect(page.locator('.track-row')).toHaveCount(5);
  const volume = page.getByRole('slider', { name: 'Громкость' });
  await volume.fill('0.29');
  await page.getByRole('button', { name: 'Выключить звук' }).click();
  await page.reload();
  await expect(volume).toHaveValue('0');
  await page.getByRole('button', { name: 'Включить звук' }).click();
  await expect(volume).toHaveValue('0.29');
  await expect(page.locator('audio')).toHaveJSProperty('volume', 0.29);
});
test('the legacy player restores its queue without rewriting it during playback or seeks', async ({
  page,
}) => {
  await page.addInitScript(
    (queue) => {
      localStorage.setItem(
        'bc-player-v1',
        JSON.stringify({
          current: { track: queue[0], audioId: queue[0].audios[0].audio_id },
          queue,
          time: 8,
          volume: 0.41,
        }),
      );
    },
    [track(1), track(2)],
  );
  await page.goto('/tracks');
  const audio = page.locator('audio');
  await expect
    .poll(() => audio.evaluate((el: HTMLAudioElement) => el.currentTime))
    .toBeGreaterThan(7);
  await page.getByRole('button', { name: 'Очередь воспроизведения' }).click();
  await expect(page.locator('.queue-item')).toHaveCount(2);
  await page.keyboard.press('Escape');
  await expect(page.locator('.queue-panel')).toBeHidden();
  await page.evaluate(() => {
    const set = Storage.prototype.setItem;
    Storage.prototype.setItem = function (key, value) {
      if (key.startsWith('bc-player') && value.includes('track-2'))
        document.body.dataset.queueRewritten = 'yes';
      set.call(this, key, value);
    };
  });
  await page.getByRole('button', { name: 'Воспроизвести', exact: true }).click();
  await expect
    .poll(() =>
      audio.evaluate((el: HTMLAudioElement) => !el.paused && !el.seeking && el.currentTime > 8),
    )
    .toBe(true);
  await page.getByRole('slider', { name: 'Громкость' }).fill('0.33');
  await page.getByRole('slider', { name: 'Позиция воспроизведения' }).fill('12');
  await expect
    .poll(() => audio.evaluate((el: HTMLAudioElement) => el.currentTime))
    .toBeGreaterThan(13);
  await page.getByRole('button', { name: 'Пауза', exact: true }).click();
  expect(await page.evaluate(() => document.body.dataset.queueRewritten)).toBeUndefined();
  await expect
    .poll(() =>
      page.evaluate(() => JSON.parse(localStorage.getItem('bc-player-position-v1')!).time),
    )
    .toBeGreaterThan(13);
});
test('MP3 errors stay in the player, and retry downloads the requested track without a new tab', async ({
  page,
}) => {
  const ids: string[] = [];
  await page.route('**/api/public/play?**&download=1**', async (route) => {
    const query = new URL(route.request().url()).searchParams;
    const id = query.get('audioId')!;
    ids.push(id);
    if (ids.length === 1) {
      await route.fulfill({ status: 403, json: { error: 'Доступ к треку закрыт.' } });
      return;
    }
    await route.fulfill({
      contentType: 'audio/mpeg',
      headers: {
        'Content-Disposition': `attachment; filename="${id}.mp3"`,
        'Set-Cookie': `bc-file-${query.get('requestId')}=1; Path=/; Max-Age=120; SameSite=Strict`,
      },
      body: Buffer.from('ID3'),
    });
  });
  await page.goto('/tracks');
  await page.getByRole('button', { name: 'Слушать: Test track 1' }).click();
  await page.getByRole('button', { name: 'Скачать Test track 2' }).click();
  const alert = page.locator('.player-error');
  await expect(alert).toContainText('Доступ к треку закрыт.');
  await expect(page.locator('audio')).toHaveJSProperty('paused', false);
  await page.getByRole('button', { name: 'Следующая страница' }).click();
  const [file] = await Promise.all([
    page.waitForEvent('download'),
    alert.getByText('Повторить').click(),
  ]);
  expect(file.suggestedFilename()).toBe('audio-2.mp3');
  await expect(alert).toBeHidden();
  const [current] = await Promise.all([
    page.waitForEvent('download'),
    page.getByRole('button', { name: 'Скачать текущий трек' }).click(),
  ]);
  expect(current.suggestedFilename()).toBe('audio-1.mp3');
  expect(ids).toEqual(['audio-2', 'audio-2', 'audio-1']);
  await expect(page.locator('iframe[title="Передача MP3"]')).toHaveCount(0);
  await expect(page).toHaveURL(/tracks\?page=2/);
  expect(page.context().pages()).toHaveLength(1);
  await expect(page.locator('audio')).toHaveJSProperty('paused', false);
});
test('filters and search survive a failed API and reload; collection is persistent', async ({
  page,
}) => {
  await page.goto('/tracks');
  await page.getByRole('button', { name: 'Сохранить в коллекцию: Test track 1' }).click();
  await page.getByRole('textbox', { name: 'Поиск' }).count();
  await page.getByRole('searchbox', { name: 'Поиск', exact: true }).fill('artist');
  await page.getByRole('button', { name: 'Найти', exact: true }).click();
  await page.getByRole('button', { name: 'Фильтры', exact: true }).click();
  await page.getByLabel('BPM от', { exact: true }).fill('120');
  await expect(page).toHaveURL(/min=120/);
  await page.route('**/api/proxy?path=tracks**', (route) =>
    route.fulfill({ status: 502, json: { error: 'offline' } }),
  );
  await page.reload();
  await expect(page.getByText('Не удалось загрузить треки')).toBeVisible();
  await expect(page.getByRole('searchbox')).toHaveValue('artist');
  await expect(page).toHaveURL(/min=120/);
  await page
    .locator('.sidebar')
    .getByRole('link', { name: /Моя коллекция/ })
    .click();
  await expect(page.locator('.track-row')).toContainText('Test track 1');
});
test('archive progress survives navigation and reload', async ({ page }) => {
  await page.route('**/api/charts/download**', (route) =>
    route.fulfill({
      json:
        route.request().method() === 'POST'
          ? { jobId: 'test-job' }
          : { status: 'downloading', progress: 2, total: 5 },
    }),
  );
  await page.goto('/chart');
  await page.getByRole('button', { name: 'Скачать ZIP', exact: true }).click();
  await expect(page.locator('.download-tray')).toContainText('Загружено 2 из 5');
  await page.locator('.sidebar').getByRole('link', { name: 'Обзор музыки' }).click();
  await expect(page.locator('.download-tray')).toContainText('Загружено 2 из 5');
  await page.reload();
  await expect(page.locator('.download-tray')).toContainText('Загружено 2 из 5');
});
test('desktop and mobile layout have no overflow and pass accessibility checks', async ({
  page,
}) => {
  await page.goto('/tracks');
  await expect(page.locator('.track-row')).toHaveCount(5);
  const a11y = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa']).analyze();
  expect(a11y.violations).toEqual([]);
  for (const width of [375, 768, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(
      true,
    );
  }
  await page.getByRole('button', { name: 'Фильтры', exact: true }).click();
  const filters = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa']).analyze();
  expect(filters.violations).toEqual([]);
});
