import { expect, test } from '@playwright/test';

test('playlist covers resolve source-relative paths and survive list, grid and detail views', async ({
  page,
}) => {
  const path = '/media/playlists_pics/%D0%BC%D0%B8%D0%BA%D1%81.jpg.512x512_q85.jpg';
  const entries = [
    { id: 8, title: 'Есть обложка', thumbnail: path },
    { id: 9, title: 'Нет обложки', thumbnail: '' },
    { id: 10, title: 'Удалённая обложка', thumbnail: 'https://muzvizor.com/media/lost.jpg' },
  ].map((item) => ({ ...item, tracks: [], count: 1, date_updated: '', genres: [] }));
  await page.route('**/api/proxy?**', (route) => route.fulfill({ json: { genres: [] } }));
  await page.route('**/api/playlists/db**', (route) =>
    route.fulfill({
      json: route.request().url().includes('action=status')
        ? { isSyncing: false }
        : { count: entries.length, page: 1, result: entries },
    }),
  );
  await page.route('**/api/playlists/full?**', (route) => route.fulfill({ json: entries[0] }));
  await page.route('**/api/playlists/download**', (route) =>
    route.fulfill({
      json:
        route.request().method() === 'POST'
          ? { jobId: 'grid-job' }
          : { status: 'queued', progress: 0, total: 1 },
    }),
  );
  const targets = new Set<string>();
  await page.route('**/_next/image?**', (route) => {
    const target = new URL(route.request().url()).searchParams.get('url') || '';
    targets.add(target);
    if (target !== 'https://muzvizor.com' + path) return route.fulfill({ status: 404 });
    return route.fulfill({
      contentType: 'image/svg+xml',
      body: '<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512"><rect width="512" height="512" fill="navy"/></svg>',
    });
  });
  await page.goto('/playlists');
  const list = page.locator('.playlist-row');
  await expect(list).toHaveCount(3);
  await expect
    .poll(() =>
      list
        .first()
        .locator('img')
        .evaluate((img: HTMLImageElement) => img.naturalWidth),
    )
    .toBeGreaterThan(0);
  await expect(list.nth(1).locator('.playlist-small-art svg')).toBeVisible();
  await expect(list.last().locator('.playlist-small-art svg')).toBeVisible();
  expect([...targets].sort()).toEqual(
    ['https://muzvizor.com' + path, 'https://muzvizor.com/media/lost.jpg'].sort(),
  );
  await page.getByRole('button', { name: 'Плейлисты карточками' }).click();
  const card = page.locator('.playlist-card').first();
  await expect
    .poll(() => card.locator('img').evaluate((img: HTMLImageElement) => img.naturalWidth))
    .toBeGreaterThan(0);
  const zip = page.waitForRequest(
    (request) => request.method() === 'POST' && request.url().endsWith('/api/playlists/download'),
  );
  await page.getByRole('button', { name: 'Скачать ZIP: Есть обложка' }).click();
  expect((await zip).postDataJSON()).toEqual({ id: '8' });
  await expect(page).toHaveURL(/playlists\?view=grid/);
  await card.click();
  await expect
    .poll(() =>
      page.locator('.detail-heading img').evaluate((img: HTMLImageElement) => img.naturalWidth),
    )
    .toBeGreaterThan(0);
  await expect(page.getByRole('heading', { name: entries[0].title })).toBeVisible();
});
