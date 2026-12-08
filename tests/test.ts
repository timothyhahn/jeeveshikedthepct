import { expect, test } from '@playwright/test';

test('the introduction and first chapter are readable', async ({ page }) => {
	await page.goto('/', { waitUntil: 'domcontentloaded' });
	await expect(page.getByRole('heading', { level: 1, name: 'Introduction' })).toBeVisible();

	await page.goto('/chapters/01-chapter-1/', { waitUntil: 'domcontentloaded' });
	await expect(page.getByRole('heading', { name: 'Chapter 1: Mexico to Idyllwild' })).toBeVisible();
	const mileMarker = page.getByRole('img', { name: 'The sun rises on mile 100', exact: true });
	await expect(mileMarker).toBeVisible();
	await expect(mileMarker.locator('..')).toHaveJSProperty('tagName', 'PICTURE');
	await page.getByRole('link', { name: 'Next', exact: true }).click();
	await expect(page.getByRole('heading', { name: 'Chapter 2: Idyllwild to Wrightwood' })).toBeVisible();
});
