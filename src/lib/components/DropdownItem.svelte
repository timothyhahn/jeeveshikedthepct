<script lang="ts">
	import { onMount } from 'svelte';

	export let link: string;

	let active = false;
	onMount(() => {
		active = `${link}/` === location.pathname;
	});
</script>

<a
	data-sveltekit-reload
	href={link}
	aria-current={active ? 'page' : undefined}
	class="block cursor-pointer rounded px-3 py-2 text-sm hover:bg-jeeves-200 focus-visible:outline-2 aria-[current=page]:font-semibold dark:hover:bg-jeeves-800"
>
	<slot />
</a>
