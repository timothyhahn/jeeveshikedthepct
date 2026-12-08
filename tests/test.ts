import { expect, test } from '@playwright/test';

test('the introduction and first chapter are readable', async ({ page }) => {
	await page.goto('/');
	await expect(page.getByRole('heading', { level: 1, name: 'Introduction' })).toBeVisible();

	await page.goto('/chapters/01-chapter-1/');
	await expect(page.getByRole('heading', { name: 'Chapter 1: Mexico to Idyllwild' })).toBeVisible();
	await page.getByRole('link', { name: 'Next', exact: true }).click();
	await expect(page.getByRole('heading', { name: 'Chapter 2: Idyllwild to Wrightwood' })).toBeVisible();
});
