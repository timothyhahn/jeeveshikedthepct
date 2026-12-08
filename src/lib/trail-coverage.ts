export type TrailSpan = readonly [start: number, end: number];

export function mergeSpans(spans: readonly TrailSpan[]): TrailSpan[] {
	const sorted = spans
		.map(([a, b]): TrailSpan => (a <= b ? [a, b] : [b, a]))
		.filter(([start, end]) => start < end)
		.sort(([a], [b]) => a - b);
	const merged: TrailSpan[] = [];
	for (const [start, end] of sorted) {
		const last = merged[merged.length - 1];
		if (last && start <= last[1]) {
			merged[merged.length - 1] = [last[0], Math.max(last[1], end)];
		} else {
			merged.push([start, end]);
		}
	}
	return merged;
}

export function sweepCoverage(
	previous: readonly TrailSpan[],
	target: readonly TrailSpan[],
	from: number,
	current: number,
	forward: boolean
): TrailSpan[] {
	const low = Math.min(from, current);
	const high = Math.max(from, current);
	if (forward) {
		const reached = target.flatMap(([a, b]): TrailSpan[] => {
			const start = Math.max(a, low);
			const end = Math.min(b, high);
			return start < end ? [[start, end]] : [];
		});
		return mergeSpans([...previous, ...reached]);
	}
	const remaining = previous.flatMap(([a, b]): TrailSpan[] => {
		if (b <= low || a >= high) return [[a, b]];
		const outside: TrailSpan[] = [];
		if (a < low) outside.push([a, low]);
		if (b > high) outside.push([high, b]);
		return outside;
	});
	return mergeSpans([...target, ...remaining]);
}

/** A single dashed overlay over the normalized SVG path; gaps stay unpainted. */
export function coverageDashes(spans: readonly TrailSpan[]): string {
	const dash = [0];
	let end = 0;
	for (const [from, to] of spans) {
		dash.push(from - end, to - from);
		end = to;
	}
	// Finish with a gap that prevents the dash sequence from repeating on the trail.
	dash.push(2 - end);
	return dash.join(' ');
}
