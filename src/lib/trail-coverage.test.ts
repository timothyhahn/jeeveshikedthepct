import { globSync, readFileSync } from 'node:fs';
import { basename } from 'node:path';
import { expect, test } from 'vitest';
import map from './data/pct-map.json';
import { coverageDashes, mergeSpans, sweepCoverage, type TrailSpan } from './trail-coverage';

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

test('the fill follows the moving dot only where a walked span exists', () => {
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

test('one overlay path encodes the unwalked gap', () => {
	expect(coverageDashes(later)).toBe('0 0 0.25 0.25 0.25 1.25');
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
