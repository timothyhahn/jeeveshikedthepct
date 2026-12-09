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

/** Slice the generated trail polyline into solid paths, one per walked span. */
export function createTrailOverlay(path: string): (spans: readonly TrailSpan[]) => string {
	if (!path.startsWith('M')) throw new Error('Expected a trail polyline');
	const points: [number, number][] = [];
	const distances = [0];
	for (const coordinate of path.slice(1).trim().split(/\s+/)) {
		const [x, y, ...extra] = coordinate.split(',').map(Number);
		if (!Number.isFinite(x) || !Number.isFinite(y) || extra.length) {
			throw new Error('Invalid point in the trail polyline');
		}
		const last = points[points.length - 1];
		if (last) {
			const length = Math.hypot(x - last[0], y - last[1]);
			if (!length) continue;
			distances.push(distances[distances.length - 1] + length);
		}
		points.push([x, y]);
	}

	const total = distances[distances.length - 1];
	if (!total) throw new Error('Expected a trail with nonzero length');

	function segmentAt(distance: number) {
		return Math.max(
			1,
			distances.findIndex((end) => end >= distance)
		);
	}

	function pointAt(end: number, distance: number) {
		const [x, y] = points[end - 1];
		const [ex, ey] = points[end];
		const t = (distance - distances[end - 1]) / (distances[end] - distances[end - 1]);
		return [x + t * (ex - x), y + t * (ey - y)];
	}

	return (spans) => {
		let overlay = '';
		for (const [from, to] of spans) {
			const start = Math.max(0, from) * total;
			const end = Math.min(1, to) * total;
			if (start >= end) continue;
			const first = segmentAt(start);
			const last = segmentAt(end);
			const slice = [pointAt(first, start)];
			for (let i = first; i < last; i++) {
				if (distances[i] > start) slice.push(points[i]);
			}
			slice.push(pointAt(last, end));
			overlay += `M${slice.map((point) => point.map((n) => Math.round(n * 1000) / 1000).join(',')).join(' ')}`;
		}
		return overlay;
	};
}
