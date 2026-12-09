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
  await page.route('**/api/public/play?**', (route) =>
    route.fulfill({ contentType: 'audio/wav', body: wav(), headers: { 'accept-ranges': 'bytes' } }),
  );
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
