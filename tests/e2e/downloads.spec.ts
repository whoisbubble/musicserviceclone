import { test, expect } from '@playwright/test';

test.beforeEach(async ({ page }) => {
  await page.route('**/api/proxy?**', (route) =>
    route.fulfill({
      json: [
        {
          id: 1,
          position: 1,
          position_changed: 0,
          track: {
            id: 'a',
            title: 'Track',
            artist: 'Artist',
            audios: [{ audio_id: 'a', length: 60, version: { name: 'Main' } }],
          },
        },
      ],
    }),
  );
});

test('one submission per source, collapse survives reload, partial ZIP retries only missing tracks', async ({
  page,
}) => {
  const submitted: unknown[] = [];
  let checks = 0;
  let state = { status: 'queued', progress: 0, total: 0, failed: 0 };
  await page.route('**/api/charts/download**', async (route) => {
    if (route.request().method() === 'POST') {
      submitted.push(route.request().postDataJSON());
      await route.fulfill({ json: { jobId: 'batch-1' } });
    } else {
      checks++;
      await route.fulfill({ json: state });
    }
  });
  await page.goto('/chart');
  const start = page.getByRole('button', { name: 'Скачать ZIP', exact: true });
  await start.dblclick();
  const panel = page.locator('.download-tray');
  await expect(panel).toContainText('В очереди на сборку');
  await start.click();
  await panel.getByRole('button', { name: 'Свернуть скачивания' }).click();
  state = { status: 'ready', progress: 3, total: 3, failed: 1 };
  await page.reload();
  await expect(panel.getByRole('button', { name: 'Развернуть скачивания' })).toBeVisible();
  await panel.getByRole('button', { name: 'Развернуть скачивания' }).click();
  await expect(panel).toContainText('В архиве 2 из 3');
  expect(submitted).toEqual([{ period: 'month' }]);
  const afterCompletion = checks;
  await page.waitForTimeout(3000);
  expect(checks).toEqual(afterCompletion);
  state = { status: 'ready', progress: 3, total: 3, failed: 0 };
  await panel.getByRole('button', { name: 'Догрузить пропущенные' }).click();
  await expect(panel).toContainText('В архиве 3 из 3');
  expect(submitted[1]).toEqual({ jobId: 'batch-1', retryFailed: true });
  await expect(panel.locator('article')).toHaveCount(1);
});

test('an expired ZIP is rebuilt from the stored source and downloaded natively without leaving the page', async ({
  page,
}) => {
  const submitted: unknown[] = [];
  let expired = false;
  let forbidden = false;
  await page.route('**/api/charts/download**', async (route) => {
    const params = new URL(route.request().url()).searchParams;
    if (route.request().method() === 'POST') {
      submitted.push(route.request().postDataJSON());
      await route.fulfill({ json: { jobId: 'job-' + submitted.length } });
    } else if (expired && params.get('jobId') === 'job-1') {
      await route.fulfill({ status: 410, json: { error: 'Archive expired' } });
    } else if (params.get('action') === 'status') {
      await route.fulfill({ json: { status: 'ready', total: 3, progress: 3, failed: 0 } });
    } else if (forbidden) {
      await route.fulfill({ status: 403, json: { error: 'Access denied' } });
    } else {
      await route.fulfill({
        headers: { 'Content-Disposition': 'attachment; filename="chart.zip"' },
        contentType: 'application/zip',
        body: Buffer.from('PK'),
      });
    }
  });
  await page.goto('/chart?period=week');
  await page.getByRole('button', { name: 'Скачать ZIP', exact: true }).click();
  const panel = page.locator('.download-tray');
  await expect(panel).toContainText('В архиве 3 из 3');
  await page.reload();
  await expect(panel).toContainText('В архиве 3 из 3');
  expired = true;
  const download = panel.getByRole('button', { name: 'Скачать ZIP', exact: true });
  await download.click();
  await expect(panel).toContainText('больше не хранится');
  await panel.getByRole('button', { name: 'Собрать заново' }).click();
  await expect(panel).toContainText('В архиве 3 из 3');
  expect(submitted).toEqual([{ period: 'week' }, { period: 'week' }]);
  forbidden = true;
  await download.click();
  await expect(panel.getByRole('alert')).toContainText('Не удалось передать ZIP');
  await expect(page).toHaveURL(/chart\?period=week/);
  forbidden = false;
  const [file] = await Promise.all([page.waitForEvent('download'), download.click()]);
  expect(file.suggestedFilename()).toBe('chart.zip');
  await expect(panel.getByRole('alert')).toHaveCount(0);
  await expect(page).toHaveURL(/chart\?period=week/);
});

test('interrupted jobs can resume on small screens without hiding the player', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 660 });
  const requests: unknown[] = [];
  await page.route('**/api/charts/download**', async (route) => {
    if (route.request().method() === 'POST') {
      requests.push(route.request().postDataJSON());
      await route.fulfill({ json: { jobId: 'batch-3' } });
    } else
      await route.fulfill({
        json:
          requests.length > 1
            ? { status: 'downloading', progress: 1, total: 10 }
            : { status: 'error', error: 'Сбой при сохранении архива', progress: 1, total: 10 },
      });
  });
  await page.goto('/chart');
  await page.getByRole('button', { name: 'Скачать ZIP', exact: true }).click();
  const panel = page.locator('.download-tray');
  await expect(panel).toContainText('Сбой при сохранении');
  await panel.getByRole('button', { name: 'Продолжить' }).click();
  await expect(panel).toContainText('Загружено 1 из 10');
  expect(requests[1]).toEqual({ jobId: 'batch-3' });
  const tray = await panel.boundingBox();
  const player = await page.locator('.player').boundingBox();
  expect(tray!.y + tray!.height).toBeLessThanOrEqual(player!.y);
  expect(tray!.x + tray!.width).toBeLessThanOrEqual(375);
});
