<script lang="ts">
	import { tick } from 'svelte';
	import { displayImage, type DisplayImageInLightbox } from '$lib/store';

	let modal: HTMLDialogElement;
	$: selectedIndex = $displayImage?.index ?? 0;
	$: image = $displayImage?.images[selectedIndex];
	$: largeImageUri = image?.imageUri.replace('.jpeg', '-large.jpeg');
	$: if (modal) syncDialog(modal, $displayImage);

	async function syncDialog(dialog: HTMLDialogElement, selection: DisplayImageInLightbox | null) {
		if (selection) {
			if (dialog.open) return;
			await tick();
			if (dialog.isConnected && !dialog.open && $displayImage === selection) dialog.showModal();
		} else if (dialog.open) {
			dialog.close();
		}
	}

	function closeImage() {
		displayImage.set(null);
	}

	function step(amount: number) {
		const selection = $displayImage;
		if (!selection || selection.images.length < 2) return;
		const count = selection.images.length;
		const index = (selection.index + amount + count) % count;
		displayImage.set({ images: selection.images, index });
	}

	function handleKeys(event: KeyboardEvent) {
		if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
			event.preventDefault();
			step(event.key === 'ArrowLeft' ? -1 : 1);
		}
	}
</script>

<dialog
	id="modal"
	bind:this={modal}
	aria-label="Photo viewer"
	class="m-auto max-h-[calc(100dvh-1.5rem)] w-[calc(100%-1.5rem)] max-w-[calc(100%-1.5rem)] overflow-auto rounded-xl bg-jeeves-950 text-jeeves-50 shadow-xl backdrop:bg-jeeves-950/80 sm:w-auto"
	on:keydown={handleKeys}
	on:pointerdown={(event) => {
		if (event.target === modal) closeImage();
	}}
	on:close={() => {
		if (!modal.open) closeImage();
	}}
>
	{#if image && largeImageUri && $displayImage}
		<div class="mx-auto flex flex-col gap-3 px-4 py-3 font-display sm:px-6">
			<div class="flex items-center justify-between gap-4 text-sm">
				<span aria-live="polite">{selectedIndex + 1} / {$displayImage.images.length}</span>
				<button
					type="button"
					class="min-h-11 cursor-pointer rounded-md px-3 py-2 hover:bg-jeeves-800 focus-visible:outline-2"
					on:click={closeImage}
				>
					Close <span aria-hidden="true">×</span>
				</button>
			</div>
			<figure>
				{#key selectedIndex}
					<picture>
						<source srcset={largeImageUri.replace('.jpeg', '.avif')} type="image/avif" />
						<source srcset={largeImageUri.replace('.jpeg', '.webp')} type="image/webp" />
						<img
							class="mx-auto block max-h-[calc(100dvh-13rem)] max-w-full rounded-md object-contain"
							src={largeImageUri}
							alt={image.caption ?? ''}
						/>
					</picture>
				{/key}
				{#if image.caption}
					<figcaption class="mx-auto mt-3 max-w-[60ch] text-center text-sm text-jeeves-200">
						{image.caption}
					</figcaption>
				{/if}
			</figure>
			{#if $displayImage.images.length > 1}
				<div class="flex justify-between gap-4 text-sm">
					<button
						type="button"
						class="min-h-11 cursor-pointer rounded-md px-3 py-2 hover:bg-jeeves-800 focus-visible:outline-2"
						on:click={() => step(-1)}
					>
						<span aria-hidden="true">←</span> Previous photo
					</button>
					<button
						type="button"
						class="min-h-11 cursor-pointer rounded-md px-3 py-2 hover:bg-jeeves-800 focus-visible:outline-2"
						on:click={() => step(1)}
					>
						Next photo <span aria-hidden="true">→</span>
					</button>
				</div>
			{/if}
		</div>
	{/if}
</dialog>

<style>
	:global(body:has(dialog#modal[open])) {
		overflow: hidden;
	}
</style>
