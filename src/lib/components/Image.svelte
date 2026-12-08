<script lang="ts">
	import type { Image } from '$lib/image';

	export let image: Image;
	export let wide = false;
	export let onOpen: () => void;

	$: previewUri = wide ? image.imageUri.replace('.jpeg', '-medium.jpeg') : image.imageUri;
	$: largeImageUri = image.imageUri.replace('.jpeg', '-large.jpeg');

	function openImage(event: MouseEvent) {
		if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) {
			return;
		}
		event.preventDefault();
		onOpen();
	}
</script>

<figure class={wide ? 'md:col-span-2' : ''}>
	<a
		href={largeImageUri}
		target="_blank"
		rel="noopener"
		aria-label={image.caption ? undefined : 'Open full-size photo'}
		on:click={openImage}
		class="block overflow-hidden rounded-md bg-jeeves-200 hover:ring-1 hover:ring-current focus-visible:outline-2 focus-visible:outline-offset-4 dark:bg-jeeves-800"
	>
		<picture>
			<source srcset={previewUri.replace('.jpeg', '.avif')} type="image/avif" />
			<source srcset={previewUri.replace('.jpeg', '.webp')} type="image/webp" />
			<img
				loading="lazy"
				decoding="async"
				class="block aspect-square w-full object-cover"
				src={previewUri}
				alt={image.caption ?? ''}
				width={wide ? 610 : 300}
				height={wide ? 610 : 300}
			/>
		</picture>
	</a>
</figure>
