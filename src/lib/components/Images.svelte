<script lang="ts">
	import type { Image as ImageType } from '$lib/image';
	import Image from './Image.svelte';
	import { displayImage } from '$lib/store';

	export let images: ImageType[];
	export let className = '';
</script>

{#if images.length}
	<div
		class="mx-auto my-8 grid w-full max-w-[300px] grid-cols-1 gap-x-2.5 gap-y-5 md:max-w-[610px] md:grid-cols-2 {className}"
	>
		{#each images as image, index (image.imageUri)}
			<Image
				{image}
				wide={images.length % 2 === 1 && index === images.length - 1}
				onOpen={() => displayImage.set({ images, index })}
			/>
		{/each}
	</div>
{/if}
