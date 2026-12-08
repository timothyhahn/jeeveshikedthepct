import { expect, test } from '@playwright/test';

const firstChapter = '/chapters/01-chapter-1/';
const mile100 = 'The sun rises on mile 100';

test('readers can start the story and turn to the next chapter', async ({ page }) => {
	await page.goto('/', { waitUntil: 'domcontentloaded' });
	await expect(page.getByRole('heading', { level: 1, name: 'Introduction' })).toBeVisible();
	await page.evaluate(() => (document.documentElement.dataset.smokeTest = 'same-document'));

	await page.getByRole('link', { name: 'Start', exact: true }).click();
	await expect(page.getByRole('heading', { name: 'Chapter 1: Mexico to Idyllwild' })).toBeVisible();
	await expect(page.locator('html')).toHaveAttribute('data-smoke-test', 'same-document');

	await page.getByRole('link', { name: 'Next', exact: true }).click();
	await expect(
		page.getByRole('heading', { name: 'Chapter 2: Idyllwild to Wrightwood' })
	).toBeVisible();
});

for (const width of [390, 1440]) {
	test(`photos load in the ${width}px chapter layout`, async ({ page }) => {
		await page.setViewportSize({ width, height: 900 });
		// Exercise image decoding and lightbox state without depending on CDN uptime.
		await page.route('https://cdn.jeeveshikedthepct.com/images/**', (route) =>
			route.fulfill({
				contentType: 'image/svg+xml',
				body: '<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16"><rect width="16" height="16"/></svg>'
			})
		);
		await page.goto(firstChapter, { waitUntil: 'domcontentloaded' });
		const widePhoto = page.getByRole('img', {
			name: 'The first of many lizards we would see through the desert',
			exact: true
		});
		await expect(widePhoto).toHaveCSS('width', width === 390 ? '300px' : '610px');
		const photo = page.getByRole('img', { name: mile100, exact: true });
		await photo.scrollIntoViewIfNeeded();
		await expect(photo).toHaveJSProperty('naturalWidth', 16);
		await expect(photo).toHaveCSS('width', '300px');

		if (width === 1440) {
			const lightbox = page.locator('#modal');
			await photo.click();
			await expect(lightbox.getByRole('img', { name: mile100 })).toHaveJSProperty(
				'naturalWidth',
				16
			);
			await page.keyboard.press('ArrowRight');
			await expect(
				lightbox.getByRole('img', { name: 'Ant Man looking at the 100 mile marker' })
			).toBeVisible();
			await page.keyboard.press('Escape');
			await expect(lightbox).toBeHidden();
		}
	});
}
