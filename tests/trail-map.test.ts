import { expect, test, type Page } from '@playwright/test';

const chapter = (slug: string) => `/chapters/${slug}/`;
const progress = (page: Page) => page.getByRole('complementary', { name: 'Trail progress' });
const fill = (page: Page) => progress(page).locator('path.walked');
const coverage = async (page: Page) => (await fill(page).getAttribute('d')) ?? '';
const segments = (path: string) => path.split('M').slice(1);
const mapTab = (page: Page) => page.getByRole('button', { name: /^Trail map ·/ });
const drawer = (page: Page) => page.getByRole('dialog', { name: 'Trail map' });

async function scrollToBeat(page: Page, label: string) {
	await page.locator(`[data-trail-beat="${label}"]`).evaluate((anchor) => {
		window.scrollBy(0, anchor.getBoundingClientRect().top - window.innerHeight * 0.39);
	});
}

async function read(page: Page, label: string) {
	await scrollToBeat(page, label);
	await expect(progress(page).getByText(label, { exact: true })).toBeVisible();
}

test('coverage grows, pauses in town, and carries between chapters', async ({ page }) => {
	await page.setViewportSize({ width: 1440, height: 900 });
	await page.emulateMedia({ reducedMotion: 'reduce' });
	await page.goto(chapter('01-chapter-1'), { waitUntil: 'domcontentloaded' });
	await expect(progress(page).getByText('Southern terminus')).toBeVisible();
	await expect(progress(page).getByRole('img')).not.toHaveClass(/\bentering\b/);
	await expect(fill(page)).toHaveCount(0);

	await read(page, 'Scissors Crossing');
	const crossing = await coverage(page);
	await read(page, 'Julian');
	await expect(fill(page)).toHaveAttribute('d', crossing);
	await read(page, 'Lake Morena');
	await expect(fill(page)).not.toHaveAttribute('d', crossing);

	await read(page, 'Paradise Valley Cafe');
	const desert = await coverage(page);
	await page.goto(chapter('02-chapter-2'), { waitUntil: 'domcontentloaded' });
	await expect(progress(page).getByText('Idyllwild', { exact: true })).toBeVisible();
	await expect(fill(page)).toHaveAttribute('d', desert);
});

test('the flip leaves an unfilled gap, and the afterword preserves the finish', async ({
	page
}) => {
	await page.setViewportSize({ width: 1440, height: 900 });
	await page.emulateMedia({ reducedMotion: 'reduce' });
	await page.goto(chapter('09-chapter-9'), { waitUntil: 'domcontentloaded' });
	await read(page, 'Mount Shasta');
	const california = await coverage(page);

	await page.goto(chapter('10-intermission-1'), { waitUntil: 'domcontentloaded' });
	await read(page, 'Timberline Lodge');
	await expect(fill(page)).toHaveAttribute('d', california);
	await page.goto(chapter('11-chapter-10'), { waitUntil: 'domcontentloaded' });
	await read(page, 'Bridge of the Gods');
	const flipped = segments(await coverage(page));
	expect(flipped).toHaveLength(2);

	await page.goto(chapter('14-chapter-12'), { waitUntil: 'domcontentloaded' });
	await read(page, 'Fire closure · turnaround');
	const north = await coverage(page);
	await read(page, 'Back at Harts Pass');
	await expect(fill(page)).toHaveAttribute('d', north);

	await page.goto(chapter('18-chapter-14'), { waitUntil: 'domcontentloaded' });
	await read(page, 'Timberline Lodge · finish');
	const finish = await coverage(page);
	const spans = segments(finish);
	expect(spans).toHaveLength(2);
	expect(spans[0].split(' ').length).toBeGreaterThan(flipped[0].split(' ').length);
	await page.goto(chapter('19-afterword'), { waitUntil: 'domcontentloaded' });
	await expect(progress(page).getByText('Mile 2100', { exact: true })).toBeVisible();
	await expect(fill(page)).toHaveAttribute('d', finish);
});

test('the map entrance plays on first opening and not after a chapter reload', async ({ page }) => {
	await page.setViewportSize({ width: 390, height: 850 });
	await page.emulateMedia({ reducedMotion: 'no-preference' });
	const svg = drawer(page).getByRole('img', { name: 'The Pacific Crest Trail' });
	const toggle = mapTab(page);
	const seen = () => page.evaluate(() => sessionStorage.getItem('pct-map-entrance'));

	await page.goto(chapter('01-chapter-1'), { waitUntil: 'domcontentloaded' });
	await expect(toggle).toBeVisible();
	await expect(svg).toHaveCount(0);
	expect(await seen()).toBeNull();
	await toggle.click();
	await expect(svg).toHaveClass(/\bentering\b/);
	expect(await seen()).toBe('1');
	await expect(svg).not.toHaveClass(/\bentering\b/);

	await page.goto(chapter('02-chapter-2'), { waitUntil: 'domcontentloaded' });
	await toggle.click();
	await expect(svg).toBeVisible();
	await expect(svg).not.toHaveClass(/\bentering\b/);
	expect(await seen()).toBe('1');

	// Idyllwild shows only the single southern span completed in Chapter 1.
	await expect(fill(page)).toHaveCSS('stroke-dasharray', 'none');
	expect(segments(await coverage(page))).toHaveLength(1);
	const fraction = await fill(page).evaluate((path: SVGPathElement) => {
		const route = path.ownerSVGElement?.querySelector<SVGPathElement>('path.trail');
		return path.getTotalLength() / (route?.getTotalLength() ?? 0);
	});
	expect(fraction).toBeCloseTo(0.05, 3);
});

