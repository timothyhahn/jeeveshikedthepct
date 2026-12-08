import { expect, test } from '@playwright/test';

const firstChapter = '/chapters/01-chapter-1/';
const mile100 = 'The sun rises on mile 100';
const secondPhoto = 'Ant Man looking at the 100 mile marker';
const thirdPhoto = 'Black Widow at mile 100';

test('readers can start the story and turn to the next chapter', async ({ page }) => {
	await page.goto('/', { waitUntil: 'domcontentloaded' });
	await expect(page.getByRole('heading', { level: 1, name: 'Introduction' })).toBeVisible();
	await page.evaluate(() => (document.documentElement.dataset.smokeTest = 'same-document'));

	await page.getByRole('link', { name: 'Start reading', exact: true }).click();
	await expect(page.getByRole('heading', { name: 'Chapter 1: Mexico to Idyllwild' })).toBeVisible();
	await expect(page.locator('html')).toHaveAttribute('data-smoke-test', 'same-document');

	await page.getByRole('link', { name: 'Next', exact: true }).click();
	await expect(
		page.getByRole('heading', { name: 'Chapter 2: Idyllwild to Wrightwood' })
	).toBeVisible();
});

test('the intro has one visible reading link below the downloads', async ({ page }) => {
	await page.setViewportSize({ width: 390, height: 850 });
	await page.goto('/', { waitUntil: 'domcontentloaded' });
	const links = page.getByRole('link', { name: 'Start reading', exact: true });
	const start = page
		.getByRole('navigation', { name: 'Chapter navigation' })
		.getByRole('link', { name: 'Start reading', exact: true });
	await expect(links).toHaveCount(1);
	await expect(start).toHaveAttribute('href', '/chapters/01-chapter-1');
	await expect(start).toHaveCSS('text-decoration-line', 'underline');
	const download = await page.getByRole('link', { name: 'Markdown', exact: true }).boundingBox();
	const action = await start.boundingBox();
	if (!download || !action) throw new Error('Expected downloads followed by Start reading');
	expect(action.y).toBeGreaterThan(download.y + download.height);
	await start.click();
	await expect(page.getByRole('heading', { name: 'Chapter 1: Mexico to Idyllwild' })).toBeVisible();
});

test('chapter navigation uses the destination section color', async ({ page }) => {
	await page.emulateMedia({ colorScheme: 'light' });
	const nav = page.getByRole('navigation', { name: 'Chapter navigation' });
	const accent = (label: string) =>
		nav
			.getByRole('link', { name: label, exact: true })
			.locator('span')
			.evaluate((arrow) => getComputedStyle(arrow).color);
	await page.goto('/', { waitUntil: 'domcontentloaded' });
	const desert = await accent('Start reading');
	await expect(nav.getByRole('link', { name: 'Start reading', exact: true })).toHaveCSS(
		'background-color',
		'rgba(0, 0, 0, 0)'
	);

	await page.goto('/chapters/04-chapter-4/', { waitUntil: 'domcontentloaded' });
	expect(await accent('Previous')).toBe(desert);
	expect(await accent('Next')).not.toBe(desert);
});

test('the chapter menu works by keyboard', async ({ page }) => {
	await page.goto('/', { waitUntil: 'domcontentloaded' });
	const menu = page.getByRole('button', { name: 'Part 1 - The Desert' });
	await menu.focus();
	await page.keyboard.press('Enter');
	await expect(menu).toHaveAttribute('aria-expanded', 'true');
	await page.keyboard.press('Tab');
	await expect(page.getByRole('link', { name: 'Chapter 1: Mexico to Idyllwild' })).toBeFocused();
	await page.keyboard.press('Escape');
	await expect(menu).toHaveAttribute('aria-expanded', 'false');
	await expect(menu).toBeFocused();
});

test('desktop readers can hover into a chapter list', async ({ page }) => {
	await page.goto('/', { waitUntil: 'domcontentloaded' });
	const menu = page.getByRole('button', { name: 'Part 1 - The Desert' });
	await menu.hover();
	await expect(menu).toHaveCSS('cursor', 'pointer');
	const chapter = page.getByRole('link', { name: 'Chapter 1: Mexico to Idyllwild' });
	await expect(chapter).toBeVisible();
	await chapter.hover();
	await expect(chapter).toBeVisible();
	await page.getByRole('heading', { name: 'Introduction' }).hover();
	await expect(chapter).toBeHidden();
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
		await expect(page.getByText(secondPhoto, { exact: true })).toBeHidden();
		const fullSize = page.getByRole('link', { name: secondPhoto, exact: true });
		const selectedSource = (await fullSize.getAttribute('href')) ?? '';
		const lightbox = page.getByRole('dialog', { name: 'Photo viewer' });
		const close = lightbox.getByRole('button', { name: 'Close' });

		if (width === 1440) {
			await fullSize.focus();
			await page.keyboard.press('Enter');
			await expect(close).toBeFocused();
		} else {
			await fullSize.click();
		}
		await expect(lightbox.getByText(secondPhoto, { exact: true })).toBeVisible();
		const selectedPhoto = lightbox.getByRole('img', { name: secondPhoto, exact: true });
		await expect(selectedPhoto).toHaveAttribute('src', selectedSource);
		await expect(selectedPhoto).toHaveJSProperty('naturalWidth', 16);
		if (width === 1440) {
			await page.keyboard.press('ArrowRight');
		} else {
			await lightbox.getByRole('button', { name: 'Next photo' }).click();
		}
		await expect(lightbox.getByText(thirdPhoto, { exact: true })).toBeVisible();
		if (width === 1440) {
			await page.keyboard.press('Escape');
			await expect(fullSize).toBeFocused();
		} else {
			await close.click();
		}
		await expect(lightbox).toBeHidden();

		// Reopening a different thumbnail should not reuse the last photo viewed.
		await page.getByRole('link', { name: mile100, exact: true }).click();
		await expect(lightbox.getByText(mile100, { exact: true })).toBeVisible();
		await close.click();
		await expect(lightbox).toBeHidden();
	});
}
