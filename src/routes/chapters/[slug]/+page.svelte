<script lang="ts">
	import ChapterNav from '$lib/components/ChapterNav.svelte';
	import ImageLightbox from '$lib/components/ImageLightbox.svelte';
	import type { PageData } from './$types';

	export let data: PageData;
	let story: HTMLElement;

	const accents = {
		desert: 'bg-desert-700 dark:bg-desert-300',
		sierras: 'bg-sierras-700 dark:bg-sierras-300',
		norcal: 'bg-norcal-700 dark:bg-norcal-300',
		cascades: 'bg-cascades-600 dark:bg-cascades-300',
		end: 'bg-end-400 dark:bg-end-200'
	};

	$: accent = accents[data.part as keyof typeof accents] ?? 'bg-jeeves-500';
</script>

<svelte:head>
	<title>Jeeves Hiked the PCT: {data.title}</title>
</svelte:head>

<div class="relative">
	{#if data.trailMap && story}
		{#await import('$lib/components/TrailCompanion.svelte') then { default: TrailCompanion }}
			<svelte:component this={TrailCompanion} {story} chapter={data.slug} />
		{/await}
	{/if}
	<article bind:this={story}>
		<header class="reading-measure pt-7 sm:pt-14">
			<div class="mb-5 h-1 w-12 rounded-full {accent}" aria-hidden="true"></div>
			<h1 class="story-title">{data.title}</h1>
		</header>
		<svelte:component this={data.content} />
	</article>
</div>

<ChapterNav
	previous={data.previousChapter
		? {
				href: `/chapters/${data.previousChapter}`,
				label: 'Previous',
				part: data.previousChapterSection
			}
		: undefined}
	next={data.nextChapter
		? { href: `/chapters/${data.nextChapter}`, label: 'Next', part: data.nextChapterSection }
		: undefined}
	reload
/>

<ImageLightbox />