test('the map and prose share a centered desktop spread and the map opens on demand on phones', async ({
	page
}) => {
	await page.setViewportSize({ width: 1440, height: 900 });
	await page.goto(chapter('01-chapter-1'), { waitUntil: 'domcontentloaded' });
	const svg = progress(page).getByRole('img', { name: 'The Pacific Crest Trail' });
	await expect(svg).toBeVisible();
	const drawing = await svg.boundingBox();
	const prose = await page.locator('article p').first().boundingBox();
	if (!drawing || !prose) throw new Error('Map and story must be visible');
	expect(drawing.x + drawing.width).toBeLessThan(prose.x);
	const mapPane = await page.locator('.map-pane').boundingBox();
	const storyPane = await page.locator('.story-pane').boundingBox();
	if (!mapPane || !storyPane) throw new Error('Expected both panes in the spread');
	expect(mapPane.width / (mapPane.width + storyPane.width)).toBeCloseTo(0.4, 2);
	expect((mapPane.x + storyPane.x + storyPane.width) / 2).toBeCloseTo(720, 0);

	await page.setViewportSize({ width: 390, height: 850 });
	await expect(svg).toBeHidden();
	await expect(mapTab(page)).toHaveAccessibleName('Trail map · Mile 0');
	await mapTab(page).click();
	await expect(drawer(page)).toBeVisible();
	await expect(svg).toBeVisible();

	await page.setViewportSize({ width: 1440, height: 900 });
	await expect(drawer(page)).toHaveCount(0);
	await expect(svg).toBeVisible();
	await expect(mapTab(page)).toHaveCount(0);
});

test('the mobile map follows the story and closes without losing the reading position', async ({
	page
}) => {
	await page.setViewportSize({ width: 390, height: 844 });
	await page.emulateMedia({ reducedMotion: 'reduce' });
	await page.goto(chapter('01-chapter-1'), { waitUntil: 'domcontentloaded' });
	const tab = mapTab(page);
	await expect(tab).toHaveAccessibleName('Trail map · Mile 0');
	const initial = await tab.boundingBox();
	const prose = await page.locator('article p').first().boundingBox();
	if (!initial || !prose) throw new Error('Expected the map tab alongside the story');
	expect(initial.width).toBeGreaterThanOrEqual(44);
	expect(initial.x + initial.width).toBeLessThan(prose.x);

	await scrollToBeat(page, 'Scissors Crossing');
	await expect(tab).toHaveAccessibleName('Trail map · Mile 77.3');
	expect((await tab.boundingBox())?.y).toBe(initial.y);
	const walked = tab.locator('.trail-line > span');
	await expect(walked).toHaveCSS('bottom', '0px');
	const walkedSpan = await walked.boundingBox();
	if (!walkedSpan) throw new Error('Expected the tab to mark the stretch already hiked');
	expect(walkedSpan.height).toBeGreaterThan(1);

	await scrollToBeat(page, 'Julian');
	await expect(tab).toHaveAccessibleName('Trail map · Off trail');
	expect((await walked.boundingBox())?.height).toBe(walkedSpan.height);
	const y = await page.evaluate(() => window.scrollY);

	await tab.click();
	const panel = drawer(page);
	await expect(panel.getByText('Julian', { exact: true })).toBeVisible();
	await expect(panel.getByText('Off trail', { exact: true })).toBeVisible();
	const story = page.locator('.story-pane');
	await expect(story).toHaveCSS('filter', 'blur(6px)');
	const back = panel.getByRole('button', { name: 'Close trail map' });
	await expect(back).toBeFocused();
	await page.keyboard.press('Enter');
	await expect(panel).toBeHidden();
	await expect(tab).toBeFocused();
	await expect(story).toHaveCSS('filter', 'none');
	expect(await page.evaluate(() => window.scrollY)).toBe(y);

	await tab.click();
	await expect(panel).toBeVisible();
	await page.keyboard.press('Escape');
	await expect(panel).toBeHidden();

	await tab.click();
	await expect(panel).toBeVisible();
	await page.mouse.click(389, 400);
	await expect(panel).toBeHidden();
	expect(await page.evaluate(() => window.scrollY)).toBe(y);
});

test.describe('touch controls', () => {
	test.use({ hasTouch: true });

	test('dismissing the map by touch clears the tab highlight', async ({ page }) => {
		await page.setViewportSize({ width: 390, height: 844 });
		await page.emulateMedia({ reducedMotion: 'reduce' });
		await page.goto(chapter('01-chapter-1'), { waitUntil: 'domcontentloaded' });
		const tab = mapTab(page);
		const panel = drawer(page);

		await tab.tap();
		await panel.getByRole('button', { name: 'Close trail map' }).tap();
		await expect(tab).toHaveAttribute('aria-expanded', 'false');
		await expect(tab).not.toBeFocused();
		await expect(tab).toHaveCSS('outline-style', 'none');

		await tab.tap();
		await expect(panel).toBeVisible();
		await page.touchscreen.tap(389, 400);
		await expect(tab).toHaveAttribute('aria-expanded', 'false');
		await expect(tab).toHaveCSS('outline-style', 'none');
	});
});
