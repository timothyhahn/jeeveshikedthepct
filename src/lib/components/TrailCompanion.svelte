<script lang="ts">
	import { onMount } from 'svelte';
	import PctTrailMap from './PctTrailMap.svelte';
	import map from '$lib/data/pct-map.json';
	import { mergeSpans, sweepCoverage, type TrailSpan } from '$lib/trail-coverage';

	export let story: HTMLElement;
	export let chapter: string;

	type Pulse = {
		anchor: HTMLElement;
		label: string;
		mile: string | undefined;
		fraction: number | undefined;
		jump: boolean;
		covered: TrailSpan[];
	};

	const miles: Partial<Record<string, number>> = map.miles;
	const chapterStarts: Partial<Record<string, number[][]>> = map.walkedBeforeChapter;
	let pulses: Pulse[] = [];
	let covered: TrailSpan[] = [];
	let index = -1;
	let open = false;
	let position: number | undefined;

	$: pulse = pulses[index];

	onMount(() => {
		let walked = mergeSpans(
			(chapterStarts[chapter] ?? []).flatMap(([start, end]): TrailSpan[] => {
				const from = miles[start];
				const to = miles[end];
				return from !== undefined && to !== undefined ? [[from, to]] : [];
			})
		);
		pulses = Array.from(story.querySelectorAll<HTMLElement>('[data-trail-beat]')).map((anchor) => {
			const { trailBeat, trailMile, trailJump, trailWalkedFrom } = anchor.dataset;
			const fraction = trailMile === undefined ? undefined : miles[trailMile];
			const from = trailWalkedFrom === undefined ? undefined : miles[trailWalkedFrom];
			if (from !== undefined && fraction !== undefined) {
				walked = mergeSpans([...walked, [from, fraction]]);
			}
			return {
				anchor,
				label: trailBeat ?? '',
				mile: trailMile,
				fraction,
				jump: trailJump === 'true',
				covered: walked
			};
		});

		const desktop = window.matchMedia('(min-width: 90rem) and (min-height: 28rem)');
		const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
		let scrollFrame = 0;
		let motionFrame = 0;

		function syncDesktop() {
			open = desktop.matches;
		}

		function setPulse(next: number) {
			if (next === index) return;
			const previous = index;
			const from = position;
			const previousCoverage = covered;
			const { fraction: target, covered: targetCoverage } = pulses[next];
			index = next;
			cancelAnimationFrame(motionFrame);

			const first = Math.min(previous, next);
			const last = Math.max(previous, next);
			const continuous =
				previous >= 0 &&
				pulses.slice(first, last + 1).every((p, i) => p.fraction !== undefined && (!i || !p.jump));
			const unchanged =
				previousCoverage.length === targetCoverage.length &&
				previousCoverage.every(
					([a, b], i) => a === targetCoverage[i][0] && b === targetCoverage[i][1]
				);
			if (
				from === undefined ||
				target === undefined ||
				from === target ||
				!continuous ||
				unchanged ||
				!open ||
				reducedMotion.matches
			) {
				position = target;
				covered = targetCoverage;
				return;
			}

			const start = performance.now();
			const distance = target - from;
			motionFrame = requestAnimationFrame(function animate(now) {
				const t = Math.min((now - start) / 700, 1);
				if (t >= 1) {
					position = target;
					covered = targetCoverage;
					return;
				}
				const ease = t * t * (3 - 2 * t);
				position = from + distance * ease;
				covered = sweepCoverage(previousCoverage, targetCoverage, from, position, next > previous);
				motionFrame = requestAnimationFrame(animate);
			});
		}

		function update() {
			scrollFrame = 0;
			if (!pulses.length) return;
			// A landmark near the end may never reach the usual reading line.
			const atBottom =
				window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - 2;
			const readingLine = window.innerHeight * (atBottom ? 1 : 0.42);
			let next = 0;
			for (let i = 1; i < pulses.length; i++) {
				if (pulses[i].anchor.getBoundingClientRect().top > readingLine) break;
				next = i;
			}
			setPulse(next);
		}

		function schedule() {
			if (!scrollFrame) scrollFrame = requestAnimationFrame(update);
		}

		syncDesktop();
		update();
		desktop.addEventListener('change', syncDesktop);
		window.addEventListener('scroll', schedule, { passive: true });
		window.addEventListener('resize', schedule);
		return () => {
			desktop.removeEventListener('change', syncDesktop);
			window.removeEventListener('scroll', schedule);
			window.removeEventListener('resize', schedule);
			cancelAnimationFrame(scrollFrame);
			cancelAnimationFrame(motionFrame);
		};
	});
</script>

{#if pulse}
	<aside
		class="trail-companion font-display"
		aria-label="Trail progress"
		style:--map-aspect={map.frame.height / map.frame.width}
	>
		<details bind:open>
			<summary class="cursor-pointer rounded-md py-2 text-sm font-semibold hover:underline">
				Trail map
			</summary>
			{#if open}
				<div class="map-graphic">
					<PctTrailMap {covered} />
					<div class="landmark min-h-16 px-1 py-2 text-xs">
						<div class="font-semibold" data-current-landmark>{pulse.label}</div>
						<div class="mt-0.5 text-jeeves-700 dark:text-jeeves-300">
							{#if pulse.mile !== undefined}
								Mile {pulse.mile}
							{:else}
								Off trail
							{/if}
						</div>
						<small class="mt-1 block text-[0.625rem] text-jeeves-700 dark:text-jeeves-300">
							Trail data: <a
								href="https://www.pcta.org/discover-the-trail/maps/pct-data/"
								class="underline"
								aria-label="Pacific Crest Trail Association trail data"
							>
								PCTA
							</a>
							·
							<a href="https://creativecommons.org/licenses/by/4.0/" class="underline">CC BY 4.0</a>
						</small>
					</div>
				</div>
			{/if}
		</details>
	</aside>
{/if}

<style>
	.trail-companion {
		max-width: 56rem;
		margin-inline: auto;
	}

	details {
		max-width: 21rem;
	}

	@media (min-width: 90rem) and (min-height: 28rem) {
		.trail-companion {
			position: absolute;
			inset-block: 0;
			--edge-space: clamp(1rem, 10vw - 8rem, 3rem);
			--prose-gap: clamp(0.75rem, 10vw - 8.25rem, 3rem);
			--rail-width: calc((100vw - 56rem) / 2 - var(--edge-space) - var(--prose-gap));
			--caption-height: 4rem;
			--graphic-width: min(
				var(--rail-width),
				22rem,
				/* Leave room for the site header before the rail becomes sticky. */
					calc((100dvh - 6.5rem - var(--caption-height)) / var(--map-aspect))
			);
			right: calc(100% - 2rem + var(--prose-gap));
			width: var(--rail-width);
			z-index: 1;
		}

		details {
			position: sticky;
			top: max(
				1rem,
				calc((100dvh - var(--graphic-width) * var(--map-aspect) - var(--caption-height)) / 2)
			);
		}

		summary {
			display: none;
		}

		.map-graphic {
			width: var(--graphic-width);
			margin-inline: auto;
		}

		.landmark {
			text-align: center;
		}
	}
</style>
