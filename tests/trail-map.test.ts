import { expect, test, type Page } from '@playwright/test';

const chapter = (slug: string) => `/chapters/${slug}/`;
const progress = (page: Page) => page.getByRole('complementary', { name: 'Trail progress' });
const fill = (page: Page) => progress(page).locator('path.walked');
const coverage = async (page: Page) => (await fill(page).getAttribute('stroke-dasharray')) ?? '';

async function read(page: Page, label: string) {
	await page.locator(`[data-trail-beat="${label}"]`).evaluate((anchor) => {
		window.scrollBy(0, anchor.getBoundingClientRect().top - window.innerHeight * 0.39);
	});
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
	await expect(fill(page)).toHaveAttribute('stroke-dasharray', crossing);
	await read(page, 'Lake Morena');
	await expect(fill(page)).not.toHaveAttribute('stroke-dasharray', crossing);

	await read(page, 'Paradise Valley Cafe');
	const desert = await coverage(page);
	await page.goto(chapter('02-chapter-2'), { waitUntil: 'domcontentloaded' });
	await expect(progress(page).getByText('Idyllwild', { exact: true })).toBeVisible();
	await expect(fill(page)).toHaveAttribute('stroke-dasharray', desert);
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
	await expect(fill(page)).toHaveAttribute('stroke-dasharray', california);
	await page.goto(chapter('11-chapter-10'), { waitUntil: 'domcontentloaded' });
	await read(page, 'Bridge of the Gods');
	const flipped = (await coverage(page)).split(' ').map(Number);
	expect(flipped).toHaveLength(6);
	expect(flipped[3]).toBeGreaterThan(0);

	await page.goto(chapter('14-chapter-12'), { waitUntil: 'domcontentloaded' });
	await read(page, 'Fire closure · turnaround');
	const north = await coverage(page);
	await read(page, 'Back at Harts Pass');
	await expect(fill(page)).toHaveAttribute('stroke-dasharray', north);

	await page.goto(chapter('18-chapter-14'), { waitUntil: 'domcontentloaded' });
	await read(page, 'Timberline Lodge · finish');
	const finish = await coverage(page);
	const spans = finish.split(' ').map(Number);
	expect(spans).toHaveLength(6);
	expect(spans[3]).toBeGreaterThan(0);
	expect(spans[3]).toBeLessThan(flipped[3]);
	await page.goto(chapter('19-afterword'), { waitUntil: 'domcontentloaded' });
	await expect(progress(page).getByText('Mile 2100', { exact: true })).toBeVisible();
	await expect(fill(page)).toHaveAttribute('stroke-dasharray', finish);
});

test('the map entrance plays on first opening and not after a chapter reload', async ({ page }) => {
	await page.setViewportSize({ width: 390, height: 850 });
	await page.emulateMedia({ reducedMotion: 'no-preference' });
	const map = progress(page);
	const svg = map.getByRole('img', { name: 'The Pacific Crest Trail' });
	const toggle = map.getByText('Trail map', { exact: true });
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
	await progress(page).getByText('Trail map', { exact: true }).click();
	await expect(svg).toBeVisible();
});
