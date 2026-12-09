import { globSync, readFileSync } from 'node:fs';
import { basename } from 'node:path';
import { expect, test } from 'vitest';
import map from './data/pct-map.json';
import { createTrailOverlay, mergeSpans, sweepCoverage, type TrailSpan } from './trail-coverage';

const later = [
	[0, 0.25],
	[0.5, 0.75]
] as const;

test('walking overlap or backtracking does not count twice, and skips remain separate', () => {
	expect(
		mergeSpans([
			[0, 0.125],
			[0.75, 0.5],
			[0.25, 0.125],
			[0.5, 0.625]
		])
	).toEqual(later);
});

test('the fill advances only where a walked span exists', () => {
	expect(sweepCoverage([[0, 0.25]], later, 0.25, 0.625, true)).toEqual([
		[0, 0.25],
		[0.5, 0.625]
	]);
});

test('reading backward removes newer coverage without erasing earlier walking', () => {
	expect(sweepCoverage(later, [[0, 0.25]], 0.75, 0.625, false)).toEqual([
		[0, 0.25],
		[0.5, 0.625]
	]);
});

test('the overlay follows a bend between interpolated endpoints', () => {
	const overlay = createTrailOverlay('M0,0 0,0 4,0 4,4');
	expect(overlay([[1 / 8, 6 / 8]])).toBe('M1,0 4,0 4,2');
});

test('unwalked gaps are not part of the overlay geometry', () => {
	const overlay = createTrailOverlay('M0,0 4,0 4,4');
	expect(overlay(later)).toBe('M0,0 2,0M4,0 4,2');
	expect(overlay([])).toBe('');
});

test('the published map includes each pulse mile and prior chapter coverage', () => {
	const starts: Partial<Record<string, number[][]>> = map.walkedBeforeChapter;
	const fractions: Partial<Record<string, number>> = map.miles;
	let walked: TrailSpan[] = [];
	for (const file of globSync('src/routes/chapters/*.md').sort()) {
		const pulses = [...readFileSync(file, 'utf8').matchAll(/<TrailPulse\b[^>]*>/g)];
		if (!pulses.length) continue;
		expect(starts[basename(file, '.md')], file).toEqual(walked);
		for (const [pulse] of pulses) {
			const mile = pulse.match(/\bmile=\{([\d.]+)\}/)?.[1];
			const from = pulse.match(/\bwalkedFrom=\{([\d.]+)\}/)?.[1];
			if (mile !== undefined) expect(fractions[mile], pulse).toBeTypeOf('number');
			if (from !== undefined) {
				expect(fractions[from], pulse).toBeTypeOf('number');
				expect(mile, pulse).toBeDefined();
				walked = mergeSpans([...walked, [Number(from), Number(mile)]]);
			}
		}
	}
});
