<script lang="ts">
	import { onMount } from 'svelte';
	import type { Chapter } from '$lib';

	export let name: string;
	export let part: Chapter;

	let show = false;
	let dom: HTMLElement | null = null;
	let subitem: HTMLElement | null = null;

	let toggle: HTMLButtonElement;
	const dotColors = {
		desert: 'bg-desert-700',
		sierras: 'bg-sierras-700',
		norcal: 'bg-norcal-600',
		cascades: 'bg-cascades-600 dark:bg-cascades-400',
		end: 'bg-end-400 dark:bg-end-300'
	};

	onMount(() => {
		const handleOutsideClick = (event: MouseEvent) => {
			const target = event.target;
			if (!(target instanceof Node)) return;
			if (show && !dom?.contains(target)) {
				show = false;
			}

			if (show && subitem?.contains(target)) {
				show = false;
			}
		};

		const handleEscape = (event: KeyboardEvent) => {
			if (show && event.key === 'Escape') {
				show = false;
				if (dom?.contains(document.activeElement)) toggle.focus();
			}
		};

		document.addEventListener('click', handleOutsideClick, false);
		document.addEventListener('keyup', handleEscape, false);

		return () => {
			document.removeEventListener('click', handleOutsideClick, false);
			document.removeEventListener('keyup', handleEscape, false);
		};
	});
</script>

<div
	class="relative px-1 text-left"
	role="group"
	bind:this={dom}
	on:pointerenter={(event) => {
		if (event.pointerType === 'mouse') show = true;
	}}
	on:pointerleave={(event) => {
		if (event.pointerType === 'mouse' && !subitem?.contains(document.activeElement)) show = false;
	}}
	on:focusout={(event) => {
		if (!(event.relatedTarget instanceof Node) || !dom?.contains(event.relatedTarget)) show = false;
	}}
>
	<button
		type="button"
		bind:this={toggle}
		class="flex cursor-pointer items-center gap-1.5 rounded-md px-2 py-2 text-xs font-semibold hover:bg-jeeves-200 focus-visible:outline-2 focus-visible:outline-offset-2 dark:hover:bg-jeeves-800"
		aria-expanded={show}
		aria-controls="chapter-list-{part}"
		on:click={() => (show = !show)}
	>
		<span class="size-2 shrink-0 rounded-full {dotColors[part]}" aria-hidden="true"></span>
		{name}
	</button>
	<div
		id="chapter-list-{part}"
		class="absolute right-0 top-full z-10 w-64 pt-2"
		hidden={!show}
		bind:this={subitem}
	>
		<div
			class="rounded-md border border-jeeves-300 bg-jeeves-50 p-1 shadow-lg dark:border-jeeves-700 dark:bg-jeeves-900"
		>
			<slot />
		</div>
	</div>
</div>
