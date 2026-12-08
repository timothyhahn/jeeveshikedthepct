<script lang="ts">
	import type { Chapter } from '$lib';

	type Destination = { href: string; label: string; part: Chapter | null; prominent?: boolean };

	export let previous: Destination | undefined = undefined;
	export let next: Destination | undefined = undefined;
	export let reload = false;

	const accents = {
		desert: 'text-desert-900 dark:text-desert-400',
		sierras: 'text-sierras-900 dark:text-sierras-300',
		norcal: 'text-norcal-800 dark:text-norcal-300',
		cascades: 'text-cascades-700 dark:text-cascades-300',
		end: 'text-end-600 dark:text-end-200'
	};
</script>

{#if previous || next}
	<nav
		class="reading-measure mt-12 flex justify-between gap-3 border-t border-jeeves-300 pt-5 font-display text-sm font-semibold dark:border-jeeves-700"
		aria-label="Chapter navigation"
		data-sveltekit-reload={reload ? 'true' : undefined}
	>
		{#if previous}
			<a class="py-2 hover:underline" href={previous.href}>
				<span class={previous.part ? accents[previous.part] : ''} aria-hidden="true">←</span>
				{previous.label}
			</a>
		{/if}
		{#if next}
			<a
				class="ml-auto py-2 {next.prominent
					? 'text-lg underline underline-offset-4'
					: 'hover:underline'}"
				href={next.href}
			>
				{next.label}
				<span class={next.part ? accents[next.part] : ''} aria-hidden="true">→</span>
			</a>
		{/if}
	</nav>
{/if}
