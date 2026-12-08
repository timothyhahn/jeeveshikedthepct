<script lang="ts">
	import { onMount } from 'svelte';
	import map from '$lib/data/pct-map.json';
	import { coverageDashes, type TrailSpan } from '$lib/trail-coverage';

	export let covered: TrailSpan[] = [];

	const { frame, states, labels, trail } = map;
	let entering = false;
	$: dashes = coverageDashes(covered);

	onMount(() => {
		try {
			const key = 'pct-map-entrance';
			if (sessionStorage.getItem(key)) return;
			sessionStorage.setItem(key, '1');
		} catch {
			// Without tab storage, show the map without replaying an entrance at each page.
			return;
		}
		if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
		entering = true;
		const timer = window.setTimeout(() => (entering = false), 960);
		return () => window.clearTimeout(timer);
	});
</script>

<svg
	xmlns="http://www.w3.org/2000/svg"
	viewBox={`${frame.x} ${frame.y} ${frame.width} ${frame.height}`}
	width={frame.width}
	height={frame.height}
	role="img"
	aria-labelledby="pct-map-title pct-map-description"
	class:entering
>
	<title id="pct-map-title">The Pacific Crest Trail</title>
	<desc id="pct-map-description">
		The route from Mexico through California, Oregon, and Washington to Canada. The stronger line
		shows route coverage at this point in the journal. State outlines from Natural Earth.
	</desc>
	{#each Object.entries(states) as [name, outline], index (name)}
		<path d={outline} class="state" class:oregon={name === 'Oregon'} style:--reveal-step={index} />
	{/each}
	{#each labels as { name, position: [x, y] } (name)}
		<text {x} {y}>{name}</text>
	{/each}
	<path d={trail} pathLength="1" class="trail-halo" />
	<path d={trail} pathLength="1" class="trail" />
	{#if covered.length}
		<path d={trail} pathLength="1" stroke-dasharray={dashes} class="walked" />
	{/if}
</svg>

<style>
	svg {
		--state: #ede6d9;
		--state-alt: #ebe3d4;
		--boundary: #bab0a1;
		--label: #50453a;
		--trail: #a09483;
		--walked: #a34731;
		display: block;
		width: 100%;
		height: auto;
	}

	@media (prefers-color-scheme: dark) {
		svg {
			--state: #332d25;
			--state-alt: #302a23;
			--boundary: #726454;
			--label: #f2e9d9;
			--trail: #8e8170;
			--walked: #ef9777;
		}
	}

	.state {
		fill: var(--state);
		fill-rule: evenodd;
		stroke: var(--boundary);
		stroke-width: 0.65;
		stroke-linejoin: round;
		vector-effect: non-scaling-stroke;
	}

	.oregon {
		fill: var(--state-alt);
	}

	text {
		fill: var(--label);
		font:
			650 11px system-ui,
			sans-serif;
		text-anchor: middle;
	}

	.trail,
	.trail-halo,
	.walked {
		fill: none;
		stroke-linejoin: round;
		vector-effect: non-scaling-stroke;
	}

	.trail,
	.trail-halo {
		stroke-linecap: round;
	}

	.trail-halo {
		stroke: var(--state);
		stroke-width: 3.8;
	}

	.trail {
		stroke: var(--trail);
		stroke-width: 1.75;
	}

	.walked {
		stroke: var(--walked);
		stroke-width: 2.5;
	}

	@media (prefers-reduced-motion: no-preference) {
		.entering .state {
			animation: appear 240ms ease-out calc(var(--reveal-step) * 75ms) both;
		}

		.entering text {
			animation: appear 180ms ease-out 280ms both;
		}

		.entering .trail,
		.entering .trail-halo {
			stroke-dasharray: 1 1;
			animation: trace 500ms ease-in-out 260ms both;
		}

		.entering .walked {
			animation: appear 180ms ease-out 760ms both;
		}
	}

	@keyframes appear {
		from {
			opacity: 0;
		}
		to {
			opacity: 1;
		}
	}

	@keyframes trace {
		from {
			stroke-dashoffset: 1;
		}
		to {
			stroke-dashoffset: 0;
		}
	}
</style>
