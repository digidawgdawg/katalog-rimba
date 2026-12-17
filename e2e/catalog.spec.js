// @ts-check
import { test, expect } from '@playwright/test';
import { readFile } from 'node:fs/promises';
import { laravelDiagnostics } from './laravel-diagnostics.js';

test.afterEach(async ({}, testInfo) => {
  if (testInfo.status === testInfo.expectedStatus) {
    return;
  }

  const log = await readFile('test-results/laravel.log', 'utf8').catch((error) => {
    if (error.code === 'ENOENT') {
      return '';
    }
    throw error;
  });
  const diagnostics = laravelDiagnostics(log, process.cwd());
  if (diagnostics) {
    await testInfo.attach('Diagnostik Laravel', { body: diagnostics, contentType: 'text/plain' });
  }
});

test('beranda Rimba tampil dengan judul yang benar', async ({ page }) => {
  const response = await page.goto('/');
  expect(response?.status(), 'Status HTTP beranda Rimba').toBe(200);
  await expect(page).toHaveTitle('Undangan Digital Rimba untuk Anda');
  await expect(page.getByRole('main').getByRole('heading', { level: 1 })).toBeVisible();
});

test('pengunjung membuka katalog dan melanjutkan ke pilihan paket', async ({ page }) => {
  const home = await page.goto('/');
  expect(home?.status(), 'Status HTTP beranda sebelum membuka katalog').toBe(200);

  const [catalog] = await Promise.all([
    page.waitForResponse((response) => response.request().isNavigationRequest() && new URL(response.url()).pathname === '/katalog'),
    page.getByRole('link', { name: 'Mulai buat undangan', exact: true }).click(),
  ]);
  expect(catalog.status(), 'Status HTTP halaman katalog').toBe(200);
  await expect(page).toHaveURL(/\/katalog$/);
  await expect(page.getByRole('heading', { name: 'Katalog Undangan', level: 1 })).toBeVisible();

  const design = page.getByRole('article').filter({
    has: page.getByRole('link', { name: /^Pilih desain / }),
  }).first();
  const designName = await design.getByRole('heading', { level: 2 }).innerText();

  const [packages] = await Promise.all([
    page.waitForResponse((response) => {
      const url = new URL(response.url());
      return response.request().isNavigationRequest() && url.pathname === '/' && url.searchParams.has('tema');
    }),
    design.getByRole('link', { name: `Pilih desain ${designName}`, exact: true }).click(),
  ]);
  expect(packages.status(), 'Status HTTP halaman pilihan paket').toBe(200);
  await expect(page).toHaveURL(/\/\?tema=[^&#]+#package$/);
  await expect(page.getByText('Desain pilihan Anda', { exact: true })).toBeVisible();
  await expect(page.getByRole('main').getByText(designName, { exact: true })).toBeVisible();
});
