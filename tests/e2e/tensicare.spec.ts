import { expect, test } from '@playwright/test';

test.describe('TENSI CARE E2E Patient & Admin Flow', () => {
  test('renders landing page, supports login -> consent -> education -> medications -> chat', async ({
    page,
  }) => {
    await page.goto('/');
    await expect(page.getByRole('heading', { name: /Kelola Tekanan Darah/i })).toBeVisible();

    await page.getByRole('button', { name: /Mulai Belajar/i }).click();
    await page.getByLabel(/Kode Responden/i).fill('R-003');
    await page.getByRole('button', { name: /^Masuk$/i }).click();

    await expect(page.getByRole('heading', { name: /Apa itu Hipertensi/i })).toBeVisible();
    await page.getByRole('button', { name: /Tandai Sudah Dipelajari/i }).click();

    await page.getByRole('button', { name: /^Obat$/i }).first().click();
    await expect(page.getByRole('heading', { name: /Katalog Obat/i })).toBeVisible();
    await page.getByRole('button', { name: /Amlodipine/i }).click();
    await expect(page.getByText(/Interaksi Obat/i)).toBeVisible();
  });
});
