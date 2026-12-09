<script lang="ts">
	import type { Snippet } from 'svelte';
	import type { TrailSpan } from '$lib/trail-coverage';

	export let mile: string | undefined;
	export let covered: TrailSpan[];
	export let graphic: Snippet;
	export let open = false;

	let drawer: HTMLDialogElement;
	let trigger: HTMLButtonElement;
	let restoreFocus = true;

	function openMap() {
		restoreFocus = true;
		drawer.showModal();
		open = true;
	}

	function dismissMap(viaKeyboard: boolean) {
		restoreFocus = viaKeyboard;
		drawer.close();
	}

	function onClose() {
		if (drawer.open) return;
		open = false;
		if (restoreFocus) {
			trigger.focus({ preventScroll: true });
		} else {
			// Safari can leave a focus-visible ring after returning from a touch dismissal.
			trigger.blur();
		}
	}
</script>

<button
	bind:this={trigger}
	type="button"
	class="map-tab cursor-pointer text-jeeves-700 hover:bg-jeeves-200/60 dark:text-jeeves-200 dark:hover:bg-jeeves-800"
	aria-label={mile === undefined ? 'Trail map · Off trail' : `Trail map · Mile ${mile}`}
	aria-haspopup="dialog"
	aria-controls="chapter-trail-map"
	aria-expanded={open}
	on:click={openMap}
>
	<span class="trail-line" aria-hidden="true">
		{#each covered as [start, end] (start)}
			<span style:bottom={`${100 * start}%`} style:height={`${100 * (end - start)}%`}></span>
		{/each}
	</span>
	<span class="tab-label" aria-hidden="true">
		{#if mile === undefined}
			Off<br />trail
		{:else}
			Mile<br /><strong>{mile}</strong>
		{/if}
	</span>
	<svg width="10" height="10" viewBox="0 0 10 10" fill="none" aria-hidden="true">
		<path d="m3.5 2 3 3-3 3" stroke="currentColor" stroke-linecap="round" />
	</svg>
</button>

<dialog
	id="chapter-trail-map"
	bind:this={drawer}
	aria-labelledby="chapter-trail-map-title"
	class="map-drawer bg-transparent text-jeeves-900 dark:text-jeeves-100"
	on:close={onClose}
	on:pointerdown={(event) => {
		if (event.target === drawer) dismissMap(false);
	}}
>
	<h2 id="chapter-trail-map-title" class="sr-only">Trail map</h2>
	<button
		type="button"
		class="back-arrow grid size-11 cursor-pointer place-items-center rounded-full hover:bg-jeeves-200/70 dark:hover:bg-jeeves-800/70"
		aria-label="Close trail map"
		on:click={(event) => dismissMap(event.detail === 0)}
	>
		<svg width="20" height="20" viewBox="0 0 20 20" fill="none" aria-hidden="true">
			<path
				d="m9 5-5 5m0 0 5 5m-5-5h12"
				stroke="currentColor"
				stroke-width="1.5"
				stroke-linecap="round"
				stroke-linejoin="round"
			/>
		</svg>
	</button>
	<div class="drawer-content">
		{#if open}
			{@render graphic()}
		{/if}
	</div>
</dialog>

<style>
	.map-tab,
	.back-arrow {
		position: fixed;
		inset-inline-start: env(safe-area-inset-left);
		inset-block-end: max(12dvh, calc(env(safe-area-inset-bottom) + 1rem));
	}

	.map-tab {
		z-index: 5;
		display: grid;
		justify-items: center;
		gap: 0.35rem;
		width: 2.75rem;
		padding-block: 0.65rem 0.5rem;
		border-radius: 0 0.5rem 0.5rem 0;
	}

	.map-tab:has(+ .map-drawer[open]) {
		visibility: hidden;
	}

	.map-tab:focus-visible,
	.back-arrow:focus-visible {
		outline: 2px solid currentColor;
		outline-offset: -3px;
	}

	.trail-line {
		position: relative;
		width: 2px;
		height: min(5rem, 20dvh);
		background: color-mix(in srgb, currentColor 20%, transparent);
	}

	.trail-line span {
		position: absolute;
		inset-inline: 0;
		background: light-dark(#a34731, #ef9777);
	}

	.tab-label {
		font-size: 0.6875rem;
		font-variant-numeric: tabular-nums;
		line-height: 1.25;
	}

	.map-drawer {
		position: fixed;
		inset: 0 auto 0 0;
		margin: 0;
		height: 100dvh;
		width: min(27rem, 100% - 1.5rem);
		max-width: none;
		max-height: none;
		overflow: hidden;
	}

	.map-drawer::backdrop {
		background: light-dark(rgb(248 245 238 / 69%), rgb(29 27 25 / 65%));
	}

	.drawer-content {
		display: grid;
		align-content: safe center;
		height: 100%;
		overflow: auto;
		overscroll-behavior: contain;
		margin-inline-start: calc(2.75rem + env(safe-area-inset-left));
		padding: max(1rem, env(safe-area-inset-top)) 0.75rem max(1rem, env(safe-area-inset-bottom)) 0;
	}

	:global(html:has(#chapter-trail-map[open])) {
		overflow: hidden;
	}

	/* Blur the page itself: WebKit can tint a dialog backdrop without applying backdrop-filter. */
	:global(
		html:has(#chapter-trail-map[open])
			:is(header:has(> nav[aria-label='Global']), .story-pane, footer)
	) {
		filter: blur(6px);

		@media (prefers-reduced-motion: no-preference) {
			transition: filter 220ms ease-out;
		}
	}

	@media (prefers-reduced-motion: no-preference) {
		.map-drawer[open],
		.map-drawer[open]::backdrop {
			animation: fade-in 220ms ease-out;
		}
	}

	@keyframes fade-in {
		from {
			opacity: 0;
		}
	}
</style>
