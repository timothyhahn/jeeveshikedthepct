<script lang="ts">
	import map from '$lib/data/pct-map.json';
	import { coverageDashes, type TrailSpan } from '$lib/trail-coverage';

	export let covered: TrailSpan[] = [];

	const { frame, states, labels, trail } = map;
	$: dashes = coverageDashes(covered);
</script>

<svg
	xmlns="http://www.w3.org/2000/svg"
	viewBox={`${frame.x} ${frame.y} ${frame.width} ${frame.height}`}
	width={frame.width}
	height={frame.height}
	role="img"
	aria-labelledby="pct-map-title pct-map-description"
>
	<title id="pct-map-title">The Pacific Crest Trail</title>
	<desc id="pct-map-description">
		The route from Mexico through California, Oregon, and Washington to Canada. The stronger line
		shows route coverage at this point in the journal. State outlines from Natural Earth.
	</desc>
	{#each Object.entries(states) as [name, outline] (name)}
		<path d={outline} class="state" class:oregon={name === 'Oregon'} />
	{/each}
	{#each labels as { name, position: [x, y] } (name)}
		<text {x} {y}>{name}</text>
	{/each}
	<path d={trail} class="trail-halo" />
	<path d={trail} class="trail" />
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
</style>
